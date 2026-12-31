// Open Food Facts product → food draft (M3d plan §6; Q2 and Q10 in §11). No
// Dexie, no DOM; `fetch` and the date are passed in. Only the barcode leaves
// the device: no app name, account or cookie. What a contributor typed can be
// wrong, so every field is checked alone and a value that cannot be right is
// left out and reported, never guessed (rule 3).
//
// Values "as sold" only (`d-19`). Read on 2026-12-31: a product keeps its values
// in up to a few sets, each with its preparation (`as_sold`, `prepared`), source
// and amount (100 g, 100 ml, a serving). The older versions of the API give one
// mixed set, the prepared one if there is any; from v3.5 on the sets themselves
// can be read. An `estimate` is worked out there from the ingredients, not listed.
import { z } from 'zod';
import {
  alcoholGFromPercentVol,
  isValidEan,
  kcalFromKj,
  type NullableNutrient,
} from '../../engines/nutrition/foodMath.ts';
import { FoodFactsSchema, NutrientsSchema, ServingSchema, type Food, type Nutrients, type Serving } from '../../storage/schema/food.ts';
import { BASIS_UNIT, type NutrientBasis } from '../../types/food.ts';

export const OFF_API = 'https://world.openfoodfacts.org/api/v3.5/product';

const PRODUCT_FIELDS = [
  'code',
  'product_name',
  'product_name_cs',
  'product_name_en',
  'brands',
  // Not read, but without it the older API left out the next two (seen 2026-12-22).
  'quantity',
  'product_quantity',
  'product_quantity_unit',
  // Grams or ml of one portion; its foreign name (`serving_size`) is not asked for (`d-20`).
  'serving_quantity',
  'serving_quantity_unit',
  'ingredients_text',
  'ingredients_text_cs',
  'ingredients_text_en',
  'allergens_tags',
  'traces_tags',
] as const;

/**
 * Their names. Asked for one by one: a whole set also holds the NOVA score,
 * which is not wanted (Q10).
 */
const NUTRIENTS = {
  proteinG: 'proteins',
  fatG: 'fat',
  carbsG: 'carbohydrates',
  fibreG: 'fiber',
  sugarsG: 'sugars',
  saturatedFatG: 'saturated-fat',
  saltG: 'salt',
  caffeineMg: 'caffeine',
  /** In % vol, not grams. */
  alcoholG: 'alcohol',
} as const satisfies Record<NullableNutrient, string>;
const KCAL = 'energy-kcal';
const KJ = 'energy-kj';
const NUTRIENT_FIELDS = [KCAL, KJ, ...Object.values(NUTRIENTS)];

/**
 * A single value can only be asked for by the place of its set in the list. The
 * prepared sets come first. The products read on 2026-12-31 had 2 to 4 sets.
 */
const SETS = 8;
const SET_FIELDS = Array.from({ length: SETS }, (_, i) =>
  ['preparation', 'source', 'per', 'per_quantity', 'per_unit', ...NUTRIENT_FIELDS.map((n) => `nutrients.${n}`)].map(
    (field) => `nutrition.input_sets.${String(i)}.${field}`,
  ),
).flat();

const FIELDS = [...PRODUCT_FIELDS, ...SET_FIELDS].join(',');

/** What the food editor is filled in with. Nothing is stored until Kuba saves it. */
export interface OffDraft extends Pick<Food, 'nameEn' | 'brand' | 'basis' | 'servings' | 'sourceRef' | 'facts'> {
  /** Empty when the product has none. */
  name: string;
  barcode: string;
  /** Without kcal the values cannot be saved as they are. */
  nutrients: Omit<Nutrients, 'kcal'> & { kcal: number | null };
  /** Size of a package sold in ml. It has no name yet: Kuba picks one, the app does not guess it (`d-33`). */
  packageMl?: number;
  source: 'off';
  quality: 'assumed';
}

/** A listed value that is no number, out of bounds, or % vol of a food per 100 g; a portion larger than its package. */
export type RejectedValue = 'kcal' | 'portion' | NullableNutrient;

/** What is listed as prepared but not as sold, and so left out (`d-19`): every value, or the energy; null: neither. */
export type OnlyPrepared = 'all' | 'energy' | null;

export type OffLookup =
  | { status: 'found'; barcode: string; draft: OffDraft; rejected: RejectedValue[]; onlyPrepared: OnlyPrepared }
  | { status: 'not-found'; barcode: string }
  /** Nothing was sent. */
  | { status: 'offline'; barcode: string }
  /** `unreachable`: no answer; `busy`: too many reads (15 a minute); `failed`: an answer that is no product. */
  | { status: 'unreachable' | 'busy' | 'failed'; barcode: string };

const text = z.string().trim().catch('');
const tags = z.array(z.unknown()).catch([]);
const NutrientValueSchema = z.object({ value: z.unknown().optional(), value_computed: z.unknown().optional(), unit: text });
const SetSchema = z.object({
  preparation: text,
  source: text,
  per: text,
  per_quantity: z.unknown().optional(),
  per_unit: text,
  nutrients: z.record(z.string(), NutrientValueSchema.catch({ value: undefined, value_computed: undefined, unit: '' })).catch({}),
});
type NutrientSet = z.infer<typeof SetSchema>;
const ProductSchema = z.object({
  code: text,
  product_name: text,
  product_name_cs: text,
  product_name_en: text,
  brands: text,
  product_quantity: z.unknown().optional(),
  product_quantity_unit: text,
  serving_quantity: z.unknown().optional(),
  serving_quantity_unit: text,
  ingredients_text: text,
  ingredients_text_cs: text,
  ingredients_text_en: text,
  allergens_tags: tags,
  traces_tags: tags,
  // Asked for by place, the sets come as an object with the places as keys.
  nutrition: z
    .object({ input_sets: z.union([z.array(z.unknown()), z.record(z.string(), z.unknown()).transform((sets) => Object.values(sets))]) })
    .catch({ input_sets: [] }),
});
const ResponseSchema = z.object({
  result: z.object({ id: z.string() }),
  product: ProductSchema.optional(),
});

/** Some numbers are sent as text. Null: not listed; NaN: listed but no number. */
function toNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'number') return value;
  return typeof value === 'string' && /^\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : Number.NaN;
}

/** Four decimals, finer than any label; also removes the noise of computed values. */
const rounded = (value: number): number => Number(value.toFixed(4));

/** What to multiply the values of a set by to get them per 100 g or ml, and which of the two; null when that is not known. */
function per100Of(set: NutrientSet): { factor: number; basis: NutrientBasis } | null {
  switch (set.per) {
    case '100g':
    case '100ml':
      return { factor: 1, basis: set.per };
    case 'serving': {
      const quantity = toNumber(set.per_quantity);
      const unit = set.per_unit.toLowerCase();
      // Rounded values of a very small serving say too little about 100 g; their own limit is 5 too.
      if (quantity === null || !(quantity >= 5) || (unit !== 'g' && unit !== 'ml')) return null;
      return { factor: 100 / quantity, basis: unit === 'g' ? '100g' : '100ml' };
    }
    default:
      return null;
  }
}

const GRAMS: Readonly<Record<string, number>> = { g: 1, mg: 1e-3, µg: 1e-6, mcg: 1e-6 };

type UsableSet = NonNullable<ReturnType<typeof per100Of>> & Pick<NutrientSet, 'nutrients'>;

/** The sets to read, best first. */
function readSets(listed: readonly unknown[]): { sets: UsableSet[]; onlyPrepared: OnlyPrepared } {
  const withValues = listed
    .map((set) => SetSchema.safeParse(set))
    .flatMap((set) => (set.success ? [set.data] : []))
    .filter((set) => set.source !== 'estimate' && Object.values(set.nutrients).some((n) => toNumber(n.value) !== null));
  const asSold = withValues.filter((set) => set.preparation === 'as_sold');
  const prepared = withValues.filter((set) => set.preparation === 'prepared');
  const hasEnergy = (set: NutrientSet) => [KCAL, KJ].some((field) => toNumber(set.nutrients[field]?.value) !== null);
  return {
    sets: asSold.flatMap((set) => {
      const per100 = per100Of(set);
      return per100 === null ? [] : [{ ...per100, nutrients: set.nutrients }];
    }),
    onlyPrepared:
      asSold.length === 0 && prepared.length > 0 ? 'all' : prepared.some(hasEnergy) && !asSold.some(hasEnergy) ? 'energy' : null,
  };
}

function readNutrients(sets: readonly UsableSet[], basis: NutrientBasis) {
  const rejected: RejectedValue[] = [];
  const read = (key: 'kcal' | NullableNutrient, listed: number | null): number | null => {
    if (listed === null) return null;
    const checked = NutrientsSchema.shape[key].safeParse(rounded(listed));
    if (checked.success) return checked.data ?? null;
    if (!rejected.includes(key)) rejected.push(key);
    return null;
  };
  /** From the first set that lists it. Null: not listed; NaN: no number, or in a unit that does not fit. */
  const listedAs = (field: string, units: Readonly<Record<string, number>>, isShare = false): number | null => {
    for (const { nutrients, factor } of sets) {
      const nutrient = nutrients[field];
      if (nutrient === undefined) continue;
      // Salt worked out from the listed sodium is the same fact. Their computed energy is not a listed one.
      const value = toNumber(nutrient.value) ?? (field === NUTRIENTS.saltG ? toNumber(nutrient.value_computed) : null);
      if (value !== null) return value * (units[nutrient.unit] ?? Number.NaN) * (isShare ? 1 : factor);
    }
    return null;
  };
  const kj = listedAs(KJ, { kJ: 1 });
  const kcal =
    read('kcal', listedAs(KCAL, { kcal: 1 })) ?? read('kcal', kj === null ? null : Number(kcalFromKj(kj).toFixed(1)));

  const value = (key: NullableNutrient): number | null => {
    if (key !== 'alcoholG') {
      const grams = listedAs(NUTRIENTS[key], GRAMS);
      return read(key, grams === null ? null : key === 'caffeineMg' ? grams * 1000 : grams);
    }
    const listed = listedAs(NUTRIENTS[key], { '% vol': 1 }, true);
    if (listed === null) return null;
    // % vol says nothing about grams per 100 g without a density; 0 is 0 in both.
    return read(key, listed > 100 || (basis === '100g' && listed !== 0) ? Number.NaN : Number(alcoholGFromPercentVol(listed).toFixed(2)));
  };
  const main = { proteinG: value('proteinG'), fatG: value('fatG'), carbsG: value('carbsG'), fibreG: value('fibreG') };
  const optional = (['sugarsG', 'saturatedFatG', 'saltG', 'caffeineMg', 'alcoholG'] as const).flatMap((key) => {
    const v = value(key);
    return v === null ? [] : [[key, v] as const];
  });
  const nutrients: OffDraft['nutrients'] = { kcal, ...main, ...Object.fromEntries(optional) };
  return { nutrients, rejected };
}

/** The tags as listed, e.g. "en:milk"; one a contributor typed freely can have any words. */
const tagList = (list: readonly unknown[]): string[] =>
  [...new Set(list.filter((t) => typeof t === 'string').map((t) => t.trim()))]
    .filter((t) => t !== '' && t.length <= 100)
    .slice(0, 50);

function readFacts(product: z.infer<typeof ProductSchema>, retrievedOn: string): Food['facts'] {
  // Czech first, then the language of the package, then English.
  const listed = product.ingredients_text_cs || product.ingredients_text || product.ingredients_text_en;
  // Underscores mark allergens there; they are no part of the text.
  const ingredientsText = listed.replace(/_([^_]+)_/g, '$1').slice(0, 10_000).trim();
  const allergens = tagList(product.allergens_tags);
  const traces = tagList(product.traces_tags);
  if (ingredientsText === '' && allergens.length === 0 && traces.length === 0) return undefined;
  return FoodFactsSchema.parse({
    ingredientsText: ingredientsText === '' ? null : ingredientsText,
    allergens,
    traces,
    source: 'off',
    retrievedOn,
  });
}

/**
 * One portion (`d-20`), or null when there is none to offer: 100 g or ml is often
 * only a placeholder, one equal to the package is there already, and one in
 * another unit does not fit the food. One larger than the package, such as a
 * soup with its water, cannot be a portion as sold.
 */
function readPortion(
  { serving_quantity: listed, serving_quantity_unit: listedUnit }: z.infer<typeof ProductSchema>,
  unit: Serving['unit'],
  packAmount: number | null,
): Serving | 'rejected' | null {
  const amount = toNumber(listed);
  if (amount === null || listedUnit.toLowerCase() !== unit) return null;
  const portion = ServingSchema.safeParse({ label: '1 porce', amount: rounded(amount), unit });
  if (!portion.success) return 'rejected';
  if (portion.data.amount === 100 || portion.data.amount === packAmount) return null;
  return packAmount !== null && portion.data.amount > packAmount ? 'rejected' : portion.data;
}

/** The answer of the API as a draft; `today` is the retrieval date, `YYYY-MM-DD`. */
export function parseOffResponse(json: unknown, barcode: string, today: string): OffLookup {
  const parsed = ResponseSchema.safeParse(json);
  if (!parsed.success) return { status: 'failed', barcode };
  const { result, product } = parsed.data;
  // The second one is a cosmetic or pet food, say, listed on a sister site.
  if (['product_not_found', 'product_found_with_a_different_product_type'].includes(result.id)) {
    return { status: 'not-found', barcode };
  }
  if (product === undefined) return { status: 'failed', barcode };

  const quantityUnit = product.product_quantity_unit.toLowerCase();
  const { sets, onlyPrepared } = readSets(product.nutrition.input_sets);
  // "100g" is also their default for drinks, so a package sold in ml decides.
  const basis: NutrientBasis = quantityUnit === 'ml' ? '100ml' : (sets[0]?.basis ?? '100g');
  const fitting = sets.filter((set) => set.basis === basis);
  // For the same reason only a drink may take values from a set per 100 g.
  const others = basis === '100ml' && quantityUnit === 'ml' ? sets.filter((set) => set.basis !== basis) : [];
  const { nutrients, rejected } = readNutrients([...fitting, ...others], basis);

  const name = (product.product_name_cs || product.product_name || product.product_name_en).slice(0, 120).trim();
  const nameEn = product.product_name_en.slice(0, 120).trim();
  const brand = product.brands.slice(0, 80).trim();
  const unit = BASIS_UNIT[basis];
  const pack = ServingSchema.safeParse({ label: '1 balení', amount: toNumber(product.product_quantity), unit });
  const hasPack = pack.success && quantityUnit === unit;
  const portion = readPortion(product, unit, hasPack ? pack.data.amount : null);
  if (portion === 'rejected') rejected.push('portion');
  const facts = readFacts(product, today);
  return {
    status: 'found',
    barcode,
    draft: {
      name,
      ...(nameEn !== '' && nameEn !== name && { nameEn }),
      ...(brand !== '' && { brand }),
      barcode,
      basis,
      nutrients,
      servings: [...(hasPack && unit === 'g' ? [pack.data] : []), ...(typeof portion === 'object' && portion !== null ? [portion] : [])],
      ...(hasPack && unit === 'ml' && { packageMl: pack.data.amount }),
      source: 'off',
      quality: 'assumed',
      // Their own code can have leading zeros that the package does not show.
      sourceRef: { offCode: /^\d{8,14}$/.test(product.code) ? product.code : barcode, retrievedOn: today },
      ...(facts !== undefined && { facts }),
    },
    rejected,
    onlyPrepared,
  };
}

export interface OffLookupOptions {
  fetchFn: typeof fetch;
  /** `navigator.onLine`: false sends nothing. */
  online: boolean;
  /** Local date, `YYYY-MM-DD`. */
  today: string;
  timeoutMs?: number;
}

/** One product read. `barcode` must be a valid EAN or UPC, so that nothing else can be sent. */
export async function lookupOpenFoodFacts(
  barcode: string,
  { fetchFn, online, today, timeoutMs = 10_000 }: OffLookupOptions,
): Promise<OffLookup> {
  if (!isValidEan(barcode)) throw new Error('Not a valid barcode.');
  if (!online) return { status: 'offline', barcode };
  let res: Response;
  let json: unknown;
  try {
    res = await fetchFn(`${OFF_API}/${barcode}?fields=${FIELDS}`, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      // What was eaten does not belong in the HTTP cache.
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return { status: 'unreachable', barcode };
  }
  if (res.status === 429) return { status: 'busy', barcode };
  // A product that is not there is a 404 with an answer in JSON.
  if (!res.ok && res.status !== 404) return { status: 'failed', barcode };
  try {
    json = await res.json();
  } catch (error) {
    // The time can run out while the answer is still coming.
    return { status: error instanceof SyntaxError ? 'failed' : 'unreachable', barcode };
  }
  return parseOffResponse(json, barcode, today);
}

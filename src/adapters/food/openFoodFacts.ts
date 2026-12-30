// Open Food Facts product → food draft (M3d plan §6; Q2 and Q10 in §11). No
// Dexie, no DOM; `fetch` and the date are passed in. Only the barcode leaves
// the device: no app name, account or cookie. What a contributor typed can be
// wrong, so every field is checked alone and a value that cannot be right is
// left out and reported, never guessed (rule 3).
import { z } from 'zod';
import {
  alcoholGFromPercentVol,
  isValidEan,
  kcalFromKj,
  type NullableNutrient,
} from '../../engines/nutrition/foodMath.ts';
import { FoodFactsSchema, NutrientsSchema, ServingSchema, type Food, type Nutrients } from '../../storage/schema/food.ts';
import { BASIS_UNIT, type NutrientBasis } from '../../types/food.ts';

export const OFF_API = 'https://world.openfoodfacts.org/api/v3/product';

const PRODUCT_FIELDS = [
  'code',
  'product_name',
  'product_name_cs',
  'product_name_en',
  'brands',
  // Not read, but without it the API leaves out the next two (seen 2026-12-22).
  'quantity',
  'product_quantity',
  'product_quantity_unit',
  'nutrition_data_per',
  'ingredients_text',
  'ingredients_text_cs',
  'ingredients_text_en',
  'allergens_tags',
  'traces_tags',
] as const;

/**
 * Their names per 100 g or 100 ml. Asked for one by one: the whole
 * `nutriments` object also holds the NOVA score, which is not wanted (Q10).
 */
const NUTRIMENTS = {
  proteinG: 'proteins_100g',
  fatG: 'fat_100g',
  carbsG: 'carbohydrates_100g',
  fibreG: 'fiber_100g',
  sugarsG: 'sugars_100g',
  saturatedFatG: 'saturated-fat_100g',
  saltG: 'salt_100g',
  /** In grams. */
  caffeineMg: 'caffeine_100g',
  /** In % vol, not grams. */
  alcoholG: 'alcohol_100g',
} as const satisfies Record<NullableNutrient, string>;
const KCAL = 'energy-kcal_100g';
/** `energy_100g` is in kJ too, and older entries have only that. */
const KJ = ['energy-kj_100g', 'energy_100g'] as const;

const FIELDS = [...PRODUCT_FIELDS, ...[KCAL, ...KJ, ...Object.values(NUTRIMENTS)].map((f) => `nutriments.${f}`)].join(',');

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

/** A listed value that is no number, out of bounds, or % vol of a food per 100 g. */
export type RejectedValue = 'kcal' | NullableNutrient;

export type OffLookup =
  | { status: 'found'; barcode: string; draft: OffDraft; rejected: RejectedValue[] }
  | { status: 'not-found'; barcode: string }
  /** Nothing was sent. */
  | { status: 'offline'; barcode: string }
  /** `unreachable`: no answer; `busy`: too many reads (15 a minute); `failed`: an answer that is no product. */
  | { status: 'unreachable' | 'busy' | 'failed'; barcode: string };

const text = z.string().trim().catch('');
const tags = z.array(z.unknown()).catch([]);
const ProductSchema = z.object({
  code: text,
  product_name: text,
  product_name_cs: text,
  product_name_en: text,
  brands: text,
  product_quantity: z.unknown().optional(),
  product_quantity_unit: text,
  nutrition_data_per: text,
  ingredients_text: text,
  ingredients_text_cs: text,
  ingredients_text_en: text,
  allergens_tags: tags,
  traces_tags: tags,
  nutriments: z.record(z.string(), z.unknown()).catch({}),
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

function readNutrients(nutriments: Record<string, unknown>, basis: NutrientBasis) {
  const rejected: RejectedValue[] = [];
  const read = (key: RejectedValue, listed: number | null): number | null => {
    if (listed === null) return null;
    const checked = NutrientsSchema.shape[key].safeParse(rounded(listed));
    if (checked.success) return checked.data ?? null;
    if (!rejected.includes(key)) rejected.push(key);
    return null;
  };
  const kj = KJ.map((field) => toNumber(nutriments[field])).find((v) => v !== null) ?? null;
  const kcal =
    read('kcal', toNumber(nutriments[KCAL])) ?? read('kcal', kj === null ? null : Number(kcalFromKj(kj).toFixed(1)));

  const value = (key: NullableNutrient): number | null => {
    const listed = toNumber(nutriments[NUTRIMENTS[key]]);
    if (listed === null) return null;
    if (key === 'caffeineMg') return read(key, listed * 1000);
    if (key !== 'alcoholG') return read(key, listed);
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
  // "100g" is also their default for drinks, so a package sold in ml decides.
  const basis: NutrientBasis = product.nutrition_data_per === '100ml' || quantityUnit === 'ml' ? '100ml' : '100g';
  const { nutrients, rejected } = readNutrients(product.nutriments, basis);

  const name = (product.product_name_cs || product.product_name || product.product_name_en).slice(0, 120).trim();
  const nameEn = product.product_name_en.slice(0, 120).trim();
  const brand = product.brands.slice(0, 80).trim();
  const unit = BASIS_UNIT[basis];
  const pack = ServingSchema.safeParse({ label: '1 balení', amount: toNumber(product.product_quantity), unit });
  const hasPack = pack.success && quantityUnit === unit;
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
      servings: hasPack && unit === 'g' ? [pack.data] : [],
      ...(hasPack && unit === 'ml' && { packageMl: pack.data.amount }),
      source: 'off',
      quality: 'assumed',
      // Their own code can have leading zeros that the package does not show.
      sourceRef: { offCode: /^\d{8,14}$/.test(product.code) ? product.code : barcode, retrievedOn: today },
      ...(facts !== undefined && { facts }),
    },
    rejected,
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

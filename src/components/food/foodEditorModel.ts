// The food editor's form and the food it makes (M3d plan §1 `#/food/edit`;
// Q5, Q27, Q28, Q43, Q45, Q46, Q49 and Q51 in §11). The kcal check and the
// conversions from kJ and % vol are the nutrition engine's; the food schema has the bounds.
import {
  alcoholFromEnergy,
  alcoholGFromPercentVol,
  checkLabelKcal,
  kcalFromKj,
  kjFromKcal,
  nutrientsForAmount,
  percentVolFromAlcoholG,
  type AlcoholFromEnergy,
  type NullableNutrient,
} from '../../engines/nutrition/foodMath.ts';
import type { OffDraft, RejectedValue } from '../../adapters/food/openFoodFacts.ts';
import { recipeValues, usesFood } from '../../storage/recipeUpdate.ts';
import type { FoodContent } from '../../storage/repos/foodRepo.ts';
import {
  FOOD_SOURCE_QUALITY,
  type DensityQuality,
  type Food,
  type FoodEntry,
  type FoodSource,
  type Nutrients,
  type Serving,
} from '../../storage/schema/food.ts';
import type { ValidationIssue } from '../../storage/validation.ts';
import { sameRecord } from '../../storage/sync/records.ts';
import { BASIS_UNIT, type AmountUnit, type NutrientBasis } from '../../types/food.ts';
import type { DataQuality } from '../../types/quality.ts';
import { fmtInt } from '../energy/format.ts';
import { parseDecimal } from '../parseNumber.ts';
import { FOOD_SOURCE_LABELS } from './format.ts';

interface NutrientField {
  key: NullableNutrient;
  label: string;
  unit: 'g' | 'mg';
}

/** After the energy, in the order of a label (Reg. (EU) 1169/2011), so it can be typed from top to bottom. */
export const LABEL_NUTRIENTS = [
  { key: 'fatG', label: 'Fat', unit: 'g' },
  { key: 'saturatedFatG', label: 'Saturated fat', unit: 'g' },
  { key: 'carbsG', label: 'Carbohydrate', unit: 'g' },
  { key: 'sugarsG', label: 'Sugars', unit: 'g' },
  { key: 'fibreG', label: 'Fibre', unit: 'g' },
  { key: 'proteinG', label: 'Protein', unit: 'g' },
  { key: 'saltG', label: 'Salt', unit: 'g' },
] as const satisfies readonly NutrientField[];

/** Not on every label (Q43); quick add has the alcohol too (`g-4`). */
export const OTHER_NUTRIENTS = [
  { key: 'caffeineMg', label: 'Caffeine', unit: 'mg' },
  { key: 'alcoholG', label: 'Alcohol', unit: 'g' },
] as const satisfies readonly NutrientField[];

const ALL_NUTRIENTS: readonly NutrientField[] = [...LABEL_NUTRIENTS, ...OTHER_NUTRIENTS];

/** Always stored, null when not known; the others are left out of a food when empty. */
const isAlwaysStored = (key: NullableNutrient): boolean => ['proteinG', 'fatG', 'carbsG', 'fibreG'].includes(key);

/** What a package sold in ml can be called (`d-33`). */
export const PACKAGE_WORDS = ['plechovka', 'lahev', 'krabice', 'balení'] as const;

/** What the food editor offers after *Add serving* (`b-59`): spoon, tablespoon, mug and scoop, always without a weight. */
export const SPOON_WORDS = ['lžička', 'lžíce', 'hrnek', 'odměrka'] as const;

/** The spoons that no other serving has yet, as the names they get; "Lžička" and "1 lžička" are the same. */
export function spoonsToOffer(servings: readonly ServingRow[], index: number): string[] {
  const nameOf = (label: string) => label.trim().toLowerCase().replace(/^1\s+/, '');
  const taken = new Set(servings.filter((_, i) => i !== index).map((s) => nameOf(s.label)));
  return SPOON_WORDS.filter((word) => !taken.has(word)).map((word) => `1 ${word}`);
}

export interface ServingRow {
  label: string;
  amount: string;
  /** A package in ml from a lookup: its name is picked from `PACKAGE_WORDS`, and is '' until then. */
  isPackage?: true;
}

/** Everything as typed. */
export interface FoodForm {
  name: string;
  nameEn: string;
  brand: string;
  barcode: string;
  basis: NutrientBasis;
  energy: string;
  energyUnit: 'kcal' | 'kJ';
  /** '' means not known. */
  nutrients: Record<NullableNutrient, string>;
  /** `perG`: the caffeine is typed in mg per gram of dry leaf, for yerba mate (D36). */
  caffeineUnit: 'per100' | 'perG';
  /** `vol`: the alcohol is typed as % vol, for a drink per 100 ml (Q51). */
  alcoholUnit: 'g' | 'vol';
  /** g/ml of a drink, for recipes; '' means not known (Q27). */
  density: string;
  /** Null until picked: the app does not guess how the density was found (Q60). */
  densityQuality: DensityQuality | null;
  servings: ServingRow[];
  /** Null until picked: the app does not guess where values come from (rule 3). */
  source: FoodSource | null;
  /** "Checked against the label": makes unchanged Open Food Facts values `measured` (plan §5). */
  labelChecked: boolean;
  note: string;
}

/**
 * What the form is filled in from and compared with: the stored food being
 * edited, or a product just looked up, which may lack its kcal.
 */
export type FoodBase = Omit<OffDraft, 'barcode' | 'source' | 'quality'> &
  Pick<Food, 'barcode' | 'source' | 'quality' | 'note' | 'densityGPerMl' | 'densityQuality' | 'ediblePortion' | 'caffeineMgPerG'>;

export function newFoodForm(name: string, barcode = ''): FoodForm {
  return {
    name,
    nameEn: '',
    brand: '',
    barcode,
    basis: '100g',
    energy: '',
    energyUnit: 'kcal',
    nutrients: {
      proteinG: '',
      fatG: '',
      carbsG: '',
      fibreG: '',
      sugarsG: '',
      saturatedFatG: '',
      saltG: '',
      caffeineMg: '',
      alcoholG: '',
    },
    caffeineUnit: 'per100',
    alcoholUnit: 'g',
    density: '',
    densityQuality: null,
    servings: [],
    source: null,
    labelChecked: false,
    note: '',
  };
}

export const capitalized = (sentence: string): string => sentence.charAt(0).toUpperCase() + sentence.slice(1);

const text = (value: number | null | undefined): string => (value == null ? '' : String(value));

export function foodForm(food: FoodBase): FoodForm {
  const n = food.nutrients;
  return {
    name: food.name,
    nameEn: food.nameEn ?? '',
    brand: food.brand ?? '',
    barcode: food.barcode ?? '',
    basis: food.basis,
    energy: text(n.kcal),
    energyUnit: 'kcal',
    nutrients: {
      proteinG: text(n.proteinG),
      fatG: text(n.fatG),
      carbsG: text(n.carbsG),
      fibreG: text(n.fibreG),
      sugarsG: text(n.sugarsG),
      saturatedFatG: text(n.saturatedFatG),
      saltG: text(n.saltG),
      caffeineMg: text(food.caffeineMgPerG ?? n.caffeineMg),
      alcoholG: text(n.alcoholG),
    },
    caffeineUnit: food.caffeineMgPerG === undefined ? 'per100' : 'perG',
    alcoholUnit: 'g',
    density: text(food.densityGPerMl),
    densityQuality: food.densityQuality ?? null,
    servings: [
      ...(food.packageMl === undefined ? [] : [{ label: '', amount: String(food.packageMl), isPackage: true as const }]),
      ...food.servings.map((s) => ({ label: s.label, amount: String(s.amount) })),
    ],
    // Values without kcal cannot be saved as the product's own.
    source: n.kcal === null ? null : food.source,
    labelChecked: food.source === 'off' && food.quality === 'measured',
    note: food.note ?? '',
  };
}

/** Sources to pick from: Kuba's own two, and a database food's own source. */
export function sourceChoices(base: FoodBase | null): FoodSource[] {
  const own: FoodSource[] = ['label', 'own'];
  return base === null || base.nutrients.kcal === null || own.includes(base.source) ? own : [base.source, ...own];
}

/** The stored energy of `base` as its field shows it in `unit`; null for a new food. */
function storedEnergy(base: FoodBase | null, unit: FoodForm['energyUnit']): string | null {
  if (base === null) return null;
  const { kcal } = base.nutrients;
  if (kcal === null) return null;
  return String(unit === 'kcal' ? kcal : Math.round(kjFromKcal(kcal)));
}

/** The form with another unit of energy; a stored value is converted, as in `withAlcoholUnit` (Q61). */
export function withEnergyUnit(form: FoodForm, energyUnit: FoodForm['energyUnit'], base: FoodBase | null): FoodForm {
  const isStored = form.energy === storedEnergy(base, form.energyUnit);
  return { ...form, energyUnit, energy: (isStored ? storedEnergy(base, energyUnit) : null) ?? form.energy };
}

/**
 * Energy in kcal; kJ are converted and kept to one decimal, finer than any
 * label. A stored value shown in kJ and not changed keeps its exact kcal.
 */
function parseEnergy(form: FoodForm, base: FoodBase | null): number | null | 'invalid' {
  const value = parseDecimal(form.energy);
  if (typeof value !== 'number' || form.energyUnit === 'kcal') return value;
  if (base !== null && form.energy === storedEnergy(base, 'kJ')) return base.nutrients.kcal;
  return Number(kcalFromKj(value).toFixed(1));
}

/** The kcal a kJ value makes, to show next to it; null when there is none to show. */
export function convertedKcal(form: FoodForm, base: FoodBase | null): number | null {
  const kcal = form.energyUnit === 'kJ' ? parseEnergy(form, base) : null;
  return kcal === 'invalid' ? null : kcal;
}

/** The stored alcohol of `base` as its field shows it in `unit`; null when there is none. */
function storedAlcohol(base: FoodBase | null, unit: FoodForm['alcoholUnit']): string | null {
  const grams = base?.nutrients.alcoholG;
  if (grams == null) return null;
  return String(unit === 'g' ? grams : Number(percentVolFromAlcoholG(grams).toFixed(2)));
}

/**
 * The form with another unit of alcohol. A stored value is converted, so it
 * stays the same alcohol; a typed number is taken as typed, in the picked unit.
 */
export function withAlcoholUnit(form: FoodForm, alcoholUnit: FoodForm['alcoholUnit'], base: FoodBase | null): FoodForm {
  const isStored = form.nutrients.alcoholG === storedAlcohol(base, form.alcoholUnit);
  const alcoholG = (isStored ? storedAlcohol(base, alcoholUnit) : null) ?? form.nutrients.alcoholG;
  return { ...form, alcoholUnit, nutrients: { ...form.nutrients, alcoholG } };
}

/**
 * Alcohol in g per 100 ml; % vol are converted and kept to two decimals, finer
 * than any label. A share above 100, or of a food per 100 g, is not valid. A
 * stored value shown in % vol and not changed keeps its exact grams.
 */
function parseAlcohol(form: FoodForm, base: FoodBase | null): number | null | 'invalid' {
  const typed = form.nutrients.alcoholG;
  const value = parseDecimal(typed);
  if (typeof value !== 'number' || form.alcoholUnit === 'g') return value;
  if (form.basis !== '100ml') return 'invalid';
  if (typed === storedAlcohol(base, 'vol')) return base?.nutrients.alcoholG ?? null;
  return value <= 100 ? Number(alcoholGFromPercentVol(value).toFixed(2)) : 'invalid';
}

/** The grams a % vol value makes, to show next to it; null when there is none to show. */
export function convertedAlcoholG(form: FoodForm, base: FoodBase | null): number | null {
  const grams = form.alcoholUnit === 'vol' ? parseAlcohol(form, base) : null;
  return grams === 'invalid' ? null : grams;
}

/** The stored caffeine of `base` as its field shows it in `unit`; null when there is none. */
function storedCaffeine(base: FoodBase | null, unit: FoodForm['caffeineUnit']): string | null {
  const mg = base?.caffeineMgPerG ?? base?.nutrients.caffeineMg;
  if (mg == null) return null;
  if (unit === (base?.caffeineMgPerG === undefined ? 'per100' : 'perG')) return String(mg);
  // Three decimals hide floating-point noise such as 8.2 × 100.
  return String(Number((unit === 'perG' ? mg / 100 : mg * 100).toFixed(3)));
}

/** The form with another unit of caffeine; a stored value is converted, as in `withAlcoholUnit`. */
export function withCaffeineUnit(form: FoodForm, caffeineUnit: FoodForm['caffeineUnit'], base: FoodBase | null): FoodForm {
  const isStored = form.nutrients.caffeineMg === storedCaffeine(base, form.caffeineUnit);
  const caffeineMg = (isStored ? storedCaffeine(base, caffeineUnit) : null) ?? form.nutrients.caffeineMg;
  return { ...form, caffeineUnit, nutrients: { ...form.nutrients, caffeineMg } };
}

/** The density typed for a drink; null when there is none. */
export function densityOf(form: FoodForm): number | null {
  const value = form.basis === '100ml' ? parseDecimal(form.density) : null;
  return typeof value === 'number' && value > 0 ? value : null;
}

/** `caffeineMgPerG` only when the caffeine was typed per gram of leaf; its per-100 value is then not known. */
type Parsed =
  | { nutrients: Nutrients; caffeineMgPerG?: number; errors: [] }
  | { nutrients: null; caffeineMgPerG?: undefined; errors: string[] };

function parseNutrients(form: FoodForm, base: FoodBase | null): Parsed {
  const errors: string[] = [];
  const kcal = parseEnergy(form, base);
  if (kcal === 'invalid') errors.push('Energy: enter a number.');
  if (kcal === null) errors.push('Energy: enter the kcal or kJ.');
  const read = (key: NullableNutrient, label: string): number | null => {
    const value = key === 'alcoholG' ? parseAlcohol(form, base) : parseDecimal(form.nutrients[key]);
    if (value !== 'invalid') return value;
    const isVol = key === 'alcoholG' && form.alcoholUnit === 'vol';
    errors.push(
      !isVol
        ? `${label}: enter a number.`
        : form.basis === '100ml'
          ? `${label}: enter % vol from 0 to 100.`
          : `${label}: % vol is only for a drink per 100 ml; enter grams.`,
    );
    return null;
  };
  const values = new Map(ALL_NUTRIENTS.map(({ key, label }) => [key, read(key, label)] as const));
  const perG = form.caffeineUnit === 'perG' ? (values.get('caffeineMg') ?? null) : null;
  if (perG !== null) {
    if (form.basis !== '100g') errors.push('Caffeine: mg per g of dry leaf is only for a food per 100 g.');
    values.set('caffeineMg', null);
  }
  // Absent and null both mean not known; a stored food keeps the one it has.
  const more = [...values].filter(
    ([key, value]) => !isAlwaysStored(key) && (value !== null || base?.nutrients[key] !== undefined),
  );
  if (typeof kcal !== 'number' || errors.length > 0) return { nutrients: null, errors };
  return {
    nutrients: {
      kcal,
      proteinG: values.get('proteinG') ?? null,
      fatG: values.get('fatG') ?? null,
      carbsG: values.get('carbsG') ?? null,
      fibreG: values.get('fibreG') ?? null,
      ...Object.fromEntries(more),
    },
    ...(perG !== null && { caffeineMgPerG: perG }),
    errors: [],
  };
}

/** The values as entered are still those of `base`. */
const hasBaseValues = (form: FoodForm, { nutrients, caffeineMgPerG }: Parsed, base: FoodBase): boolean =>
  form.basis === base.basis && caffeineMgPerG === base.caffeineMgPerG && sameRecord(nutrients, base.nutrients);

/**
 * The alcohol that "Fill from the energy" gives (`g-4`), or null: only for a
 * NutriDatabáze food with an energy gap whose own values are unchanged. What
 * is in the alcohol field does not matter.
 */
export function energyAlcohol(form: FoodForm, base: FoodBase | null): AlcoholFromEnergy | null {
  if (base?.source !== 'ndb' || form.source !== 'ndb') return null;
  const own = { ...base, nutrients: { ...base.nutrients, alcoholG: null } };
  const parsed = parseNutrients({ ...form, alcoholUnit: 'g', nutrients: { ...form.nutrients, alcoholG: '' } }, own);
  return parsed.nutrients !== null && hasBaseValues(form, parsed, own) ? alcoholFromEnergy(parsed.nutrients) : null;
}

/** The alcohol field holds the value that `energyAlcohol` gives. */
export const isEnergyAlcohol = (form: FoodForm, found: AlcoholFromEnergy): boolean =>
  form.alcoholUnit === 'g' && parseDecimal(form.nutrients.alcoholG) === found.alcoholG;

/** The form after "Fill from the energy". */
export const withEnergyAlcohol = (form: FoodForm, { alcoholG }: AlcoholFromEnergy): FoodForm => ({
  ...form,
  alcoholUnit: 'g',
  nutrients: { ...form.nutrients, alcoholG: String(alcoholG) },
});

/**
 * The only change to its values that a NutriDatabáze food keeps its source
 * with: alcohol, which the database does not have, filled in from its energy
 * or taken out again. It stays `estimated` like the food (M3g plan §4.2).
 */
function onlyFillsAlcohol(form: FoodForm, base: FoodBase): boolean {
  const found = energyAlcohol(form, base);
  return found !== null && (form.nutrients.alcoholG.trim() === '' || isEnergyAlcohol(form, found));
}

/**
 * The kcal check in words, or null (plan §3; Q24, Q25 and Q28): a possible typo,
 * never an error, and it changes nothing. USDA's own values are no typo: its
 * energy factors differ by food, so cocoa has 228 kcal, not 359 (Q83).
 */
export function kcalWarning(form: FoodForm, base: FoodBase | null): string | null {
  const parsed = parseNutrients(form, base);
  const { nutrients } = parsed;
  if (nutrients === null) return null;
  if (base?.source === 'fdc' && hasBaseValues(form, parsed, base)) return null;
  const check = checkLabelKcal(nutrients);
  if (!check.warn) return null;
  const sum = `${check.isLowerBound ? 'The values entered alone' : 'The values entered'} add up to about ${fmtInt(check.atwaterKcal)} kcal, not ${fmtInt(nutrients.kcal)}.`;
  // Something not entered can only explain a sum that is too low.
  const missing =
    check.atwaterKcal > nutrients.kcal
      ? []
      : [
          ...(nutrients.fibreG === null ? ['fibre'] : []),
          ...(form.basis === '100ml' && nutrients.alcoholG == null ? ['alcohol'] : []),
        ];
  if (missing.length === 0) return `${sum} Check for a typo.`;
  return `${sum} ${capitalized(missing.join(' and '))} ${missing.length === 1 ? 'is' : 'are'} not entered, which may explain the difference; otherwise check for a typo.`;
}

/** The servings as entered, for a food or a recipe; what is missing goes to `errors`. */
export function parseServings(rows: readonly ServingRow[], unit: AmountUnit, errors: string[]): Serving[] {
  return rows
    .map((s) => ({ label: s.label.trim(), amount: s.amount.trim(), isPackage: s.isPackage === true }))
    // An empty row was added and not used.
    .filter((s) => s.isPackage || s.label !== '' || s.amount !== '')
    .flatMap(({ label, amount: typed, isPackage }) => {
      const amount = parseDecimal(typed);
      if (label === '') {
        errors.push(isPackage ? `Package: pick what it is called (${PACKAGE_WORDS.join(', ')}).` : `Serving of ${typed} ${unit}: enter a name.`);
      }
      if (typeof amount !== 'number') errors.push(`${isPackage ? 'Package' : `Serving ${label}`}: enter the ${unit}.`);
      return label === '' || typeof amount !== 'number' ? [] : [{ label, amount, unit }];
    });
}

function qualityOf(source: FoodSource, form: FoodForm, base: FoodBase | null): DataQuality {
  if (source === 'off') return form.labelChecked ? 'measured' : 'assumed';
  return source === base?.source ? base.quality : (FOOD_SOURCE_QUALITY[source][0] ?? 'assumed');
}

export type FoodResult = { ok: true; content: FoodContent } | { ok: false; errors: string[] };

/** The food as entered; bounds are checked when it is saved. `base` is what the form was filled in from. */
export function buildFood(id: string, form: FoodForm, base: FoodBase | null): FoodResult {
  const errors: string[] = [];
  const name = form.name.trim();
  if (name === '') errors.push('Name: enter a name.');

  const parsed = parseNutrients(form, base);
  const { nutrients } = parsed;
  errors.push(...parsed.errors);

  const servings = parseServings(form.servings, BASIS_UNIT[form.basis], errors);
  const density = form.basis === '100ml' ? parseDecimal(form.density) : null;
  if (density === 'invalid') errors.push('Density: enter a number.');
  if (typeof density === 'number' && form.densityQuality === null) errors.push('Density: pick weighed or estimate.');

  const { source } = form;
  if (source === null) {
    errors.push('Source: pick where the values come from.');
  } else if (base !== null && nutrients !== null && source === base.source && !['label', 'own'].includes(source)) {
    // Changed values are no longer the database's (rule 3, Q46).
    if (!hasBaseValues(form, parsed, base) && !onlyFillsAlcohol(form, base)) {
      errors.push(`Source: these are no longer the values of ${FOOD_SOURCE_LABELS[source]}. Pick label or own estimate.`);
    }
  }
  if (errors.length > 0 || nutrients === null || source === null) return { ok: false, errors };

  const optional = (key: 'nameEn' | 'brand' | 'barcode' | 'note') => {
    const value = key === 'barcode' ? form.barcode.replace(/\s/g, '') : form[key].trim();
    return value === '' ? {} : { [key]: value };
  };
  return {
    ok: true,
    content: {
      id,
      kind: 'food',
      name,
      ...optional('nameEn'),
      ...optional('brand'),
      ...optional('barcode'),
      ...optional('note'),
      basis: form.basis,
      nutrients,
      ...(parsed.caffeineMgPerG !== undefined && { caffeineMgPerG: parsed.caffeineMgPerG }),
      servings,
      source,
      // Each of the two sources to pick has one quality (plan §5).
      quality: qualityOf(source, form, base),
      // Only for foods per 100 ml. Absent and null both mean not known; a stored food keeps the one it has.
      ...(typeof density === 'number'
        ? { densityGPerMl: density, ...(form.densityQuality !== null && { densityQuality: form.densityQuality }) }
        : base?.densityGPerMl === null && form.basis === '100ml' && { densityGPerMl: null }),
      // Not in the editor, so kept.
      ...(base?.sourceRef && { sourceRef: base.sourceRef }),
      ...(base?.ediblePortion !== undefined && { ediblePortion: base.ediblePortion }),
      ...(base?.facts && { facts: base.facts }),
    },
  };
}

/** Logged entries of a food (as edited) that "also update" can change, and those it cannot (Q6, Q14). */
export function entriesToUpdate(entries: readonly FoodEntry[], food: Food): { updatable: number; other: number } {
  const logged = entries.filter((e) => e.foodId === food.id);
  const updatable = logged.filter(
    ({ amount, unit }) => amount !== null && unit !== null && nutrientsForAmount(food, amount, unit) !== null,
  ).length;
  return { updatable, other: logged.length - updatable };
}

/** Recipes that saving `changed` (foods as edited) recomputes, and the names of those it cannot (Q49). */
export function recipesToUpdate(foods: readonly Food[], changed: readonly Food[]): { updatable: number; kept: string[] } {
  // `changed` last: they stand in for their stored versions.
  const library = [...foods, ...changed];
  const users = foods.filter((f) => changed.some((food) => usesFood(f, food.id)));
  const kept = users.filter((f) => f.recipe !== undefined && !recipeValues(f.recipe, library).ok);
  return { updatable: users.length - kept.length, kept: kept.map((f) => f.name) };
}

/** Names of values that Open Food Facts lists but that cannot be used. */
export const rejectedLabels = (keys: readonly RejectedValue[]): string =>
  keys.map((key) => FIELD_LABELS[key] ?? FIELD_LABELS[`nutrients.${key}`] ?? key).join(', ');

const FIELD_LABELS: Readonly<Record<string, string>> = {
  name: 'Name',
  nameEn: 'English name',
  brand: 'Brand',
  barcode: 'Barcode',
  note: 'Note',
  caffeineMgPerG: 'Caffeine',
  servings: 'Servings',
  densityGPerMl: 'Density',
  densityQuality: 'Density',
  'recipe.ingredients': 'Ingredients',
  'recipe.rawTotalG': 'Raw total weight',
  'recipe.cookedYieldG': 'Cooked weight',
  portion: 'Portion',
  nutrients: 'Nutrients',
  'nutrients.kcal': 'Energy',
  ...Object.fromEntries(ALL_NUTRIENTS.map((f) => [`nutrients.${f.key}`, f.label])),
};

/** A failed save in the editor's own words. */
export function issueText({ path, message }: ValidationIssue): string {
  if (path === '') return `${capitalized(message)}.`;
  const serving = /^servings\.(\d+)/.exec(path)?.[1];
  const label = serving === undefined ? (FIELD_LABELS[path] ?? path) : `Serving ${String(Number(serving) + 1)}`;
  return `${label}: ${message}.`;
}

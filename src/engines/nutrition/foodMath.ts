// Food math for the food log (M3d plan §3, spec D25 and D32; Kuba's answers
// Q12–Q15, Q23–Q27 and Q51 in plan §11). Arithmetic on logged food, not physiology:
// totals are inputs with a quality and a source (rule 3), never `Estimate`s.
// A nutrient that is not known stays `null`, never 0. Nothing is rounded here,
// except the alcohol worked out from the energy.
// Constants and quality rules: docs/evidence/nutrition.md, Conventions: food log.
import { BASIS_UNIT, type AmountUnit, type NutrientBasis } from '../../types/food.ts';
import { lowerQuality, MISSING, type DataQuality, type PresentReading, type Reading } from '../../types/quality.ts';
import { supplementCaffeineDoses, type SupplementEntryInput } from './supplements.ts';

// ---- Nutrients -----------------------------------------------------------------

/** Nutrients that may be not known; kcal is always known (Q12). */
export const NULLABLE_NUTRIENTS = [
  'proteinG',
  'fatG',
  'carbsG',
  'fibreG',
  'sugarsG',
  'saturatedFatG',
  'saltG',
  'caffeineMg',
  'alcoholG',
] as const;
export type NullableNutrient = (typeof NULLABLE_NUTRIENTS)[number];

type CoreMacro = 'proteinG' | 'fatG' | 'carbsG' | 'fibreG';

/** Nutrients of a food per 100 g or 100 ml. Absent or `null` = not known; 0 is a stated zero. */
export type NutrientsPer100 = { kcal: number } & Record<CoreMacro, number | null> &
  Partial<Record<Exclude<NullableNutrient, CoreMacro>, number | null | undefined>>;

/** Nutrients of a logged amount: what an entry copies from its food (plan §2). */
export type AmountNutrients = { kcal: number } & Record<CoreMacro, number | null> & {
    caffeineMg?: number | null;
    alcoholG?: number | null;
  };

/** The parts of a food the math needs. */
export interface FoodInput {
  basis: NutrientBasis;
  nutrients: NutrientsPer100;
  /** Caffeine that a gram of dry leaf gives into the drink, mg, for yerba mate per 100 g (D36); absent = not a leaf. */
  caffeineMgPerG?: number | null | undefined;
  /** g/ml of a `100ml` food; absent or `null` = not known (Q14). */
  densityGPerMl?: number | null | undefined;
  /** How the density was found; absent = not known, which counts as `assumed` (Q60). */
  densityQuality?: DataQuality | null | undefined;
}

/**
 * An amount of a food in `unit`; `null` when the units differ and the density
 * is not known. A density is never assumed (rule 3, Q14).
 */
function convertAmount(food: FoodInput, amount: number, from: AmountUnit, to: AmountUnit): number | null {
  if (from === to) return amount;
  const density = food.basis === '100ml' ? food.densityGPerMl : null;
  if (density == null) return null;
  return from === 'g' ? amount / density : amount * density;
}

/**
 * Nutrients known for `per` (in some unit) scaled to `amount` (in the same
 * unit). An unchanged amount gives the same numbers, without rounding noise.
 */
export function scaleNutrients(n: EntryInput['nutrients'], amount: number, per: number): AmountNutrients {
  const one = (v: number): number => (amount === per ? v : (v * amount) / per);
  const scale = (v: number | null): number | null => (v === null ? null : one(v));
  return {
    kcal: one(n.kcal),
    proteinG: scale(n.proteinG),
    fatG: scale(n.fatG),
    carbsG: scale(n.carbsG),
    fibreG: scale(n.fibreG),
    // Copied only when the food has the field (D33).
    ...(n.caffeineMg === undefined ? {} : { caffeineMg: scale(n.caffeineMg) }),
    ...(n.alcoholG === undefined ? {} : { alcoholG: scale(n.alcoholG) }),
  };
}

/**
 * Nutrients of `amount` of a food; `null` when the amount cannot be turned
 * into the food's own unit (grams of a drink without a density, or millilitres
 * of a food per 100 g). Values are per edible part, so the amount is too. For
 * yerba mate the amount is the dry leaf in the gourd, and its caffeine that of
 * the whole filling, however many refills it makes.
 */
export function nutrientsForAmount(food: FoodInput, amount: number, unit: AmountUnit): AmountNutrients | null {
  const own = convertAmount(food, amount, unit, BASIS_UNIT[food.basis]);
  if (own === null) return null;
  const nutrients = scaleNutrients(food.nutrients, own, 100);
  return food.caffeineMgPerG == null ? nutrients : { ...nutrients, caffeineMg: food.caffeineMgPerG * own };
}

const densityQualityOf = (food: FoodInput): DataQuality => food.densityQuality ?? 'assumed';

/**
 * Quality of a food's nutrients for an amount in `unit`: the food's own, or
 * the density's when that is lower and the amount is converted with it (Q60;
 * convention).
 */
export function amountQuality(food: FoodInput & { quality: DataQuality }, unit: AmountUnit): DataQuality {
  return unit === BASIS_UNIT[food.basis] ? food.quality : lowerQuality(food.quality, densityQualityOf(food));
}

// ---- Recipes -------------------------------------------------------------------

export interface RecipeIngredientInput {
  foodId: string;
  amount: number;
  unit: AmountUnit;
}

export interface RecipeFoodInput extends FoodInput {
  id: string;
  quality: DataQuality;
}

/**
 * Why a recipe has no nutrients yet:
 * - `noIngredients`: the list is empty;
 * - `missingFood`: an ingredient's food is not in the library;
 * - `unknownDensity`: an ingredient's amount cannot be turned into its food's unit;
 * - `unknownRawWeight`: neither a cooked yield nor a weighed raw total, and an
 *   ingredient in ml has no density (Q27: never taken as 1 g/ml);
 * - `rawTotalTooLow`: the weighed raw total is below the weight of the
 *   ingredients that have one (Q58);
 * - `noWeight`: the weight to divide by is not above 0.
 */
export type RecipeSkipReason =
  | 'noIngredients'
  | 'missingFood'
  | 'unknownDensity'
  | 'unknownRawWeight'
  | 'rawTotalTooLow'
  | 'noWeight';

/** Floating-point noise of a sum of weights, g: far below any scale. */
const WEIGHT_NOISE_G = 1e-6;

export type RecipeResult =
  | {
      /** Per 100 g of the cooked dish. */
      nutrients: { kcal: number } & Record<NullableNutrient, number | null>;
      /** The weakest ingredient, or density the values depend on, capped at `estimated` (Q13, Q60; convention). */
      quality: DataQuality;
      /** Raw weight of all ingredients; `null` when an ingredient in ml has no density and the total was not weighed. */
      rawTotalG: number | null;
      /** Foods that lack each nutrient whose value is therefore `null` (Q26). */
      unknownIn: Partial<Record<NullableNutrient, string[]>>;
    }
  | {
      nutrients: null;
      reason: RecipeSkipReason;
      /** The ingredients' foods behind the reason. */
      foodIds: string[];
    };

/** Adds `id` once: a food can be in a recipe twice. */
function addId(list: string[], id: string): void {
  if (!list.includes(id)) list.push(id);
}

/**
 * Nutrients of a recipe per 100 g of the cooked dish: the ingredients' sum
 * over the cooked yield, or over the raw total without one. Only a change of
 * weight is modelled (mostly water); nutrients or alcohol lost in cooking are
 * not. One ingredient with an unknown nutrient makes it unknown for the whole
 * recipe, however small the ingredient (Q26). `weighedRawTotalG` is a raw total
 * from the scale, used only when the ingredients do not give one (Q27); it
 * cannot be below the ingredients whose weight is known (Q58).
 */
export function recipeNutrients(
  ingredients: readonly RecipeIngredientInput[],
  foods: readonly RecipeFoodInput[],
  cookedYieldG?: number,
  weighedRawTotalG?: number,
): RecipeResult {
  if (ingredients.length === 0) return { nutrients: null, reason: 'noIngredients', foodIds: [] };

  const byId = new Map(foods.map((f) => [f.id, f]));
  const missing: string[] = [];
  const unconvertible: string[] = [];
  const unweighed: string[] = [];
  const unknownIn: Partial<Record<NullableNutrient, string[]>> = {};
  const sums = { kcal: 0, ...(Object.fromEntries(NULLABLE_NUTRIENTS.map((k) => [k, 0])) as Record<NullableNutrient, number>) };
  let summedG = 0;
  let quality: DataQuality = 'estimated';
  /** Of the densities that turn ml into weight: they count only when the raw total is divided by. */
  let weightQuality: DataQuality = 'estimated';

  for (const { foodId, amount, unit } of ingredients) {
    const food = byId.get(foodId);
    if (food === undefined) {
      addId(missing, foodId);
      continue;
    }
    quality = lowerQuality(quality, amountQuality(food, unit));

    const grams = convertAmount(food, amount, unit, 'g');
    if (grams === null) addId(unweighed, foodId);
    else summedG += grams;
    if (unit !== 'g') weightQuality = lowerQuality(weightQuality, densityQualityOf(food));

    const own = convertAmount(food, amount, unit, BASIS_UNIT[food.basis]);
    if (own === null) {
      addId(unconvertible, foodId);
      continue;
    }
    sums.kcal += (food.nutrients.kcal * own) / 100;
    for (const key of NULLABLE_NUTRIENTS) {
      const per100 = food.nutrients[key];
      if (per100 == null) addId((unknownIn[key] ??= []), foodId);
      else sums[key] += (per100 * own) / 100;
    }
  }

  if (missing.length > 0) return { nutrients: null, reason: 'missingFood', foodIds: missing };
  if (unconvertible.length > 0) return { nutrients: null, reason: 'unknownDensity', foodIds: unconvertible };
  if (unweighed.length > 0 && weighedRawTotalG !== undefined && weighedRawTotalG < summedG - WEIGHT_NOISE_G) {
    return { nutrients: null, reason: 'rawTotalTooLow', foodIds: [] };
  }
  const rawTotalG = unweighed.length === 0 ? summedG : (weighedRawTotalG ?? null);
  const weightG = cookedYieldG ?? rawTotalG;
  if (weightG === null) return { nutrients: null, reason: 'unknownRawWeight', foodIds: unweighed };
  if (!(weightG > 0)) return { nutrients: null, reason: 'noWeight', foodIds: [] };

  const per100 = (sum: number): number => (sum / weightG) * 100;
  return {
    nutrients: {
      kcal: per100(sums.kcal),
      ...(Object.fromEntries(
        NULLABLE_NUTRIENTS.map((k) => [k, unknownIn[k] === undefined ? per100(sums[k]) : null]),
      ) as Record<NullableNutrient, number | null>),
    },
    quality: cookedYieldG === undefined && unweighed.length === 0 ? lowerQuality(quality, weightQuality) : quality,
    rawTotalG,
    unknownIn,
  };
}

// ---- Day totals ------------------------------------------------------------------

/** The parts of a food entry the totals need. */
export interface EntryInput {
  time: string | null;
  nutrients: { kcal: number } & Record<CoreMacro, number | null> &
    Partial<Record<'caffeineMg' | 'alcoholG', number | null | undefined>>;
  /** Length of a mate session, min (D36); absent = not entered. */
  drunkOverMin?: number | undefined;
  quality: DataQuality;
}

export interface NutrientTotal {
  /** Sum of the entries that have the value; missing when none has. */
  total: Reading<number>;
  /** Entries without the value: above 0, the total is a lower bound. */
  unknownEntries: number;
}

const TOTAL_NUTRIENTS = ['kcal', 'proteinG', 'fatG', 'carbsG', 'fibreG', 'caffeineMg', 'alcoholG'] as const;
export type TotalNutrient = (typeof TOTAL_NUTRIENTS)[number];

export interface DayTotals {
  entryCount: number;
  totals: Record<TotalNutrient, NutrientTotal>;
}

/**
 * Totals of one day's entries, with how many entries lack each nutrient. Every
 * total has the quality of the day's weakest entry, capped at `estimated`
 * (M2 Q3; convention), and source `food-log`. A day without entries has
 * missing totals, not zeros.
 */
export function dayTotals(entries: readonly EntryInput[]): DayTotals {
  const quality = entries.reduce<DataQuality>((q, e) => lowerQuality(q, e.quality), 'estimated');
  const totalOf = (key: TotalNutrient): NutrientTotal => {
    const known = entries.map((e) => e.nutrients[key]).filter((v) => v != null);
    return {
      total: known.length === 0 ? MISSING : { value: known.reduce((s, v) => s + v, 0), quality, source: 'food-log' },
      unknownEntries: entries.length - known.length,
    };
  };
  return {
    entryCount: entries.length,
    totals: Object.fromEntries(TOTAL_NUTRIENTS.map((k) => [k, totalOf(k)])) as Record<TotalNutrient, NutrientTotal>,
  };
}

/** Minutes since midnight; an unknown time sorts after every known one. */
const minuteOfDay = (time: string | null): number =>
  time === null ? 24 * 60 : Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** EFSA's reference for the caffeine of a day, mg (register: *Caffeine (D17)*). Shown beside a value, never a limit. */
export const CAFFEINE_REFERENCE_MG = 400;

/** Caffeine of one entry of the food or the supplement log, for the caffeine model (M4). */
export interface CaffeineDose {
  /** `HH:mm`; `null` when the entry has no time. */
  time: string | null;
  /**
   * Minutes from `time` over which the dose is spread evenly; `null` = all of
   * it at `time`. The even spread is a convention for a gourd of mate, whose
   * first servings give the most (D36; nutrition.md, Conventions: yerba mate).
   */
  overMin: number | null;
  /** Quality of the entry (rule 3; `2026-12-21-owner-feedback.md` §4). */
  caffeineMg: PresentReading<number>;
}

/**
 * One dose per entry with caffeine, from both logs, by time, untimed doses last.
 * The supplements are no optional argument, so that no caller can forget them.
 * Entries whose caffeine is not known are not listed; the view names them.
 */
export function caffeineDoses(foods: readonly EntryInput[], supplements: readonly SupplementEntryInput[]): CaffeineDose[] {
  const fromFood = foods.flatMap(({ time, drunkOverMin, nutrients: { caffeineMg }, quality }): CaffeineDose[] =>
    caffeineMg != null && caffeineMg > 0
      ? [{ time, overMin: drunkOverMin ?? null, caffeineMg: { value: caffeineMg, quality, source: 'food-log' } }]
      : [],
  );
  return [...fromFood, ...supplementCaffeineDoses(supplements)].sort((a, b) => minuteOfDay(a.time) - minuteOfDay(b.time));
}

// ---- Label energy ----------------------------------------------------------------

/** kJ in one kcal: the unit definition (thermochemical calorie). */
export const KJ_PER_KCAL = 4.184;

/** For labels that show only kJ. */
export const kcalFromKj = (kj: number): number => kj / KJ_PER_KCAL;

/** The reverse, to show a stored kcal value in kJ. */
export const kjFromKcal = (kcal: number): number => kcal * KJ_PER_KCAL;

/** Density of ethanol at 20 °C, g/ml (a physical constant; Q51). */
export const ETHANOL_G_PER_ML = 0.789;

/** Alcohol in g per 100 ml of a drink from its label's % vol (ml of ethanol per 100 ml). */
export const alcoholGFromPercentVol = (percentVol: number): number => percentVol * ETHANOL_G_PER_ML;

/** Alcohol in g of `ml` of a drink with `percentVol` % vol, for a quick add (`g-4`). */
export const alcoholGFromVolume = (ml: number, percentVol: number): number => (ml * alcoholGFromPercentVol(percentVol)) / 100;

/** The reverse: % vol of a drink from its alcohol in g per 100 ml. */
export const percentVolFromAlcoholG = (alcoholG: number): number => alcoholG / ETHANOL_G_PER_ML;

/** kcal per g, Reg. (EU) 1169/2011 Annex XIV (reg-1169-2011-annex-xiv). */
export const ATWATER_KCAL_PER_G = { proteinG: 4, carbsG: 4, fatG: 9, fibreG: 2, alcoholG: 7 } as const;

type AtwaterInput = Record<CoreMacro, number | null> & { alcoholG?: number | null | undefined };

/**
 * Energy of the known macros and alcohol (Q23). Used only to check a label for
 * typos, never to replace its kcal; a value that is not known adds nothing.
 */
export function atwaterKcal(n: AtwaterInput): number {
  const keys = Object.keys(ATWATER_KCAL_PER_G) as (keyof typeof ATWATER_KCAL_PER_G)[];
  return keys.reduce((sum, key) => sum + ATWATER_KCAL_PER_G[key] * (n[key] ?? 0), 0);
}

/** Both limits must be passed to warn (Q25; conventions). */
export interface LabelKcalConfig {
  /** Difference as a fraction of the label kcal. */
  maxDiffFraction: number;
  /** Difference in kcal per 100 g or 100 ml. */
  maxDiffKcalPer100: number;
}

export const DEFAULT_LABEL_KCAL_CONFIG: LabelKcalConfig = { maxDiffFraction: 0.15, maxDiffKcalPer100: 10 };

export interface LabelKcalCheck {
  atwaterKcal: number;
  /** Protein, fat or carbs is not known, so the true sum is at least `atwaterKcal` (Q24). */
  isLowerBound: boolean;
  /** A possible typo in the label values; never an error. */
  warn: boolean;
}

/**
 * Compares the label kcal with `atwaterKcal`, per 100 g or 100 ml. With
 * protein, fat or carbs not known, only a sum above the label can warn (Q24).
 */
export function checkLabelKcal(
  n: AtwaterInput & { kcal: number },
  config: LabelKcalConfig = DEFAULT_LABEL_KCAL_CONFIG,
): LabelKcalCheck {
  const fromMacros = atwaterKcal(n);
  const isLowerBound = n.proteinG === null || n.fatG === null || n.carbsG === null;
  const diff = isLowerBound ? fromMacros - n.kcal : Math.abs(fromMacros - n.kcal);
  return {
    atwaterKcal: fromMacros,
    isLowerBound,
    warn: diff > config.maxDiffFraction * n.kcal && diff > config.maxDiffKcalPer100,
  };
}

export interface AlcoholFromEnergy {
  /** kcal per 100 that the known macros do not explain. */
  gapKcal: number;
  /** The gap as alcohol, g per 100, rounded to one decimal: a kcal of the energy is about 0.14 g. */
  alcoholG: number;
}

/**
 * Alcohol of a food whose table states none, if all the energy that its macros
 * do not explain is alcohol (`g-4`). An assumption, so `estimated` at most and
 * only for a drink, which this cannot tell. `null` without a gap above the
 * limits of `checkLabelKcal`, or with protein, fat or carbohydrate not known,
 * which could explain it. An alcohol value the food already has is ignored.
 */
export function alcoholFromEnergy(
  n: AtwaterInput & { kcal: number },
  config: LabelKcalConfig = DEFAULT_LABEL_KCAL_CONFIG,
): AlcoholFromEnergy | null {
  const check = checkLabelKcal({ ...n, alcoholG: null }, config);
  const gapKcal = n.kcal - check.atwaterKcal;
  if (!check.warn || gapKcal <= 0) return null;
  return { gapKcal, alcoholG: Number((gapKcal / ATWATER_KCAL_PER_G.alcoholG).toFixed(1)) };
}

// ---- Barcode ---------------------------------------------------------------------

/**
 * Whether `code` is an EAN-8, UPC-A (12 digits) or EAN-13 with a valid GS1
 * check digit: weights 3 and 1 alternate from the rightmost data digit.
 * Checked before any lookup.
 */
export function isValidEan(code: string): boolean {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return false;
  const digits = code.split('').map(Number);
  const check = digits.pop();
  let sum = 0;
  digits.reverse().forEach((d, i) => {
    sum += d * (i % 2 === 0 ? 3 : 1);
  });
  return (10 - (sum % 10)) % 10 === check;
}

/**
 * Every way to write the same product number: a UPC-A code is an EAN-13 with a
 * leading 0, and scanners return either.
 */
export function equalEans(code: string): string[] {
  if (/^\d{12}$/.test(code)) return [code, `0${code}`];
  if (/^0\d{12}$/.test(code)) return [code, code.slice(1)];
  return [code];
}

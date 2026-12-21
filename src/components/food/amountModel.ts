// The amount picker's form and the food entry it makes (M3d plan §1
// `#/food/amount`; Q6, Q33, Q35 and Q37–Q39 in §11). Nutrients are scaled by
// the nutrition engine; the quality caps are the conventions in the food schema.
import { amountQuality, nutrientsForAmount, scaleNutrients, type AmountNutrients } from '../../engines/nutrition/foodMath.ts';
import {
  FOOD_ENTRY_SCHEMA_VERSION,
  FOOD_SOURCE_QUALITY,
  FoodEntrySchema,
  MAX_AMOUNT,
  PORTION_QUALITY_CAP,
  type Food,
  type FoodEntry,
  type FoodSettings,
  type Portion,
  type Serving,
} from '../../storage/schema/food.ts';
import { toIssues } from '../../storage/validation.ts';
import { BASIS_UNIT, type AmountUnit } from '../../types/food.ts';
import { lowerQuality, type DataQuality } from '../../types/quality.ts';
import { parseDecimal } from '../log/parseNumber.ts';
import type { EntryResult } from './useEntryForm.ts';

/** An entry of a food, so not a quick add. */
export type FoodAmountEntry = FoodEntry & {
  source: Exclude<FoodEntry['source'], 'quick-add'>;
  foodId: string;
  amount: number;
  unit: AmountUnit;
  portion: Portion;
};

export function isFoodAmountEntry(e: FoodEntry): e is FoodAmountEntry {
  return e.source !== 'quick-add' && e.foodId !== null && e.amount !== null && e.unit !== null && e.portion !== null;
}

// ---- What is being logged --------------------------------------------------------

/** What the picker needs to know about the food, new or already logged. */
export interface AmountItem {
  /** The entry's fields that the picker does not change. */
  base: Pick<FoodAmountEntry, 'id' | 'date' | 'timeZone' | 'foodId' | 'name' | 'unit' | 'source' | 'foodRevision'>;
  foodQuality: DataQuality;
  /** Servings in the entry's unit. */
  servings: Serving[];
  nutrientsFor: (amount: number) => AmountNutrients | null;
}

/** A new entry of a food, in the food's own unit. */
export function newAmountItem(food: Food, day: Pick<FoodEntry, 'id' | 'date' | 'timeZone'>): AmountItem {
  const unit = BASIS_UNIT[food.basis];
  return {
    base: { ...day, foodId: food.id, name: food.name, unit, source: food.source, foodRevision: food.revision },
    foodQuality: food.quality,
    servings: food.servings,
    nutrientsFor: (amount) => nutrientsForAmount(food, amount, unit),
  };
}

/**
 * The quality the food had when it was logged. The entry keeps only the lower
 * of food and portion, so once the food has changed or gone this is the weakest
 * quality that fits what the entry says.
 */
function loggedFoodQuality(entry: FoodAmountEntry, food: Food | null): DataQuality {
  if (food !== null && food.revision === entry.foodRevision) return amountQuality(food, entry.unit);
  return (
    FOOD_SOURCE_QUALITY[entry.source]
      .filter((q) => lowerQuality(q, PORTION_QUALITY_CAP[entry.portion]) === entry.quality)
      .reduce<DataQuality | null>((weakest, q) => (weakest === null ? q : lowerQuality(weakest, q)), null) ?? entry.quality
  );
}

/**
 * A logged entry. A new amount scales the entry's own snapshot, so a food that
 * was changed or removed since never changes past intake silently (Q6, Q16).
 */
export function loggedAmountItem(entry: FoodAmountEntry, food: Food | null): AmountItem {
  const { id, date, timeZone, foodId, name, unit, source, foodRevision } = entry;
  return {
    base: { id, date, timeZone, foodId, name, unit, source, foodRevision },
    foodQuality: loggedFoodQuality(entry, food),
    servings: (food?.servings ?? []).filter((s) => s.unit === unit),
    nutrientsFor: (amount) => scaleNutrients(entry.nutrients, amount, entry.amount),
  };
}

// ---- Form ------------------------------------------------------------------------

export interface AmountForm {
  /** As typed. */
  amount: string;
  /** The amount came from a serving chip, not typed (Q33). */
  byServing: boolean;
  /** The chip picked; null when typed, or when the serving is no longer on the food. */
  servingLabel: string | null;
  /** The "Estimated" toggle (Q33). */
  estimated: boolean;
  /** `HH:mm`, or '' for no time. */
  time: string;
  /** A meal Kuba picked; null follows the time. */
  meal: string | null;
}

/** How many of a serving an amount is: a whole number from 1, or null. */
export function servingCount(amount: number, serving: Serving): number | null {
  const count = Math.round(amount / serving.amount);
  return count >= 1 && Math.abs(amount - count * serving.amount) < 1e-6 ? count : null;
}

/** The amount fields as an earlier entry had them. */
function amountFieldsOf(entry: FoodAmountEntry, servings: readonly Serving[]): Omit<AmountForm, 'time' | 'meal'> {
  const byServing = entry.portion === 'serving';
  // The entry does not name its serving: take the one that fits with the smallest count.
  const fitting = servings
    .flatMap((s) => {
      const count = servingCount(entry.amount, s);
      return count === null ? [] : [{ label: s.label, count }];
    })
    .sort((a, b) => a.count - b.count);
  return {
    amount: String(entry.amount),
    byServing,
    servingLabel: byServing ? (fitting[0]?.label ?? null) : null,
    estimated: entry.portion === 'guess',
  };
}

/** The last logged entry of a food in this unit, or null. */
export function lastEntryOf(entries: readonly FoodEntry[], foodId: string, unit: AmountUnit): FoodAmountEntry | null {
  const loggedAt = (e: FoodEntry): string => `${e.date} ${e.time ?? ''}`;
  return entries
    .filter(isFoodAmountEntry)
    .filter((e) => e.foodId === foodId && e.unit === unit)
    .reduce<FoodAmountEntry | null>((last, e) => (last === null || loggedAt(e) > loggedAt(last) ? e : last), null);
}

/**
 * The form of a new entry: the last amount, counted the way it was last time
 * (Q38), or empty. `time` is the current clock time, or null on a past day
 * (Q39); `meal` the pick of the add screen, or null to follow the time (Q40).
 */
export function newAmountForm(item: AmountItem, last: FoodAmountEntry | null, time: string | null, meal: string | null = null): AmountForm {
  const amount =
    last === null
      ? { amount: '', byServing: false, servingLabel: null, estimated: false }
      : amountFieldsOf(last, item.servings);
  return { ...amount, time: time ?? '', meal };
}

/** The form of a logged entry, filled in (Q35). */
export function loggedAmountForm(item: AmountItem, entry: FoodAmountEntry): AmountForm {
  return { ...amountFieldsOf(entry, item.servings), time: entry.time ?? '', meal: entry.meal };
}

/** The form after picking `count` of a serving (Q37). */
export function withServing(form: AmountForm, serving: Serving, count: number): AmountForm {
  // Three decimals hide floating-point noise such as 3 × 0.1.
  const amount = String(Number((serving.amount * count).toFixed(3)));
  return { ...form, amount, byServing: true, servingLabel: serving.label };
}

/** The form after typing an amount: no longer a serving (Q33). */
export function withTypedAmount(form: AmountForm, amount: string): AmountForm {
  return { ...form, amount, byServing: false, servingLabel: null };
}

/** The meal whose window holds the time (start included, end not), else the default meal (Q1). */
export function mealForTime(settings: FoodSettings, time: string): string {
  const hit = time === '' ? undefined : settings.meals.find((m) => m.window && m.window.start <= time && time < m.window.end);
  return hit?.id ?? settings.defaultMealId;
}

/** Parses "80,4" or "80.4"; null unless it is an amount an entry can have. */
export function parseAmount(text: string): number | null {
  const amount = parseDecimal(text);
  return typeof amount === 'number' && amount > 0 && amount <= MAX_AMOUNT ? amount : null;
}

const portionOf = (form: AmountForm): Portion => (form.estimated ? 'guess' : form.byServing ? 'serving' : 'weighed');

// ---- Result ----------------------------------------------------------------------

export interface AmountPreview {
  nutrients: AmountNutrients;
  /** The lower of the food's and the portion's quality (plan §5). */
  quality: DataQuality;
}

/** What the entry will hold, for the live numbers; null without a valid amount. */
export function amountPreview(item: AmountItem, form: AmountForm): AmountPreview | null {
  const amount = parseAmount(form.amount);
  const nutrients = amount === null ? null : item.nutrientsFor(amount);
  return nutrients && { nutrients, quality: lowerQuality(item.foodQuality, PORTION_QUALITY_CAP[portionOf(form)]) };
}

export function buildAmountEntry(item: AmountItem, form: AmountForm, settings: FoodSettings): EntryResult {
  const preview = amountPreview(item, form);
  if (preview === null) {
    return { ok: false, errors: [`Enter an amount above 0 and up to ${MAX_AMOUNT} ${item.base.unit}.`] };
  }
  const result = FoodEntrySchema.safeParse({
    ...item.base,
    time: form.time === '' ? null : form.time,
    meal: form.meal ?? mealForTime(settings, form.time),
    amount: parseAmount(form.amount),
    portion: portionOf(form),
    ...preview,
    schemaVersion: FOOD_ENTRY_SCHEMA_VERSION,
  });
  if (result.success) return { ok: true, entry: result.data };
  return { ok: false, errors: toIssues(result.error).map((i) => `${i.path}: ${i.message}`) };
}

// The amount picker's form and the food entry it makes (M3d plan §1
// `#/food/amount`; Q6, Q33, Q35 and Q37–Q39 in §11; design step 2, §6). Nutrients
// are scaled by the nutrition engine; the quality caps are the conventions in the food schema.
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
import { parseDecimal } from '../parseNumber.ts';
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
  /** Yerba mate: the amount is the dry leaf in the gourd, and the caffeine that of the whole filling (D36). */
  isLeaf: boolean;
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
    isLeaf: food.caffeineMgPerG != null,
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
    isLeaf: food?.caffeineMgPerG != null || entry.drunkOverMin !== undefined,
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
  /** It was typed since the form was opened, not filled in. */
  isTyped: boolean;
  /** The chip picked; null when typed, or when the serving is no longer on the food. */
  servingLabel: string | null;
  /** The "Estimated" toggle (Q33). */
  estimated: boolean;
  /** Length of a mate session as typed; '' = not entered. */
  drunkOverMin: string;
  /** `HH:mm`, or '' for no time. */
  time: string;
  /** A meal Kuba picked; null follows the time. */
  meal: string | null;
}

/** Three decimals hide floating-point noise such as 3 × 0.1. */
const tidy = (amount: number): number => Number(amount.toFixed(3));

/** The parts of a serving that have a button (d-27). */
export const SERVING_PARTS = [
  { count: 0.25, text: '¼' },
  { count: 0.5, text: '½' },
  { count: 0.75, text: '¾' },
  { count: 1, text: '1' },
] as const;

/** The smallest count of a serving. */
export const MIN_COUNT = 0.25;

/** "½", "2", "1½". */
export function countText(count: number): string {
  const whole = Math.floor(count);
  const part = SERVING_PARTS.find((p) => p.count === count - whole)?.text ?? '';
  return `${whole === 0 ? '' : String(whole)}${part}`;
}

/** The count in steps of 1 / `perServing`, or null when the amount is none of them. */
function countIn(perServing: 1 | 4, amount: number, serving: Serving): number | null {
  const count = Math.round((amount / serving.amount) * perServing) / perServing;
  return count > 0 && Math.abs(amount - tidy(count * serving.amount)) < 1e-6 ? count : null;
}

/** How many of a serving an amount is, in whole ones or in quarters from ¼; else null (Q37, d-27). */
export const servingCount = (amount: number, serving: Serving): number | null => countIn(1, amount, serving) ?? countIn(4, amount, serving);

/**
 * The serving an amount was counted in, which the entry does not name: the one
 * with the smallest count. Whole counts of any serving come before quarters,
 * so an own serving "1/2 balení" still shows as one.
 */
function fittingServing(amount: number, servings: readonly Serving[]): Serving | null {
  const best = (perServing: 1 | 4) =>
    servings
      .flatMap((serving) => {
        const count = countIn(perServing, amount, serving);
        return count === null ? [] : [{ serving, count }];
      })
      .sort((a, b) => a.count - b.count)[0]?.serving;
  return best(1) ?? best(4) ?? null;
}

/** The amount fields as an earlier entry had them. */
function amountFieldsOf(entry: FoodAmountEntry, servings: readonly Serving[]): Omit<AmountForm, 'drunkOverMin' | 'time' | 'meal'> {
  const byServing = entry.portion === 'serving';
  return {
    amount: String(entry.amount),
    byServing,
    isTyped: false,
    servingLabel: byServing ? (fittingServing(entry.amount, servings)?.label ?? null) : null,
    estimated: entry.portion === 'guess',
  };
}

/** The last logged entry of a food in this unit: in this meal, else in any (design step 2, §3), or null. */
export function lastEntryOf(entries: readonly FoodEntry[], foodId: string, unit: AmountUnit, meal: string): FoodAmountEntry | null {
  const loggedAt = (e: FoodEntry): string => `${e.date} ${e.time ?? ''}`;
  const latest = (all: readonly FoodAmountEntry[]) =>
    all.reduce<FoodAmountEntry | null>((last, e) => (last === null || loggedAt(e) > loggedAt(last) ? e : last), null);
  const ofFood = entries.filter(isFoodAmountEntry).filter((e) => e.foodId === foodId && e.unit === unit);
  return latest(ofFood.filter((e) => e.meal === meal)) ?? latest(ofFood);
}

/** The serving used last, in this meal, else in any; null when there is none that the food still has. */
export function lastServingLabel(item: AmountItem, entries: readonly FoodEntry[], meal: string): string | null {
  const { foodId, unit } = item.base;
  const last = lastEntryOf(entries.filter((e) => e.portion === 'serving'), foodId, unit, meal);
  return last === null ? null : (fittingServing(last.amount, item.servings)?.label ?? null);
}

/**
 * The form of a new entry: the last amount, counted the way it was last time
 * (Q38), or empty. `time` is the current clock time, or null on a past day
 * (Q39); `meal` the pick of the add screen, or null to follow the time (Q40).
 * The length of a mate session is never filled in: it is not known yet (rule 3).
 */
export function newAmountForm(item: AmountItem, last: FoodAmountEntry | null, time: string | null, meal: string | null = null): AmountForm {
  const amount =
    last === null
      ? { amount: '', byServing: false, isTyped: false, servingLabel: null, estimated: false }
      : amountFieldsOf(last, item.servings);
  return { ...amount, drunkOverMin: '', time: time ?? '', meal };
}

/** The form of a logged entry, filled in (Q35). */
export function loggedAmountForm(item: AmountItem, entry: FoodAmountEntry): AmountForm {
  return {
    ...amountFieldsOf(entry, item.servings),
    drunkOverMin: entry.drunkOverMin === undefined ? '' : String(entry.drunkOverMin),
    time: entry.time ?? '',
    meal: entry.meal,
  };
}

/** The form after picking `count` of a serving (Q37, d-27). */
export function withServing(form: AmountForm, serving: Serving, count: number): AmountForm {
  return { ...form, amount: String(tidy(serving.amount * count)), byServing: true, isTyped: false, servingLabel: serving.label };
}

/** The form after typing an amount: no longer a serving (Q33). */
export function withTypedAmount(form: AmountForm, amount: string): AmountForm {
  return { ...form, amount, byServing: false, isTyped: true, servingLabel: null };
}

/** What the amount field says. */
export type TypedAmount =
  | { kind: 'number'; amount: number }
  /** "450-120", a jar weighed before and after (d-18); the amount can be 0 or less. */
  | { kind: 'difference'; amount: number }
  /** "450-": the second number is still to come. */
  | { kind: 'unfinished' }
  | { kind: 'unreadable' };

/** Every dash of Unicode, and the minus sign, which is none. */
const DASH = /[\p{Pd}\u2212]/u;

export function readAmount(text: string): TypedAmount {
  const [before = '', after, ...more] = text.split(DASH);
  const first = parseDecimal(before);
  if (typeof first !== 'number' || more.length > 0) return { kind: 'unreadable' };
  if (after === undefined) return { kind: 'number', amount: first };
  const second = parseDecimal(after);
  if (second === null) return { kind: 'unfinished' };
  return second === 'invalid' ? { kind: 'unreadable' } : { kind: 'difference', amount: tidy(first - second) };
}

/** Whether the button − can start "450−120": beside a number typed here, not beside a serving. */
export function canSubtract({ amount, isTyped }: AmountForm): boolean {
  const typed = readAmount(amount);
  return isTyped && typed.kind === 'number' && typed.amount > 0;
}

/** The form after the button −: the next number typed is the weight after. */
export const withMinus = (form: AmountForm): AmountForm => withTypedAmount(form, `${form.amount.trim()}−`);

/** The amount of the form; null unless it is one that an entry can have. */
export function amountOf(form: AmountForm): number | null {
  const typed = readAmount(form.amount);
  return 'amount' in typed && typed.amount > 0 && typed.amount <= MAX_AMOUNT ? typed.amount : null;
}

/** Why the form has no amount, for "450-" and "120-450" in words of their own. */
export function amountError(form: AmountForm, unit: AmountUnit): string {
  const typed = readAmount(form.amount);
  if (typed.kind === 'unfinished') return 'Type the second weight too, for example 450−120.';
  if (typed.kind === 'difference' && typed.amount <= 0) return 'The second weight must be less than the first.';
  return `Enter an amount above 0 and up to ${String(MAX_AMOUNT)} ${unit}.`;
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
  const amount = amountOf(form);
  const nutrients = amount === null ? null : item.nutrientsFor(amount);
  return nutrients && { nutrients, quality: lowerQuality(item.foodQuality, PORTION_QUALITY_CAP[portionOf(form)]) };
}

/** Values of an entry that the form cannot keep within bounds as they are typed. */
const FIELD_LABELS: Readonly<Record<string, string>> = { 'nutrients.caffeineMg': 'Caffeine', drunkOverMin: 'Drunk over' };

export function buildAmountEntry(item: AmountItem, form: AmountForm, settings: FoodSettings): EntryResult {
  const preview = amountPreview(item, form);
  if (preview === null) return { ok: false, errors: [amountError(form, item.base.unit)] };
  const drunkOverMin = item.isLeaf ? parseDecimal(form.drunkOverMin) : null;
  if (drunkOverMin === 'invalid') return { ok: false, errors: ['Drunk over: enter the minutes, or leave it empty.'] };
  const result = FoodEntrySchema.safeParse({
    ...item.base,
    time: form.time === '' ? null : form.time,
    meal: form.meal ?? mealForTime(settings, form.time),
    amount: amountOf(form),
    portion: portionOf(form),
    ...(drunkOverMin !== null && { drunkOverMin }),
    ...preview,
    schemaVersion: FOOD_ENTRY_SCHEMA_VERSION,
  });
  if (result.success) return { ok: true, entry: result.data };
  return { ok: false, errors: toIssues(result.error).map((i) => `${FIELD_LABELS[i.path] ?? i.path}: ${i.message}`) };
}

// ---- A new entry, opened or with one tap -------------------------------------------

/** When and where a new entry is logged. */
export interface NewEntryAt extends Pick<FoodEntry, 'id' | 'date' | 'timeZone'> {
  /** The current clock time; null on a past day (Q39). */
  time: string | null;
  /** The meal picked; null follows the time (Q40). */
  meal: string | null;
}

/** What the amount screen opens with for a new entry of a food; `last` is the entry it was filled in from. */
export function newEntryOf(food: Food, entries: readonly FoodEntry[], settings: FoodSettings, { time, meal, ...day }: NewEntryAt) {
  const item = newAmountItem(food, day);
  const last = lastEntryOf(entries, food.id, item.base.unit, meal ?? mealForTime(settings, time ?? ''));
  return { item, last, form: newAmountForm(item, last, time, meal) };
}

/**
 * What `+` logs: the entry that the amount screen makes when it is opened and
 * saved at once (design step 2, §3). Null when the food was never logged in
 * its present unit, or when the entry could not be saved.
 */
export function repeatedEntry(food: Food, entries: readonly FoodEntry[], settings: FoodSettings, at: NewEntryAt): FoodEntry | null {
  const { item, last, form } = newEntryOf(food, entries, settings, at);
  if (last === null) return null;
  const result = buildAmountEntry(item, form, settings);
  return result.ok ? result.entry : null;
}

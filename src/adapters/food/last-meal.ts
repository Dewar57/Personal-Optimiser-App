// The last such meal, which Add food offers as one row (design step 2, §3; d-17).
import { dayTotals } from '../../engines/nutrition/foodMath.ts';
import { copyEntry } from '../../storage/foodEntryUpdate.ts';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import type { Reading } from '../../types/quality.ts';

export interface LastMeal {
  date: string;
  /** As they were logged; the copy takes them over with the present values of their foods. */
  entries: FoodEntry[];
  /** What the copy logs, so with the present values (M3d Q55). */
  kcal: Reading<number>;
}

export interface LastMealInput {
  foods: readonly Food[];
  entries: readonly FoodEntry[];
  /** Meal id. */
  meal: string;
  /** The day being logged; only days before it count. */
  date: string;
}

/** The latest day before `date` with food in this meal, or null. */
export function lastMealBefore({ foods, entries, meal, date }: LastMealInput): LastMeal | null {
  const before = entries.filter((e) => e.meal === meal && e.date < date);
  const latest = before.reduce<string | null>((last, e) => (last === null || e.date > last ? e.date : last), null);
  if (latest === null) return null;
  const ofDay = before.filter((e) => e.date === latest);
  const byId = new Map(foods.map((f) => [f.id, f]));
  const copies = ofDay.map((e) => copyEntry(e, e.foodId === null ? undefined : byId.get(e.foodId), e));
  return { date: latest, entries: ofDay, kcal: dayTotals(copies).totals.kcal.total };
}

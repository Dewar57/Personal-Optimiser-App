// Which intake a day counts with, `food-intake-v2` (M3d plan §4 rules 1–6,
// answers Q3 and Q11 in §11; rule 6: M3g plan §11, commit 9). The rules are
// conventions (docs/evidence/nutrition.md, Conventions: food log). The result
// is an input, so it is a `Reading`, never an `Estimate`: logged food adds no
// evidence or confidence.
import { MISSING, type Reading } from '../../types/quality.ts';
import { dayTotals, type EntryInput } from './foodMath.ts';

export const FOOD_INTAKE_VERSION = 'food-intake-v2';

export interface FoodIntakeInput {
  /** The day, YYYY-MM-DD. */
  date: string;
  /** The current local date where the user is, YYYY-MM-DD. */
  today: string;
  /** Intake typed (or imported) in the day log. */
  manualKcal: Reading<number>;
  /** The day's food entries. */
  entries: readonly EntryInput[];
  /** How the day is marked; `null` = not marked, which counts as complete once the day is over (Q3), unless it has only 0 kcal (rule 6). */
  status: 'complete' | 'incomplete' | null;
}

/** Every entry has 0 kcal, as on a day with only black coffee; true without entries too. */
export const hasNoEnergy = (entries: readonly EntryInput[]): boolean => entries.every((e) => e.nutrients.kcal === 0);

/**
 * Intake of one day for the energy engine:
 * - marked incomplete: missing, even with a manual value (rule 2);
 * - no food entries: the manual value, on the current day too (rule 3);
 * - only entries of 0 kcal and not marked complete: as without entries (rule 6);
 * - the day is not over and not marked complete: missing, even with a manual
 *   value, never a partial total (rule 5);
 * - otherwise the food total, which wins over a manual value (rules 1 and 4).
 */
export function foodIntake({ date, today, manualKcal, entries, status }: FoodIntakeInput): Reading<number> {
  if (status === 'incomplete') return MISSING;
  if (entries.length === 0 || (hasNoEnergy(entries) && status !== 'complete')) return manualKcal;
  if (date >= today && status !== 'complete') return MISSING;
  return dayTotals(entries).totals.kcal.total;
}

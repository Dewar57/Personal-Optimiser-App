// What was eaten on one day, for the Food day and for each day of the week
// strip, so that the bar and the large number cannot differ (design step 2,
// §5). The rules are those of food-intake-v3 and macro-energy-v1.
import { foodIntake, isLowDay } from '../../engines/nutrition/foodIntake.ts';
import { dayTotals, type DayTotals } from '../../engines/nutrition/foodMath.ts';
import { macroEnergy, type MacroEnergy } from '../../engines/nutrition/macroEnergy.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import type { FoodDay, FoodEntry } from '../../storage/schema/food.ts';
import { isPresent, MISSING, type Reading } from '../../types/quality.ts';

/**
 * What the day's food does for the TDEE, by food-intake-v3:
 * - `counts`: the food total is the day's intake;
 * - `fromTomorrow`: today, not marked complete, so not yet (rule 5);
 * - `incomplete`: marked incomplete, so the intake is missing (rule 2);
 * - `dayLog`: no food or only a low day logged, the day log's own kcal count (rules 3 and 6);
 * - `lowDay`: less than `LOW_DAY_KCAL` logged, not marked complete, so no intake (rule 6);
 * - `nothing`: no intake at all.
 */
export type FoodDayCount = 'counts' | 'fromTomorrow' | 'incomplete' | 'dayLog' | 'lowDay' | 'nothing';

/** The kcal of a day as Today, Food and the week strip show them. */
export interface EatenKcal {
  /** The logged food, or the day log where its kcal count (Q13); missing when nothing is logged. */
  total: Reading<number>;
  isFromDayLog: boolean;
  /** The day does not count for the TDEE, because something is likely missing (Q15): marked incomplete, or a past low day. */
  isAtLeast: boolean;
}

export interface DayIntake {
  isToday: boolean;
  totals: DayTotals;
  count: FoodDayCount;
  /** How the day is marked; null: not marked, so the rules decide. */
  mark: FoodDay['status'] | null;
  /** The intake food-intake-v3 gives the energy engine for this day. */
  intakeKcal: Reading<number>;
  eaten: EatenKcal;
  /** Where the eaten kcal come from; null when nothing is logged. */
  split: MacroEnergy | null;
}

export interface DayIntakeInput {
  date: string;
  /** The current local date where the user is. */
  today: string;
  log: Pick<DayLog, 'intakeKcal'> | undefined;
  /** The entries of the day. */
  entries: readonly FoodEntry[];
  status: FoodDay['status'] | null;
}

export function dayIntake({ date, today, log, entries, status }: DayIntakeInput): DayIntake {
  const isToday = date === today;
  const intakeKcal = foodIntake({ date, today, manualKcal: log?.intakeKcal ?? MISSING, entries, status });

  let count: FoodDayCount;
  if (status === 'incomplete') count = 'incomplete';
  else if (isPresent(intakeKcal)) count = intakeKcal.source === 'food-log' ? 'counts' : 'dayLog';
  else if (entries.length === 0) count = 'nothing';
  else count = isLowDay(entries) ? 'lowDay' : 'fromTomorrow';

  const totals = dayTotals(entries);
  const isFromDayLog = count === 'dayLog';
  const total = isFromDayLog ? intakeKcal : totals.totals.kcal.total;
  return {
    isToday,
    totals,
    count,
    mark: status,
    intakeKcal,
    eaten: { total, isFromDayLog, isAtLeast: isPresent(total) && (count === 'incomplete' || (count === 'lowDay' && !isToday)) },
    split: isPresent(total) ? macroEnergy(entries, total) : null,
  };
}

// Builds everything the food day view shows, so components only render (M3d
// plan §1 `#/food` and §4). Totals come from the nutrition engine, the intake
// rules from food-intake-v3 and the targets from the energy view: nothing new
// is computed here.
import { foodIntake, isLowDay } from '../../engines/nutrition/foodIntake.ts';
import { dayTotals, type DayTotals } from '../../engines/nutrition/foodMath.ts';
import type { TdeeShortage } from '../../engines/energy/tdee-regression-v2/estimateEnergy.ts';
import type { NutritionTargets } from '../../engines/nutrition/targets-v7.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import type { EnergyGoal } from '../../storage/schema/energyGoal.ts';
import type { FoodEntry, FoodSettings } from '../../storage/schema/food.ts';
import type { EnergySettings } from '../../storage/schema/settings.ts';
import { isPresent, MISSING, type Estimate, type Reading } from '../../types/quality.ts';
import { buildEnergyView, type FoodLog } from '../energy-view.ts';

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

export interface FoodMealGroup {
  id: string;
  name: string;
  /** By time, entries without a time last. */
  entries: FoodEntry[];
}

export interface FoodDayTargets {
  kcal: Estimate<number>;
  nutrition: NutritionTargets | null;
  /** Type of the day by `training-day-v1`; missing = not known, so the rest-day fat value is used. */
  trainingDay: Reading<boolean>;
}

export interface FoodDayView {
  date: string;
  isToday: boolean;
  totals: DayTotals;
  /** Meals with entries, in the order of the food settings. */
  meals: FoodMealGroup[];
  count: FoodDayCount;
  /** The intake food-intake-v3 gives the energy engine for this day. */
  intakeKcal: Reading<number>;
  /** Null without a TDEE estimate. */
  targets: FoodDayTargets | null;
  /** What the TDEE of the day lacks; empty when there are targets. */
  missing: readonly TdeeShortage[];
}

/** Order within a meal: time, then name, then id, so it is stable. */
const sortKey = (e: FoodEntry): string => `${e.time ?? '99:99'} ${e.name} ${e.id}`;

/** Entries of one day by meal, for the day view and the copy screen. */
export function groupByMeal(entries: readonly FoodEntry[], settings: FoodSettings): FoodMealGroup[] {
  const sorted = [...entries].sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : 1));
  const known = settings.meals.map(({ id, name }) => ({ id, name }));
  // A meal removed from the settings still shows, by its id, after the others.
  const removed = [...new Set(sorted.map((e) => e.meal))]
    .filter((id) => !known.some((m) => m.id === id))
    .sort()
    .map((id) => ({ id, name: id }));
  return [...known, ...removed]
    .map((meal) => ({ ...meal, entries: sorted.filter((e) => e.meal === meal.id) }))
    .filter((meal) => meal.entries.length > 0);
}

export interface FoodDayInput {
  /** The day shown, on or before `today`. */
  date: string;
  /** The current local date where the user is. */
  today: string;
  logs: readonly DayLog[];
  food: FoodLog;
  /** The days with a logged workout. */
  workoutDates: readonly string[];
  foodSettings: FoodSettings;
  energySettings: EnergySettings;
  /** The goal changes; the targets use the goal of `date`. */
  goals: readonly EnergyGoal[];
}

export function buildFoodDayView({
  date,
  today,
  logs,
  food,
  workoutDates,
  foodSettings,
  energySettings,
  goals,
}: FoodDayInput): FoodDayView {
  const entries = food.entries.filter((e) => e.date === date);
  const status = food.days.find((d) => d.date === date)?.status ?? null;
  const log = logs.find((l) => l.date === date);
  const intakeKcal = foodIntake({ date, today, manualKcal: log?.intakeKcal ?? MISSING, entries, status });

  let count: FoodDayCount;
  if (status === 'incomplete') count = 'incomplete';
  else if (isPresent(intakeKcal)) count = intakeKcal.source === 'food-log' ? 'counts' : 'dayLog';
  else if (entries.length === 0) count = 'nothing';
  else count = isLowDay(entries) ? 'lowDay' : 'fromTomorrow';

  // The targets as the Energy screen gave them on that day: nothing logged
  // later is used. Only the day's type is the one known now: a past day without
  // a workout or a mark counts as rest. The goal is the one of that day; the other
  // settings are the current ones, past ones are not kept.
  const energy = buildEnergyView(
    logs.filter((l) => l.date <= date),
    energySettings,
    goals,
    date,
    { entries: food.entries.filter((e) => e.date <= date), days: food.days },
    workoutDates,
    today,
  );

  return {
    date,
    isToday: date === today,
    totals: dayTotals(entries),
    meals: groupByMeal(entries, foodSettings),
    count,
    intakeKcal,
    targets: energy.target && {
      kcal: energy.target.kcal,
      nutrition: energy.nutrition,
      trainingDay: energy.trainingDay,
    },
    missing: energy.missing,
  };
}

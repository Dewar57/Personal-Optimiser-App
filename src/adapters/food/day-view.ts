// Builds everything the food day view shows, so components only render (M3d
// plan §1 `#/food` and §4). Totals come from the nutrition engine, the intake
// rules from food-intake-v3 and the targets from the energy view: nothing new
// is computed here.
import { foodIntake, isLowDay } from '../../engines/nutrition/foodIntake.ts';
import { dayTotals, type DayTotals } from '../../engines/nutrition/foodMath.ts';
import { dayCaffeine } from '../../engines/nutrition/supplements.ts';
import type { TdeeShortage } from '../../engines/energy/tdee-regression-v2/estimateEnergy.ts';
import type { NutritionTargets } from '../../engines/nutrition/targets-v7.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import type { EnergyGoal } from '../../storage/schema/energyGoal.ts';
import type { FoodDay, FoodEntry, FoodSettings } from '../../storage/schema/food.ts';
import type { EnergySettings } from '../../storage/schema/settings.ts';
import type { SupplementEntry } from '../../storage/schema/supplement.ts';
import { isPresent, MISSING, type Estimate, type PresentReading, type Reading } from '../../types/quality.ts';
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

/** A meal of the day view, also without entries. */
export interface FoodDayMeal extends FoodMealGroup {
  /** Sums of its entries. */
  totals: DayTotals;
  /** False for a meal removed from the settings: it still shows its entries, but nothing can be added to it. */
  isInSettings: boolean;
}

/** The alcohol or the caffeine of the day, with where it comes from. */
export interface DrinkTotal {
  /** Of `dayTotals`, with the quality of the day; the caffeine with that of the supplements (`dayCaffeine`). */
  total: PresentReading<number>;
  /** Names of the entries that have some, in the order of the day, supplements last; a drink logged twice stands twice. */
  from: string[];
  /** Names of the entries logged in ml that do not state the value (M3g plan §4.2). */
  notKnownFor: string[];
  /** Names of the supplements taken whose caffeine is not known. They are not counted as 0. */
  notKnownSupplements: string[];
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
  /** In g. Null on a day without alcohol, never 0. */
  alcohol: DrinkTotal | null;
  /** In mg. Null on a day without caffeine, never 0. */
  caffeine: DrinkTotal | null;
  /** Alcohol units typed into the day log before M3g; never converted to grams. */
  oldAlcoholUnits: number | null;
  /** Every meal of the food settings in their order, then removed ones that have entries. */
  meals: FoodDayMeal[];
  count: FoodDayCount;
  /** How the day is marked; null: not marked, so the rules decide. */
  mark: FoodDay['status'] | null;
  /** The intake food-intake-v3 gives the energy engine for this day. */
  intakeKcal: Reading<number>;
  /** Null without a TDEE estimate. */
  targets: FoodDayTargets | null;
  /** What the TDEE of the day lacks; empty when there are targets. */
  missing: readonly TdeeShortage[];
}

/** Order within a meal: time, then name, then id, so it is stable. */
const sortKey = (e: FoodEntry): string => `${e.time ?? '99:99'} ${e.name} ${e.id}`;

/** Entries of one day by meal: every meal of the settings, then removed ones that have entries. */
function allMeals(entries: readonly FoodEntry[], settings: FoodSettings): FoodMealGroup[] {
  const sorted = [...entries].sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : 1));
  const known = settings.meals.map(({ id, name }) => ({ id, name }));
  // A meal removed from the settings still shows, by its id, after the others.
  const removed = [...new Set(sorted.map((e) => e.meal))]
    .filter((id) => !known.some((m) => m.id === id))
    .sort()
    .map((id) => ({ id, name: id }));
  return [...known, ...removed].map((meal) => ({ ...meal, entries: sorted.filter((e) => e.meal === meal.id) }));
}

/** The meals that have entries, for the copy screen. */
export const groupByMeal = (entries: readonly FoodEntry[], settings: FoodSettings): FoodMealGroup[] =>
  allMeals(entries, settings).filter((meal) => meal.entries.length > 0);

type TakenEntry = Extract<SupplementEntry, { status: 'taken' }>;

/**
 * Only entries logged in ml count as not known: most foods state neither value,
 * so counting them all would say "not known" on every day. A supplement counts
 * always: its form asks for the caffeine. Null when the total shows as 0.
 * `supplements`: those taken, by time, for the caffeine only.
 */
function drinkTotal(
  total: Reading<number>,
  key: 'alcoholG' | 'caffeineMg',
  meals: readonly FoodMealGroup[],
  supplements: readonly TakenEntry[],
): DrinkTotal | null {
  if (!isPresent(total) || Math.round(total.value) === 0) return null;
  const entries = meals.flatMap((m) => m.entries);
  const names = (list: readonly FoodEntry[]) => list.map((e) => e.name);
  return {
    total,
    from: [...names(entries.filter((e) => (e.nutrients[key] ?? 0) > 0)), ...supplements.filter((s) => (s.caffeineMg ?? 0) > 0).map((s) => s.name)],
    notKnownFor: names(entries.filter((e) => e.unit === 'ml' && e.nutrients[key] == null)),
    notKnownSupplements: supplements.filter((s) => s.caffeineMg === null).map((s) => s.name),
  };
}

export interface FoodDayInput {
  /** The day shown, on or before `today`. */
  date: string;
  /** The current local date where the user is. */
  today: string;
  logs: readonly DayLog[];
  food: FoodLog;
  /** The supplement log; only its caffeine is used here. */
  supplements: readonly SupplementEntry[];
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
  supplements,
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

  const totals = dayTotals(entries);
  const meals = allMeals(entries, foodSettings).map((meal) => ({
    ...meal,
    totals: dayTotals(meal.entries),
    isInSettings: foodSettings.meals.some((m) => m.id === meal.id),
  }));
  const taken = supplements
    .filter((s) => s.date === date)
    .filter((s) => s.status === 'taken')
    .sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));
  return {
    date,
    isToday: date === today,
    totals,
    alcohol: drinkTotal(totals.totals.alcoholG.total, 'alcoholG', meals, []),
    caffeine: drinkTotal(dayCaffeine(totals.totals.caffeineMg.total, taken), 'caffeineMg', meals, taken),
    oldAlcoholUnits: log?.flags?.alcoholUnits ?? null,
    meals,
    count,
    mark: status,
    intakeKcal,
    targets: energy.target && {
      kcal: energy.target.kcal,
      nutrition: energy.nutrition,
      trainingDay: energy.trainingDay,
    },
    missing: energy.missing,
  };
}

// Builds everything Today shows for one day, so components only render (design
// step 1, §7). The numbers are those of the Food and the Body tab: nothing new
// is estimated here.
import { addDays } from '../engines/calendar.ts';
import { NUTRITION_TARGETS_DEFAULT_CONFIG, trendWeightConfidence } from '../engines/nutrition/targets-v7.ts';
import { EVIDENCE } from '../evidence/rules.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import { isPresent, type Estimate, type Reading } from '../types/quality.ts';
import { buildEnergyView, type EnergyView } from './energy-view.ts';
import { buildFoodDayView, type FoodDayInput, type FoodDayView } from './food/day-view.ts';
import { LEGACY_ALGORITHM_VERSION } from '../engines/energy/legacy-ewma-v0/config.ts';

/** How many days the small line of the trend weight covers. */
export const TREND_LINE_DAYS = 28;
const CHANGE_DAYS = 7;

export interface TrendWeight {
  kg: Estimate<number>;
  /** The day of its last weigh-in. */
  date: string;
  /** Against the trend 7 days earlier, or the last one before that. Null without one. */
  change: { kg: number; since: string } | null;
  /** The days with a weigh-in among the last 28, ascending; the others are gaps. */
  line: { date: string; kg: number }[];
}

export interface TodayView {
  /** The stored day; null: nothing is logged. */
  log: DayLog | null;
  /** The last weigh-in before a day that has none: a hint, never a value. */
  weightHintKg: number | null;
  food: FoodDayView;
  /** As of that day. Null before the first weigh-in. */
  trend: TrendWeight | null;
  /** The day of the last logged workout up to that day. */
  lastWorkoutDate: string | null;
  /** Whether the day is a training day, and why (`training-day-v1`). */
  trainingDay: Reading<boolean>;
}

/** The trend weight of a view built for `date`. */
export function trendWeight({ series, customKeys }: Pick<EnergyView, 'series' | 'customKeys'>, date: string): TrendWeight | null {
  const last = series.at(-1);
  if (last === undefined) return null;
  const before = series.filter((p) => p.date <= addDays(last.date, -CHANGE_DAYS)).at(-1);
  // The same confidence as for the targets that use this weight; its evidence is that of the smoothing, a convention.
  const { confidence, basis } = trendWeightConfidence(last.date, date, NUTRITION_TARGETS_DEFAULT_CONFIG.recentWeighInDays);
  const from = addDays(date, 1 - TREND_LINE_DAYS);
  return {
    kg: {
      value: last.trendWeightKg,
      quality: 'estimated',
      evidence: EVIDENCE.trendSmoothing.level,
      confidence,
      algorithmVersion: LEGACY_ALGORITHM_VERSION,
      basis: `${basis}; the smoothing is a convention${customKeys.length > 0 ? '; custom config' : ''}`,
    },
    date: last.date,
    change: before === undefined ? null : { kg: last.trendWeightKg - before.trendWeightKg, since: before.date },
    line: series.filter((p) => p.date >= from).map((p) => ({ date: p.date, kg: p.trendWeightKg })),
  };
}

export function buildTodayView(input: FoodDayInput): TodayView {
  const { date, today, logs, workoutDates, food, energySettings, goals } = input;
  const log = logs.find((l) => l.date === date) ?? null;
  // `today` stays the current date, also for a past day: only then can a day without a workout count as rest.
  const energy = buildEnergyView(logs, energySettings, goals, date, food, workoutDates, today);
  const lastWeighIn = logs.filter((l) => l.date < date && isPresent(l.weightKg)).at(-1);
  return {
    log,
    weightHintKg: lastWeighIn?.weightKg.value ?? null,
    food: buildFoodDayView(input),
    trend: trendWeight(energy, date),
    lastWorkoutDate: workoutDates.filter((d) => d <= date).at(-1) ?? null,
    trainingDay: energy.trainingDay,
  };
}

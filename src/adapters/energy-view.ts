// Builds everything the Energy screen shows, so components only render.
// DayLogs + food log → food-intake-v1 → legacy-ewma-v0 → targets →
// nutrition-targets-v7, plus the weekly table and data coverage. The type of a
// day (training or rest) comes from training-day-v1, its goal from the dated
// goal changes (M3g plan §4.5).
import { goalOn } from '../engines/energy/goalHistory.ts';
import { calculateTargets, type CalFloorWarning } from '../engines/energy/legacy-ewma-v0/calculateTargets.ts';
import { LEGACY_ALGORITHM_VERSION, LEGACY_DEFAULT_CONFIG } from '../engines/energy/legacy-ewma-v0/config.ts';
import { estimateEnergyLegacyV0, type LegacyEnergyPoint } from '../engines/energy/legacy-ewma-v0/estimateEnergy.ts';
import type { LegacyConfig } from '../engines/energy/legacy-ewma-v0/types.ts';
import { weeklySummary, type WeekSummary } from '../engines/energy/weekly.ts';
import { foodIntake } from '../engines/nutrition/foodIntake.ts';
import {
  calculateNutritionTargets,
  NUTRITION_TARGETS_DEFAULT_CONFIG,
  type NutritionTargets,
} from '../engines/nutrition/targets-v7.ts';
import { coverage, type Coverage } from '../engines/quality/coverage.ts';
import { trainingDay } from '../engines/training/trainingDay.ts';
import { EVIDENCE } from '../evidence/rules.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { EnergyGoal } from '../storage/schema/energyGoal.ts';
import type { FoodDay, FoodEntry } from '../storage/schema/food.ts';
import type { EnergySettings } from '../storage/schema/settings.ts';
import { MISSING, type Estimate, type Reading } from '../types/quality.ts';
import { toLegacyLogs, type EnergyDay } from './legacy-energy.ts';

/**
 * Daily kcal target as an Estimate (rule 2; review-fixes plan §9 F4). The
 * value is the legacy `calculateTargets` result, unchanged (rule 5).
 */
export interface KcalTarget {
  kcal: Estimate<number>;
  /** Structured floor warning from the legacy port; the UI words it. */
  warning: CalFloorWarning | null;
}

/** The stored food log: entries of any day, and the days marked complete or incomplete. */
export interface FoodLog {
  entries: readonly FoodEntry[];
  days: readonly FoodDay[];
}

export interface EnergyView {
  config: LegacyConfig;
  /** Keys of the legacy config that differ from the defaults. */
  customKeys: (keyof LegacyConfig)[];
  series: LegacyEnergyPoint[];
  /** Raw weigh-ins, for dots under the trend line. */
  weighIns: { date: string; weightKg: number }[];
  current: Estimate<number> | null;
  latestTrendWeightKg: number | null;
  /** The goal of the day the view is built for, and whether it is a bulk. */
  goalOffsetKcal: number;
  isBulking: boolean;
  target: KcalTarget | null;
  nutrition: NutritionTargets | null;
  /** Type of the day the targets are for; missing = not known, so the rest-day fat value is used. */
  trainingDay: Reading<boolean>;
  weeks: WeekSummary[];
  coverage: Coverage;
  /** Days in the coverage window whose intake the engine filled in. */
  imputedIntakeDaysInWindow: number;
  /** Days left out of the energy engine because they have no weight. */
  skippedNoWeight: string[];
}

export function mergedConfig(settings: EnergySettings): { config: LegacyConfig; customKeys: (keyof LegacyConfig)[] } {
  const config: LegacyConfig = { ...LEGACY_DEFAULT_CONFIG };
  for (const [key, value] of Object.entries(settings.legacyConfig) as [keyof LegacyConfig, number | undefined][]) {
    // An explicit undefined must not erase a default.
    if (value !== undefined) config[key] = value;
  }
  const customKeys = (Object.keys(LEGACY_DEFAULT_CONFIG) as (keyof LegacyConfig)[]).filter(
    (key) => config[key] !== LEGACY_DEFAULT_CONFIG[key],
  );
  return { config, customKeys };
}

const MINUS = '−';
const fmtKcal = (v: number) => Math.round(Math.abs(v)).toLocaleString('en');
const fmtSignedKcal = (v: number) => (Math.round(v) === 0 ? '0' : `${v < 0 ? MINUS : '+'}${fmtKcal(v)}`);

/**
 * Wraps the legacy kcal target in an Estimate. Evidence and confidence are the
 * TDEE's; when the floor applies, evidence is `unknown`, because the floor is
 * an app convention (Kuba, 2026-12-21). Confidence stays the TDEE's. No range:
 * the TDEE has none.
 */
export function kcalTargetEstimate(
  targetKcal: number,
  warning: CalFloorWarning | null,
  tdee: Estimate<number>,
  goalOffsetKcal: number,
): KcalTarget {
  const from = `from the TDEE estimate (${fmtKcal(tdee.value)} kcal) and a goal offset of ${fmtSignedKcal(goalOffsetKcal)} kcal`;
  const basis = warning
    ? `${from}, raised to the ${fmtKcal(warning.floorKcal)} kcal app floor; ${EVIDENCE.calorieFloor.sentence}, so evidence is ${EVIDENCE.calorieFloor.level}; confidence is the TDEE's`
    : `${from}; evidence and confidence are the TDEE's`;
  return {
    kcal: {
      value: targetKcal,
      quality: 'estimated',
      evidence: warning ? EVIDENCE.calorieFloor.level : tdee.evidence,
      confidence: tdee.confidence,
      algorithmVersion: LEGACY_ALGORITHM_VERSION,
      basis,
    },
    warning,
  };
}

const withCustomNote = (e: Estimate<number> | null, custom: boolean): Estimate<number> | null =>
  e && custom ? { ...e, basis: `${e.basis}; custom config` } : e;

/** The type of any day by `training-day-v1`, from the marks in the day logs and the days with a workout. */
function dayTypes(logs: readonly DayLog[], workoutDates: readonly string[], currentDate: string) {
  const marks = new Map(logs.map((l) => [l.date, l.isTrainingDay]));
  const workoutDays = new Set(workoutDates);
  const firstWorkoutDate = workoutDates.reduce<string | null>((min, d) => (min === null || d < min ? d : min), null);
  return (date: string): Reading<boolean> =>
    trainingDay({
      date,
      currentDate,
      hasWorkout: workoutDays.has(date),
      mark: marks.get(date) ?? null,
      firstWorkoutDate,
    });
}

/**
 * The days the energy view works on, ascending by date: every logged day with
 * its intake chosen by `food-intake-v1` and its type by `training-day-v1`. A
 * day with food entries but no day log is a day without a weight. A day with
 * only a workout is not listed: it has neither a weight nor an intake.
 */
export function energyDays(
  logs: readonly DayLog[],
  food: FoodLog,
  workoutDates: readonly string[],
  today: string,
  currentDate = today,
): EnergyDay[] {
  const entriesByDate = new Map<string, FoodEntry[]>();
  for (const entry of food.entries) {
    const sameDay = entriesByDate.get(entry.date);
    if (sameDay) sameDay.push(entry);
    else entriesByDate.set(entry.date, [entry]);
  }
  const statusByDate = new Map(food.days.map((d) => [d.date, d.status]));
  const logByDate = new Map(logs.map((l) => [l.date, l]));
  const typeOf = dayTypes(logs, workoutDates, currentDate);
  return [...new Set([...logByDate.keys(), ...entriesByDate.keys()])].sort().map((date) => {
    const log = logByDate.get(date);
    return {
      date,
      weightKg: log?.weightKg ?? MISSING,
      waistCm: log?.waistCm,
      intakeKcal: foodIntake({
        date,
        today,
        manualKcal: log?.intakeKcal ?? MISSING,
        entries: entriesByDate.get(date) ?? [],
        status: statusByDate.get(date) ?? null,
      }),
      trainingDay: typeOf(date),
    };
  });
}

/** The trend weight of the last weigh-in by `today`, with its day; null without one. Food does not change it. */
export function currentTrendWeight(
  logs: readonly DayLog[],
  settings: EnergySettings,
  today: string,
): { weightKg: number; date: string } | null {
  const days = energyDays(logs, { entries: [], days: [] }, [], today).filter((d) => d.date <= today);
  const last = estimateEnergyLegacyV0(toLegacyLogs(days).logs, mergedConfig(settings).config).series.at(-1);
  return last ? { weightKg: last.trendWeightKg, date: last.date } : null;
}

/**
 * `today` is the day the view is built for; its food does not count yet (Q11).
 * `currentDate` is the real local date where the user is. It differs only when
 * the food view shows a past day, whose type is known by now. The targets use
 * the goal of `today`: the last of `goals` by then, else the one in `settings`.
 */
export function buildEnergyView(
  logs: readonly DayLog[],
  settings: EnergySettings,
  goals: readonly EnergyGoal[],
  today: string,
  food: FoodLog,
  workoutDates: readonly string[],
  currentDate = today,
): EnergyView {
  const days = energyDays(logs, food, workoutDates, today, currentDate);
  const { config, customKeys } = mergedConfig(settings);
  const custom = customKeys.length > 0;
  const { logs: legacyLogs, skippedDates } = toLegacyLogs(days.filter((l) => l.date <= today));
  const energy = estimateEnergyLegacyV0(legacyLogs, config);
  const series = energy.series.map((p) => ({ ...p, tdee: withCustomNote(p.tdee, custom) }));
  const current = withCustomNote(energy.current, custom);
  const latestTrendWeightKg = series.at(-1)?.trendWeightKg ?? null;
  // Every legacy log has a weigh-in, so the last one dates the trend weight.
  const lastWeighInDate = legacyLogs.at(-1)?.date ?? null;

  const goal = goalOn(today, goals, settings);
  const legacyTarget = calculateTargets(current?.value ?? null, goal.goalOffsetKcal, config.calFloor);
  const kcalTarget =
    legacyTarget && current
      ? kcalTargetEstimate(legacyTarget.targetKcal, legacyTarget.warning, current, goal.goalOffsetKcal)
      : null;
  const target = kcalTarget && { ...kcalTarget, kcal: withCustomNote(kcalTarget.kcal, custom) ?? kcalTarget.kcal };
  // Not looked up in `days`: a day with only a workout is not there.
  const dayType = dayTypes(logs, workoutDates, currentDate)(today);
  const isBulking = goal.goalOffsetKcal > 0;
  const nutrition =
    target && current && latestTrendWeightKg !== null && lastWeighInDate !== null
      ? calculateNutritionTargets(
          {
            weightKg: latestTrendWeightKg,
            targetKcal: target.kcal.value,
            isBulking,
            isCutting: goal.goalOffsetKcal < 0,
            isTrainingDay: dayType.value ?? false,
            tdeeConfidence: current.confidence,
            lastWeighInDate,
            today,
          },
          { ...NUTRITION_TARGETS_DEFAULT_CONFIG, proteinGPerKgRange: goal.proteinGPerKgRange, macros: config },
        )
      : null;

  const tdeeByDate = new Map(series.map((p) => [p.date, p.tdee]));
  const weeks = weeklySummary(
    days.map((l) => ({
      date: l.date,
      weightKg: l.weightKg.value,
      intakeKcal: l.intakeKcal.value,
      isTrainingDay: l.trainingDay.value,
      tdee: tdeeByDate.get(l.date) ?? null,
    })),
    today,
  );

  const cov = coverage(days, today);
  const imputedIntakeDaysInWindow = series.filter((p) => p.intakeImputed && p.date >= cov.from && p.date <= cov.to).length;

  return {
    config,
    customKeys,
    series,
    weighIns: legacyLogs.map((l) => ({ date: l.date, weightKg: l.wt })),
    current,
    latestTrendWeightKg,
    goalOffsetKcal: goal.goalOffsetKcal,
    isBulking,
    target,
    nutrition,
    trainingDay: dayType,
    weeks,
    coverage: cov,
    imputedIntakeDaysInWindow,
    skippedNoWeight: skippedDates,
  };
}

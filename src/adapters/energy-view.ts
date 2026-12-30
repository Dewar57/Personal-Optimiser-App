// Builds everything the Energy screen shows, so components only render.
// DayLogs + food log → food-intake-v3 → tdee-regression-v2 → targets (legacy
// port) → nutrition-targets-v7, plus the weekly table and data coverage. The type of a
// day (training or rest) comes from training-day-v1, its goal from the dated
// goal changes (M3g plan §4.5).
import { addDays } from '../engines/calendar.ts';
import { goalOn } from '../engines/energy/goalHistory.ts';
import { calculateTargets, type CalFloorWarning } from '../engines/energy/legacy-ewma-v0/calculateTargets.ts';
import { LEGACY_DEFAULT_CONFIG } from '../engines/energy/legacy-ewma-v0/config.ts';
import type { LegacyConfig } from '../engines/energy/legacy-ewma-v0/types.ts';
import { TDEE_REGRESSION_VERSION, TDEE_WINDOW_DAYS } from '../engines/energy/tdee-regression-v2/config.ts';
import { estimateEnergyRegressionV2, tdeeRegressionOn, type TdeePoint, type TdeeShortage } from '../engines/energy/tdee-regression-v2/estimateEnergy.ts';
import { weeklySummary, type WeekSummary } from '../engines/energy/weekly.ts';
import { foodIntake } from '../engines/nutrition/foodIntake.ts';
import {
  calculateNutritionTargets,
  NUTRITION_TARGETS_DEFAULT_CONFIG,
  type NutritionTargets,
} from '../engines/nutrition/targets-v7.ts';
import { coverage, type Coverage } from '../engines/quality/coverage.ts';
import { SUFFICIENCY, type Sufficiency } from '../engines/quality/sufficiency.ts';
import { trainingDay } from '../engines/training/trainingDay.ts';
import { EVIDENCE } from '../evidence/rules.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { EnergyGoal } from '../storage/schema/energyGoal.ts';
import type { FoodDay, FoodEntry } from '../storage/schema/food.ts';
import type { EnergySettings } from '../storage/schema/settings.ts';
import { MISSING, type Estimate, type Reading } from '../types/quality.ts';
import type { EnergyDay } from './legacy-energy.ts';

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

/** Settings only `legacy-ewma-v0` read. Stored values still load, but nothing uses them. */
export const RETIRED_CONFIG_KEYS = ['outlierThreshold', 'baselineCals'] as const satisfies readonly (keyof LegacyConfig)[];
export type ConfigKey = Exclude<keyof LegacyConfig, (typeof RETIRED_CONFIG_KEYS)[number]>;

const isInUse = (key: keyof LegacyConfig): key is ConfigKey => !RETIRED_CONFIG_KEYS.some((retired) => retired === key);

export interface EnergyView {
  config: LegacyConfig;
  /** Keys of the config that differ from the defaults. */
  customKeys: ConfigKey[];
  /** Of the TDEE and the trend weight. */
  algorithmVersion: string;
  /** Every calendar day from the first logged day to the day of the view. */
  series: TdeePoint[];
  /** The days with a weigh-in, ascending, with the trend weight after it. Other days are gaps. */
  weighIns: { date: string; weightKg: number; trendWeightKg: number }[];
  /** The days whose intake counts, ascending. */
  intakes: { date: string; kcal: number }[];
  current: Estimate<number> | null;
  /** Why there is no TDEE, and so no targets; empty when there is one. */
  missing: readonly TdeeShortage[];
  /** The same answer with the earliest day of a TDEE, for the real today only: on a past day nothing more can come. */
  tdeeSufficiency: Sufficiency<TdeeShortage>;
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
}

export function mergedConfig(settings: EnergySettings): { config: LegacyConfig; customKeys: ConfigKey[] } {
  const config: LegacyConfig = { ...LEGACY_DEFAULT_CONFIG };
  for (const [key, value] of Object.entries(settings.legacyConfig) as [keyof LegacyConfig, number | undefined][]) {
    // An explicit undefined must not erase a default.
    if (value !== undefined) config[key] = value;
  }
  const customKeys = (Object.keys(LEGACY_DEFAULT_CONFIG) as (keyof LegacyConfig)[]).filter(
    (key): key is ConfigKey => isInUse(key) && config[key] !== LEGACY_DEFAULT_CONFIG[key],
  );
  return { config, customKeys };
}

const MINUS = '−';
const fmtKcal = (v: number) => Math.round(Math.abs(v)).toLocaleString('en');
const fmtSignedKcal = (v: number) => (Math.round(v) === 0 ? '0' : `${v < 0 ? MINUS : '+'}${fmtKcal(v)}`);

/**
 * Wraps the legacy kcal target in an Estimate. Evidence and confidence are the
 * TDEE's, and so is the version; when the floor applies, evidence is `unknown`, because the floor is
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
      algorithmVersion: tdee.algorithmVersion,
      basis,
    },
    warning,
  };
}

const withCustomNote = (e: Estimate<number> | null, custom: boolean): Estimate<number> | null =>
  e && custom ? { ...e, basis: `${e.basis}; custom config` } : e;

/** The target of a day from its TDEE and the goal of that day; null without a TDEE. */
function kcalTargetFrom(tdee: Estimate<number> | null, goalOffsetKcal: number, config: LegacyConfig, custom: boolean): KcalTarget | null {
  const legacyTarget = calculateTargets(tdee?.value ?? null, goalOffsetKcal, config.calFloor);
  if (!legacyTarget || !tdee) return null;
  const target = kcalTargetEstimate(legacyTarget.targetKcal, legacyTarget.warning, tdee, goalOffsetKcal);
  return { ...target, kcal: withCustomNote(target.kcal, custom) ?? target.kcal };
}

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
 * its intake chosen by `food-intake-v3` and its type by `training-day-v1`. A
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

/** The energy engine on the days up to `today`, and the weigh-ins with the trend weight of their day. */
function runEngine(days: readonly EnergyDay[], config: LegacyConfig, today: string) {
  const { series, current } = estimateEnergyRegressionV2(days, config, today);
  const weightOn = new Map(days.map((d) => [d.date, d.weightKg.value]));
  const weighIns = series.flatMap(({ date, trendWeightKg }) => {
    const weightKg = weightOn.get(date) ?? null;
    return weightKg === null || trendWeightKg === null ? [] : [{ date, weightKg, trendWeightKg }];
  });
  return { series, current, weighIns };
}

/** The trend weight of the last weigh-in by `today`, with its day; null without one. Food does not change it. */
export function currentTrendWeight(
  logs: readonly DayLog[],
  settings: EnergySettings,
  today: string,
): { weightKg: number; date: string } | null {
  const days = energyDays(logs, { entries: [], days: [] }, [], today);
  const last = runEngine(days, mergedConfig(settings).config, today).weighIns.at(-1);
  return last ? { weightKg: last.trendWeightKg, date: last.date } : null;
}

/**
 * The kcal target that `buildEnergyView` gives for `date`, without the rest of
 * the view: it reads only the days that the TDEE of `date` looks at, so that
 * the week strip can ask for seven.
 */
export function kcalTargetOn(
  date: string,
  logs: readonly DayLog[],
  settings: EnergySettings,
  goals: readonly EnergyGoal[],
  food: FoodLog,
): Estimate<number> | null {
  const first = addDays(date, 1 - TDEE_WINDOW_DAYS);
  const isInWindow = (day: { date: string }) => day.date >= first && day.date <= date;
  const { config, customKeys } = mergedConfig(settings);
  const custom = customKeys.length > 0;
  const days = energyDays(logs.filter(isInWindow), { entries: food.entries.filter(isInWindow), days: food.days }, [], date);
  const tdee = withCustomNote(tdeeRegressionOn(days, config, date), custom);
  return kcalTargetFrom(tdee, goalOn(date, goals, settings).goalOffsetKcal, config, custom)?.kcal ?? null;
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
  const { weighIns, ...energy } = runEngine(days, config, today);
  const series = energy.series.map((p) => ({ ...p, tdee: withCustomNote(p.tdee, custom) }));
  const current = withCustomNote(energy.current, custom);
  const lastWeighIn = weighIns.at(-1) ?? null;

  const goal = goalOn(today, goals, settings);
  const target = kcalTargetFrom(current, goal.goalOffsetKcal, config, custom);
  // Not looked up in `days`: a day with only a workout is not there.
  const dayType = dayTypes(logs, workoutDates, currentDate)(today);
  const isBulking = goal.goalOffsetKcal > 0;
  const nutrition =
    target && current && lastWeighIn
      ? calculateNutritionTargets(
          {
            weightKg: lastWeighIn.trendWeightKg,
            targetKcal: target.kcal.value,
            isBulking,
            isCutting: goal.goalOffsetKcal < 0,
            isTrainingDay: dayType.value ?? false,
            tdeeConfidence: current.confidence,
            lastWeighInDate: lastWeighIn.date,
            today,
          },
          { ...NUTRITION_TARGETS_DEFAULT_CONFIG, proteinGPerKgRange: goal.proteinGPerKgRange, macros: config },
        )
      : null;

  const intakes = days.flatMap(({ date, intakeKcal }) => (date > today || intakeKcal.value === null ? [] : [{ date, kcal: intakeKcal.value }]));
  const tdeeSufficiency = SUFFICIENCY.tdee({
    today,
    weighInDates: weighIns.map((w) => w.date),
    intakeDates: intakes.map((i) => i.date),
    // A marked day has its answer already: its food counts today, or never.
    isTodaysFoodOpen: !food.days.some((d) => d.date === today),
  });

  const dayByDate = new Map(days.map((d) => [d.date, d]));
  const weeks = weeklySummary(
    series.map(({ date, tdee }) => {
      const day = dayByDate.get(date);
      return {
        date,
        weightKg: day?.weightKg.value ?? null,
        intakeKcal: day?.intakeKcal.value ?? null,
        isTrainingDay: day?.trainingDay.value ?? null,
        tdee,
      };
    }),
    today,
  );

  return {
    config,
    customKeys,
    algorithmVersion: TDEE_REGRESSION_VERSION,
    series,
    weighIns,
    intakes,
    current,
    missing: tdeeSufficiency.status === 'notEnough' ? tdeeSufficiency.missing : [],
    tdeeSufficiency,
    latestTrendWeightKg: lastWeighIn?.trendWeightKg ?? null,
    goalOffsetKcal: goal.goalOffsetKcal,
    isBulking,
    target,
    nutrition,
    trainingDay: dayType,
    weeks,
    coverage: coverage(days, today, TDEE_WINDOW_DAYS),
  };
}

// Builds everything the Energy screen shows, so components only render.
// DayLogs + settings → legacy-ewma-v0 → targets → nutrition-targets-v5,
// plus the weekly table and data coverage.
import { calculateTargets, type CalFloorWarning } from '../engines/energy/legacy-ewma-v0/calculateTargets.ts';
import { LEGACY_ALGORITHM_VERSION, LEGACY_DEFAULT_CONFIG } from '../engines/energy/legacy-ewma-v0/config.ts';
import { estimateEnergyLegacyV0, type LegacyEnergyPoint } from '../engines/energy/legacy-ewma-v0/estimateEnergy.ts';
import type { LegacyConfig } from '../engines/energy/legacy-ewma-v0/types.ts';
import { weeklySummary, type WeekSummary } from '../engines/energy/weekly.ts';
import {
  calculateNutritionTargets,
  NUTRITION_TARGETS_DEFAULT_CONFIG,
  type NutritionTargets,
} from '../engines/nutrition/targets-v5.ts';
import { coverage, type Coverage } from '../engines/quality/coverage.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { EnergySettings } from '../storage/schema/settings.ts';
import type { Estimate } from '../types/quality.ts';
import { toLegacyLogs } from './legacy-energy.ts';

/**
 * Daily kcal target as an Estimate (rule 2; review-fixes plan §9 F4). The
 * value is the legacy `calculateTargets` result, unchanged (rule 5).
 */
export interface KcalTarget {
  kcal: Estimate<number>;
  /** Structured floor warning from the legacy port; the UI words it. */
  warning: CalFloorWarning | null;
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
  goalOffsetKcal: number;
  isBulking: boolean;
  target: KcalTarget | null;
  nutrition: NutritionTargets | null;
  /** Today's training flag; null means not logged yet (rest-day floors used). */
  todayIsTrainingDay: boolean | null;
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
    ? `${from}, raised to the ${fmtKcal(warning.floorKcal)} kcal app floor; the floor is an app convention, not evidence, so evidence is unknown; confidence is the TDEE's`
    : `${from}; evidence and confidence are the TDEE's`;
  return {
    kcal: {
      value: targetKcal,
      quality: 'estimated',
      evidence: warning ? 'unknown' : tdee.evidence,
      confidence: tdee.confidence,
      algorithmVersion: LEGACY_ALGORITHM_VERSION,
      basis,
    },
    warning,
  };
}

const withCustomNote = (e: Estimate<number> | null, custom: boolean): Estimate<number> | null =>
  e && custom ? { ...e, basis: `${e.basis}; custom config` } : e;

export function buildEnergyView(logs: readonly DayLog[], settings: EnergySettings, today: string): EnergyView {
  const { config, customKeys } = mergedConfig(settings);
  const custom = customKeys.length > 0;
  const { logs: legacyLogs, skippedDates } = toLegacyLogs(logs.filter((l) => l.date <= today));
  const energy = estimateEnergyLegacyV0(legacyLogs, config);
  const series = energy.series.map((p) => ({ ...p, tdee: withCustomNote(p.tdee, custom) }));
  const current = withCustomNote(energy.current, custom);
  const latestTrendWeightKg = series.at(-1)?.trendWeightKg ?? null;
  // Every legacy log has a weigh-in, so the last one dates the trend weight.
  const lastWeighInDate = legacyLogs.at(-1)?.date ?? null;

  const legacyTarget = calculateTargets(current?.value ?? null, settings.goalOffsetKcal, config.calFloor);
  const kcalTarget =
    legacyTarget && current
      ? kcalTargetEstimate(legacyTarget.targetKcal, legacyTarget.warning, current, settings.goalOffsetKcal)
      : null;
  const target = kcalTarget && { ...kcalTarget, kcal: withCustomNote(kcalTarget.kcal, custom) ?? kcalTarget.kcal };
  const todayLog = logs.find((l) => l.date === today);
  const todayIsTrainingDay = todayLog?.isTrainingDay ?? null;
  const isBulking = settings.goalOffsetKcal > 0;
  const nutrition =
    target && current && latestTrendWeightKg !== null && lastWeighInDate !== null
      ? calculateNutritionTargets(
          {
            weightKg: latestTrendWeightKg,
            targetKcal: target.kcal.value,
            isBulking,
            isTrainingDay: todayIsTrainingDay ?? false,
            tdeeConfidence: current.confidence,
            lastWeighInDate,
            today,
          },
          { ...NUTRITION_TARGETS_DEFAULT_CONFIG, proteinGPerKgRange: settings.proteinGPerKgRange, macros: config },
        )
      : null;

  const tdeeByDate = new Map(series.map((p) => [p.date, p.tdee]));
  const weeks = weeklySummary(
    logs.map((l) => ({
      date: l.date,
      weightKg: l.weightKg.value,
      intakeKcal: l.intakeKcal.value,
      isTrainingDay: l.isTrainingDay,
      tdee: tdeeByDate.get(l.date) ?? null,
    })),
    today,
  );

  const cov = coverage(logs, today);
  const imputedIntakeDaysInWindow = series.filter((p) => p.intakeImputed && p.date >= cov.from && p.date <= cov.to).length;

  return {
    config,
    customKeys,
    series,
    weighIns: legacyLogs.map((l) => ({ date: l.date, weightKg: l.wt })),
    current,
    latestTrendWeightKg,
    goalOffsetKcal: settings.goalOffsetKcal,
    isBulking,
    target,
    nutrition,
    todayIsTrainingDay,
    weeks,
    coverage: cov,
    imputedIntakeDaysInWindow,
    skippedNoWeight: skippedDates,
  };
}

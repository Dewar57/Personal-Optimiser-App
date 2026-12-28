// tdee-regression-v1 (docs/plans/2026-12-28-tdee-fix.md §3): TDEE = mean logged
// intake − slope of a robust line through the weigh-ins × energy density, over
// 28 calendar days. Nothing is imputed, and no weigh-in is damped in advance,
// which is what makes legacy-ewma-v0 read too low on a cut (§1).
import { EVIDENCE } from '../../../evidence/rules.ts';
import type { Confidence, Estimate, Reading } from '../../../types/quality.ts';
import { fromUtcDays, utcDays } from '../../calendar.ts';
import {
  TDEE_MIN_LOGGED_INTAKES,
  TDEE_MIN_SPAN_DAYS,
  TDEE_MIN_WEIGH_INS,
  TDEE_MODERATE_MIN_LOGGED_INTAKES,
  TDEE_MODERATE_MIN_WEIGH_INS,
  TDEE_REGRESSION_VERSION,
  TDEE_WINDOW_DAYS,
  type TdeeRegressionConfig,
} from './config.ts';
import { robustSlopeKgPerDay } from './robustSlope.ts';

/** A day with a weigh-in, a logged intake or both. 0 kcal is a value; only a missing reading is left out. */
export interface TdeeDay {
  /** YYYY-MM-DD, at most once. */
  date: string;
  weightKg: Reading<number>;
  intakeKcal: Reading<number>;
}

/** One reason why there is no TDEE: the 28 days have `have` of it, and `need` are needed. */
export interface TdeeShortage {
  what: 'weigh-ins' | 'logged-intakes' | 'days-between-weigh-ins';
  have: number;
  need: number;
}

export interface TdeePoint {
  date: string;
  /** Null before the first weigh-in; a day without one keeps the last value. */
  trendWeightKg: number | null;
  /** Counts of the 28 days that end on `date`. */
  weighIns: number;
  loggedIntakes: number;
  tdee: Estimate<number> | null;
  /** What keeps `tdee` null; empty when there is one. */
  missing: TdeeShortage[];
}

export interface TdeeRegressionResult {
  /** Every calendar day from the first of `days` to `today`, gaps included. */
  series: TdeePoint[];
  /** The TDEE of `today`. */
  current: Estimate<number> | null;
}

/** A convention, never `high`. */
export function tdeeRegressionConfidence(weighIns: number, loggedIntakes: number): Confidence {
  return weighIns >= TDEE_MODERATE_MIN_WEIGH_INS && loggedIntakes >= TDEE_MODERATE_MIN_LOGGED_INTAKES
    ? 'moderate'
    : 'low';
}

/** The TDEE of `date`, which is day number `lastDay`, from the window that ends on it. */
function tdeeOf(
  byDay: ReadonlyMap<number, TdeeDay>,
  date: string,
  lastDay: number,
  energyDensity: number,
): Omit<TdeePoint, 'trendWeightKg'> {
  const weighIns: { day: number; weightKg: number }[] = [];
  const intakes: number[] = [];
  for (let day = lastDay - TDEE_WINDOW_DAYS + 1; day <= lastDay; day++) {
    const logged = byDay.get(day);
    const weightKg = logged?.weightKg.value ?? null;
    const intakeKcal = logged?.intakeKcal.value ?? null;
    if (weightKg !== null) weighIns.push({ day, weightKg });
    if (intakeKcal !== null) intakes.push(intakeKcal);
  }
  const known = { date, weighIns: weighIns.length, loggedIntakes: intakes.length };
  const spanDays = (weighIns.at(-1)?.day ?? 0) - (weighIns[0]?.day ?? 0);

  const needed: TdeeShortage[] = [
    { what: 'weigh-ins', have: weighIns.length, need: TDEE_MIN_WEIGH_INS },
    { what: 'logged-intakes', have: intakes.length, need: TDEE_MIN_LOGGED_INTAKES },
    { what: 'days-between-weigh-ins', have: spanDays, need: TDEE_MIN_SPAN_DAYS },
  ];
  const missing = needed.filter((n) => n.have < n.need);
  if (missing.length > 0) return { ...known, tdee: null, missing };

  const meanIntakeKcal = intakes.reduce((a, b) => a + b, 0) / intakes.length;
  return {
    ...known,
    tdee: {
      value: meanIntakeKcal - robustSlopeKgPerDay(weighIns) * energyDensity,
      quality: 'estimated',
      evidence: EVIDENCE.tdee.level,
      confidence: tdeeRegressionConfidence(weighIns.length, intakes.length),
      algorithmVersion: TDEE_REGRESSION_VERSION,
      basis:
        `${TDEE_WINDOW_DAYS} days to ${date}: ${weighIns.length} weigh-ins, ${intakes.length} logged intakes; ` +
        `mean logged intake minus the weight change (a straight line, outliers count less) at ${energyDensity} kcal/kg (approximation)`,
    },
    missing,
  };
}

/**
 * TDEE and trend weight of every day up to `today`. The order of `days` does
 * not matter; days after `today` are left out. Each point looks back only.
 *
 * Trend weight: an EWMA by calendar day, without damping. A weigh-in `n` days
 * after the last one counts `1 − (1 − alpha)^n`.
 */
export function estimateEnergyRegressionV1(
  days: readonly TdeeDay[],
  cfg: Readonly<TdeeRegressionConfig>,
  today: string,
): TdeeRegressionResult {
  const byDay = new Map(days.map((d) => [utcDays(d.date), d]));
  const firstDay = [...byDay.keys()].reduce((min, day) => Math.min(min, day), Infinity);
  const series: TdeePoint[] = [];
  let trendWeightKg: number | null = null;
  let lastWeighIn = firstDay;

  for (let day = firstDay; day <= utcDays(today); day++) {
    const weightKg = byDay.get(day)?.weightKg.value ?? null;
    if (weightKg !== null) {
      trendWeightKg =
        trendWeightKg === null
          ? weightKg
          : trendWeightKg + (1 - (1 - cfg.alpha) ** (day - lastWeighIn)) * (weightKg - trendWeightKg);
      lastWeighIn = day;
    }
    series.push({ trendWeightKg, ...tdeeOf(byDay, fromUtcDays(day), day, cfg.energyDensity) });
  }
  return { series, current: series.at(-1)?.tdee ?? null };
}

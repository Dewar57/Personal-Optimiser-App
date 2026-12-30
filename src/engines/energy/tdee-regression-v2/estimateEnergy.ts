// tdee-regression-v2 (docs/plans/2026-12-28-tdee-fix.md §3 and §10): TDEE = mean
// logged intake − slope of a robust line through the weigh-ins × energy density,
// over 42 calendar days. Nothing is imputed. Against tdee-regression-v1: 42 days
// instead of 28, `moderate` confidence from 32 of each, and no answer from old
// data. The line and the trend weight are the same.
import { EVIDENCE } from '../../../evidence/rules.ts';
import type { Confidence, Estimate } from '../../../types/quality.ts';
import { fromUtcDays, utcDays } from '../../calendar.ts';
import type { TdeeDay } from '../tdee-regression-v1/estimateEnergy.ts';
import { robustSlopeKgPerDay, type WeighIn } from '../tdee-regression-v1/robustSlope.ts';
import {
  TDEE_MAX_AGE_DAYS,
  TDEE_MIN_LOGGED_INTAKES,
  TDEE_MIN_SPAN_DAYS,
  TDEE_MIN_WEIGH_INS,
  TDEE_MODERATE_MIN_LOGGED_INTAKES,
  TDEE_MODERATE_MIN_WEIGH_INS,
  TDEE_REGRESSION_VERSION,
  TDEE_WINDOW_DAYS,
  type TdeeRegressionConfig,
} from './config.ts';

export type { TdeeDay };

/** The 42 days have `have` of it, and `need` are needed. */
interface TooFew {
  what: 'weigh-ins' | 'logged-intakes' | 'days-between-weigh-ins';
  have: number;
  need: number;
}

/** The last one of the 42 days is `ageDays` before the day of the estimate, and at most `maxAgeDays` are allowed. */
interface TooOld {
  what: 'last-weigh-in' | 'last-logged-intake';
  ageDays: number;
  maxAgeDays: number;
}

/** One reason why there is no TDEE. */
export type TdeeShortage = TooFew | TooOld;

export interface TdeePoint {
  date: string;
  /** Null before the first weigh-in; a day without one keeps the last value. */
  trendWeightKg: number | null;
  /** Counts of the 42 days that end on `date`. */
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

/** Too old, if it is. Without any in the window (`lastLogged` undefined), the count says so already. */
function tooOld(what: TooOld['what'], lastLogged: number | undefined, lastDay: number): TooOld[] {
  const ageDays = lastDay - (lastLogged ?? lastDay);
  return ageDays > TDEE_MAX_AGE_DAYS ? [{ what, ageDays, maxAgeDays: TDEE_MAX_AGE_DAYS }] : [];
}

/**
 * What keeps day number `lastDay` without a TDEE; empty when it has one. Both
 * lists hold the day numbers inside its window, ascending.
 */
export function tdeeShortages(weighInDays: readonly number[], intakeDays: readonly number[], lastDay: number): TdeeShortage[] {
  const spanDays = (weighInDays.at(-1) ?? 0) - (weighInDays[0] ?? 0);
  const needed: TooFew[] = [
    { what: 'weigh-ins', have: weighInDays.length, need: TDEE_MIN_WEIGH_INS },
    { what: 'logged-intakes', have: intakeDays.length, need: TDEE_MIN_LOGGED_INTAKES },
    { what: 'days-between-weigh-ins', have: spanDays, need: TDEE_MIN_SPAN_DAYS },
  ];
  return [
    ...needed.filter((n) => n.have < n.need),
    ...tooOld('last-weigh-in', weighInDays.at(-1), lastDay),
    ...tooOld('last-logged-intake', intakeDays.at(-1), lastDay),
  ];
}

/** The TDEE of `date`, which is day number `lastDay`, from the window that ends on it. */
function tdeeOf(
  byDay: ReadonlyMap<number, TdeeDay>,
  date: string,
  lastDay: number,
  energyDensity: number,
): Omit<TdeePoint, 'trendWeightKg'> {
  const weighIns: WeighIn[] = [];
  const intakes: { day: number; kcal: number }[] = [];
  for (let day = lastDay - TDEE_WINDOW_DAYS + 1; day <= lastDay; day++) {
    const logged = byDay.get(day);
    const weightKg = logged?.weightKg.value ?? null;
    const kcal = logged?.intakeKcal.value ?? null;
    if (weightKg !== null) weighIns.push({ day, weightKg });
    if (kcal !== null) intakes.push({ day, kcal });
  }
  const known = { date, weighIns: weighIns.length, loggedIntakes: intakes.length };
  const missing = tdeeShortages(
    weighIns.map((w) => w.day),
    intakes.map((i) => i.day),
    lastDay,
  );
  if (missing.length > 0) return { ...known, tdee: null, missing };

  const meanIntakeKcal = intakes.reduce((sum, i) => sum + i.kcal, 0) / intakes.length;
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

/** The TDEE of `date` alone, as `estimateEnergyRegressionV2` gives it; `days` need only hold the `TDEE_WINDOW_DAYS` that end on it. */
export function tdeeRegressionOn(days: readonly TdeeDay[], cfg: Readonly<TdeeRegressionConfig>, date: string): Estimate<number> | null {
  return tdeeOf(new Map(days.map((d) => [utcDays(d.date), d])), date, utcDays(date), cfg.energyDensity).tdee;
}

/**
 * TDEE and trend weight of every day up to `today`. The order of `days` does
 * not matter; days after `today` are left out. Each point looks back only.
 *
 * Trend weight: an EWMA by calendar day, without damping. A weigh-in `n` days
 * after the last one counts `1 − (1 − alpha)^n`.
 */
export function estimateEnergyRegressionV2(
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

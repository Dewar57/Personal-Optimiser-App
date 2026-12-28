// The TDEE methods and trend weights compared in docs/plans/2026-12-28-tdee-fix.md §2 and §10.
// Test-only. The winners are tdee-regression-v1 (§3) and, with a window of 42 days,
// tdee-regression-v2 (§10), which the app uses. Both are written on their own in
// src/engines/energy/; energyWorld.test.ts compares them with the methods here.
import { LEGACY_DEFAULT_CONFIG } from '../engines/energy/legacy-ewma-v0/config.ts';
import { estimateEnergyLegacyV0, type LegacyEnergyPoint } from '../engines/energy/legacy-ewma-v0/estimateEnergy.ts';
import { TDEE_REGRESSION_DEFAULT_CONFIG, TDEE_WINDOW_DAYS } from '../engines/energy/tdee-regression-v1/config.ts';
import { estimateEnergyRegressionV1, type TdeePoint } from '../engines/energy/tdee-regression-v1/estimateEnergy.ts';
import { TDEE_WINDOW_DAYS as TDEE_WINDOW_DAYS_V2 } from '../engines/energy/tdee-regression-v2/config.ts';
import { estimateEnergyRegressionV2, type TdeePoint as TdeePointV2 } from '../engines/energy/tdee-regression-v2/estimateEnergy.ts';
import { MISSING, type Reading } from '../types/quality.ts';
import type { Method, WorldDay } from './energyWorld.ts';

/** What is done with a weigh-in that is marked as late. */
export type LateRule = 'keep' | 'skip' | 'less' | 'subtract';

/** `less`: a late weigh-in counts a quarter of a normal one. Assumed. */
export const LATE_WEIGHT = 0.25;

interface WeighIn {
  day: number;
  kg: number;
  weight: number;
}

function weighIn(d: WorldDay, late: LateRule): WeighIn | null {
  if (d.weighInKg === null) return null;
  if (!d.late) return { day: d.day, kg: d.weighInKg, weight: 1 };
  if (late === 'skip') return null;
  if (late === 'subtract') return { day: d.day, kg: d.weighInKg - d.loggedBeforeWeighInKg, weight: 1 };
  return { day: d.day, kg: d.weighInKg, weight: late === 'less' ? LATE_WEIGHT : 1 };
}

interface LegacyOptions {
  outlierThreshold?: number;
  late?: 'keep' | 'skip';
}

/**
 * legacy-ewma-v0 as the app runs it: a day without a weigh-in is left out with
 * its food, and shows the last value from before it.
 */
function legacySeries(value: (p: LegacyEnergyPoint) => number | null, options: LegacyOptions = {}): Method {
  const { outlierThreshold = LEGACY_DEFAULT_CONFIG.outlierThreshold, late = 'keep' } = options;
  const cfg = { ...LEGACY_DEFAULT_CONFIG, outlierThreshold };
  return (days) => {
    // Always the whole history: the trend of v0 depends on every record.
    const logs = days.flatMap((d) => {
      const w = weighIn(d, late);
      return w ? [{ date: d.date, wt: w.kg, cal: d.loggedIntakeKcal }] : [];
    });
    const byDate = new Map(estimateEnergyLegacyV0(logs, cfg).series.map((p) => [p.date, value(p)]));
    let last: number | null = null;
    return days.map((d) => (last = byDate.get(d.date) ?? last));
  };
}

export const legacyTdee = (options?: LegacyOptions): Method => legacySeries((p) => p.tdee?.value ?? null, options);

export const legacyTrend = (options?: LegacyOptions): Method => legacySeries((p) => p.trendWeightKg, options);

/** The value of *Outlier threshold* that turns the damping of v0 off in practice (§1). */
export const NO_DAMPING = 0.2;

const HUBER_ROUNDS = 5;
const HUBER_LIMIT = 1.345;
const MAD_TO_SD = 1.4826;
/** Lower limit of the scale, so that it is never 0. */
const MIN_SCALE_KG = 0.05;

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  const upper = sorted[half] ?? NaN;
  return sorted.length % 2 === 1 ? upper : ((sorted[half - 1] ?? NaN) + upper) / 2;
}

/** Weighted least squares; `robust` adds five rounds of Huber weights around the sloped line. Returns kg per day. */
function slopeKgPerDay(points: readonly WeighIn[], robust: boolean): number {
  let huber = points.map(() => 1);
  let slope = 0;
  for (let round = 0; round <= (robust ? HUBER_ROUNDS : 0); round++) {
    let total = 0;
    let sumDay = 0;
    let sumKg = 0;
    points.forEach((p, i) => {
      const w = p.weight * (huber[i] ?? 1);
      total += w;
      sumDay += w * p.day;
      sumKg += w * p.kg;
    });
    const meanDay = sumDay / total;
    const meanKg = sumKg / total;
    let covariance = 0;
    let variance = 0;
    points.forEach((p, i) => {
      const w = p.weight * (huber[i] ?? 1);
      covariance += w * (p.day - meanDay) * (p.kg - meanKg);
      variance += w * (p.day - meanDay) ** 2;
    });
    slope = covariance / variance;
    if (!robust) break;
    const residuals = points.map((p) => Math.abs(p.kg - meanKg - slope * (p.day - meanDay)));
    const limit = HUBER_LIMIT * Math.max(MIN_SCALE_KG, MAD_TO_SD * median(residuals));
    huber = residuals.map((r) => (r <= limit ? 1 : limit / r));
  }
  return slope;
}

const MIN_WEIGH_INS = 10;
const MIN_INTAKES = 10;
const MIN_SPAN_DAYS = 13;

/** §3: mean logged intake minus the slope of the weigh-ins, over `windowDays` calendar days. */
export function regressionTdee(windowDays: number, robust: boolean, late: LateRule = 'keep'): Method {
  return (days, from = 1) =>
    days.map((d, i) => {
      if (d.day < from) return null;
      const window = days.slice(Math.max(0, i + 1 - windowDays), i + 1);
      const points = window.flatMap((d) => weighIn(d, late) ?? []);
      const intakes = window.flatMap((d) => d.loggedIntakeKcal ?? []);
      const span = (points.at(-1)?.day ?? 0) - (points[0]?.day ?? 0);
      if (points.length < MIN_WEIGH_INS || intakes.length < MIN_INTAKES || span < MIN_SPAN_DAYS) return null;
      const meanIntake = intakes.reduce((a, b) => a + b, 0) / intakes.length;
      return meanIntake - slopeKgPerDay(points, robust) * LEGACY_DEFAULT_CONFIG.energyDensity;
    });
}

/**
 * The trend weight of §3: alpha 0.1 without damping; after a gap of `n` days a
 * reading counts `1 − 0.9^n`. A late weigh-in that counts less uses up only its
 * share of the waiting days; the next reading gets the rest, as after a gap.
 */
export function calendarTrend(late: LateRule = 'keep'): Method {
  return (days) => {
    let trendKg: number | null = null;
    let waitingDays = 0;
    return days.map((d) => {
      if (trendKg !== null) waitingDays += 1;
      const w = weighIn(d, late);
      if (w && trendKg === null) trendKg = w.kg;
      else if (w && trendKg !== null) {
        const used = w.weight * waitingDays;
        trendKg += (1 - (1 - LEGACY_DEFAULT_CONFIG.alpha) ** used) * (w.kg - trendKg);
        waitingDays -= used;
      }
      return trendKg;
    });
  };
}

const reading = (value: number | null): Reading<number> =>
  value === null ? MISSING : { value, quality: 'measured', source: 'manual' };

const loggedDays = (days: readonly WorldDay[]) =>
  days.map((d) => ({ date: d.date, weightKg: reading(d.weighInKg), intakeKcal: reading(d.loggedIntakeKcal) }));

/** The engine tdee-regression-v1 on simulated days; the last of them is today. */
export const engineV1 = (days: readonly WorldDay[]): TdeePoint[] =>
  estimateEnergyRegressionV1(loggedDays(days), TDEE_REGRESSION_DEFAULT_CONFIG, days.at(-1)?.date ?? '').series;

/** The same for tdee-regression-v2. */
export const engineV2 = (days: readonly WorldDay[]): TdeePointV2[] =>
  estimateEnergyRegressionV2(loggedDays(days), TDEE_REGRESSION_DEFAULT_CONFIG, days.at(-1)?.date ?? '').series;

/** The TDEE of an engine. Only the days that count from `from` on are passed, to save time. */
const engineTdee =
  (engine: (days: readonly WorldDay[]) => readonly Pick<TdeePoint, 'tdee'>[], windowDays: number): Method =>
  (days, from = 1) => {
    const skipped = Math.max(0, from - windowDays);
    return [...days.slice(0, skipped).map(() => null), ...engine(days.slice(skipped)).map((p) => p.tdee?.value ?? null)];
  };

export const engineV1Tdee = engineTdee(engineV1, TDEE_WINDOW_DAYS);
export const engineV2Tdee = engineTdee(engineV2, TDEE_WINDOW_DAYS_V2);

/** The windows compared in §10, in days. */
export const WINDOWS = [21, 28, 35, 42, 49, 56] as const;

/** The method of §3 with each of them. */
export const WINDOW_CANDIDATES: Readonly<Record<string, Method>> = Object.fromEntries(
  WINDOWS.map((days) => [`${days} days`, regressionTdee(days, true)]),
);

/** The columns of the first table of §2. */
export const TDEE_CANDIDATES = {
  'v0 today': legacyTdee(),
  'v0, damping off': legacyTdee({ outlierThreshold: NO_DAMPING }),
  '21 days, robust': regressionTdee(21, true),
  '28 days, plain': regressionTdee(28, false),
  '28 days, robust': regressionTdee(28, true),
} as const satisfies Record<string, Method>;

export const TREND_CANDIDATES = {
  'v0 today': legacyTrend(),
  'New trend (§3)': calendarTrend(),
} as const satisfies Record<string, Method>;

/** v0 keeps or skips a late weigh-in; the new method can also count it less or subtract the logged food and drink. */
export const LATE_TDEE_CANDIDATES = {
  'v0, keep': legacyTdee(),
  'v0, skip': legacyTdee({ late: 'skip' }),
  '28 days, keep': regressionTdee(28, true, 'keep'),
  '28 days, skip': regressionTdee(28, true, 'skip'),
  '28 days, count less': regressionTdee(28, true, 'less'),
  '28 days, subtract': regressionTdee(28, true, 'subtract'),
} as const satisfies Record<string, Method>;

export const LATE_TREND_CANDIDATES = {
  'v0, keep': legacyTrend(),
  'v0, skip': legacyTrend({ late: 'skip' }),
  'New trend, keep': calendarTrend('keep'),
  'New trend, skip': calendarTrend('skip'),
  'New trend, count less': calendarTrend('less'),
  'New trend, subtract': calendarTrend('subtract'),
} as const satisfies Record<string, Method>;

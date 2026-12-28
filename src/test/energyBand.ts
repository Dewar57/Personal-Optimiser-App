// Uncertainty bands around the TDEE of a window, scored on simulated people
// (docs/plans/2026-12-28-tdee-fix.md §10). Test-only: the app shows no band yet.
import { LEGACY_DEFAULT_CONFIG } from '../engines/energy/legacy-ewma-v0/config.ts';
import {
  MIN_SCALE_KG,
  TDEE_MIN_LOGGED_INTAKES,
  TDEE_MIN_SPAN_DAYS,
  TDEE_MIN_WEIGH_INS,
} from '../engines/energy/tdee-regression-v1/config.ts';
import { robustSlopeKgPerDay, type WeighIn } from '../engines/energy/tdee-regression-v1/robustSlope.ts';
import { simulate, trueTdee, WATER_NOISE_CORRELATION, type Scenario, type WorldDay } from './energyWorld.ts';

/** How often a band says that it holds the truth, in %, with its normal quantile. */
export const BAND_LEVELS = { 80: 1.2816, 90: 1.6449 } as const;
export type BandLevel = keyof typeof BAND_LEVELS;

interface BandRule {
  /** Correlation of the weigh-ins from one day to the next: none, a fixed one, or that of the person's own scatter. */
  correlation: number | 'own';
  /** Assumed SD of the random change of the true TDEE over a week. The scatter does not show it. */
  wanderKcalPerWeek: number;
}

export const BANDS = {
  Textbook: { correlation: 0, wanderKcalPerWeek: 0 },
  /** Knows the correlation of the simulation, which no app can. */
  'Fixed correlation': { correlation: WATER_NOISE_CORRELATION, wanderKcalPerWeek: 0 },
  'Own scatter': { correlation: 'own', wanderKcalPerWeek: 0 },
  'Own scatter + allowance': { correlation: 'own', wanderKcalPerWeek: 60 },
} as const satisfies Record<string, BandRule>;
export type BandName = keyof typeof BANDS;
const BAND_NAMES = Object.keys(BANDS) as BandName[];

/** Own correlations above this say more about a short window than about the person. */
const MAX_CORRELATION = 0.9;
/** Pairs of weigh-ins on neighbouring days from which the own correlation is used; below, the assumed one. */
const MIN_PAIRS = 6;
/** Fewest degrees of freedom: below, the band would have no useful end. */
const MIN_FREEDOM = 3;

/** Quantile of Student's t from the normal one (Cornish–Fisher); within 1 % from 3 degrees of freedom on. */
export function studentQuantile(z: number, freedom: number): number {
  return (
    z +
    (z ** 3 + z) / (4 * freedom) +
    (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * freedom ** 2) +
    (3 * z ** 7 + 19 * z ** 5 + 17 * z ** 3 - 15 * z) / (384 * freedom ** 3)
  );
}

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const sumOfSquares = (values: readonly number[]) => values.reduce((sum, v) => sum + v * v, 0);

/** The scatter around the line, and what the pattern of the days makes of it. */
interface Scatter {
  /** SD of the slope in kg per day, when the noise has this correlation from day to day. */
  slopeSd: (correlation: number) => number;
  freedom: (correlation: number) => number;
  ownCorrelation: number;
}

export function scatterAround(points: readonly WeighIn[], kgPerDay: number): Scatter {
  const n = points.length;
  const meanDay = mean(points.map((p) => p.day));
  const meanKg = mean(points.map((p) => p.weightKg));
  const x = points.map((p) => p.day - meanDay);
  const residuals = points.map((p) => p.weightKg - meanKg - kgPerDay * (p.day - meanDay));
  const spread = sumOfSquares(x);

  // Sums over all pairs of weigh-ins, by the days between them, so that a
  // correlation only has to be applied once per distance.
  const spanDays = (points.at(-1)?.day ?? 0) - (points[0]?.day ?? 0);
  const pairs = new Float64Array(spanDays + 1);
  const products = new Float64Array(spanDays + 1);
  let neighbours = 0;
  let neighbourProduct = 0;
  points.forEach((p, i) => {
    for (let j = 0; j <= i; j++) {
      const apart = p.day - (points[j]?.day ?? NaN);
      const twice = i === j ? 1 : 2;
      pairs[apart] = (pairs[apart] ?? 0) + twice;
      products[apart] = (products[apart] ?? 0) + twice * (x[i] ?? NaN) * (x[j] ?? NaN);
      if (apart === 1) {
        neighbours += 1;
        neighbourProduct += (residuals[i] ?? NaN) * (residuals[j] ?? NaN);
      }
    }
  });
  const weighted = (sums: Float64Array, correlation: number) =>
    sums.reduce((total, sum, apart) => total + sum * correlation ** apart, 0);

  const slopeSd = (correlation: number) => {
    const product = weighted(products, correlation);
    // The line follows a part of the noise, and more of it when the noise is correlated.
    const taken = weighted(pairs, correlation) / n + product / spread;
    const noiseVariance = Math.max(MIN_SCALE_KG ** 2, sumOfSquares(residuals) / (n - taken));
    return Math.sqrt(noiseVariance * product) / spread;
  };
  // Correlated weigh-ins say less than their number.
  const freedom = (correlation: number) =>
    Math.max(MIN_FREEDOM, (n * (1 - correlation ** 2)) / (1 + correlation ** 2) - 2);

  // Around a fitted line the correlation comes out too low, by about (2 + 4 × correlation) / n.
  const seen = neighbourProduct / neighbours / (sumOfSquares(residuals) / n);
  const corrected = (seen + 2 / n) / (1 - 4 / n);
  const ownCorrelation =
    neighbours < MIN_PAIRS ? WATER_NOISE_CORRELATION : Math.min(MAX_CORRELATION, Math.max(0, corrected));
  return { slopeSd, freedom, ownCorrelation };
}

/**
 * How far a TDEE that wanders is from its mean over a window, as the slope
 * weighs the days: (13/35 × days)^½ daily steps.
 */
const wanderSd = (kcalPerWeek: number, windowDays: number) => kcalPerWeek * Math.sqrt(((13 / 35) * windowDays) / 7);

export interface BandEstimate {
  tdeeKcal: number;
  /** The band goes this far to either side. */
  halfWidthKcal: (band: BandName, level: BandLevel) => number;
}

/** The TDEE of the last of `days` with the method of §3 over `windowDays`, and its bands. */
export function estimateWithBands(days: readonly WorldDay[], windowDays: number): BandEstimate | null {
  const window = days.slice(-windowDays);
  const points = window.flatMap((d) => (d.weighInKg === null ? [] : [{ day: d.day, weightKg: d.weighInKg }]));
  const intakes = window.flatMap((d) => d.loggedIntakeKcal ?? []);
  const spanDays = (points.at(-1)?.day ?? 0) - (points[0]?.day ?? 0);
  if (
    points.length < TDEE_MIN_WEIGH_INS ||
    intakes.length < TDEE_MIN_LOGGED_INTAKES ||
    spanDays < TDEE_MIN_SPAN_DAYS
  ) {
    return null;
  }

  const kgPerDay = robustSlopeKgPerDay(points);
  const meanIntake = mean(intakes);
  const scatter = scatterAround(points, kgPerDay);
  // The mean of the logged days stands for all days: nothing is uncertain when all are logged.
  const intakeVariance =
    (sumOfSquares(intakes.map((v) => v - meanIntake)) / (intakes.length - 1)) *
    (1 / intakes.length - 1 / window.length);

  return {
    tdeeKcal: meanIntake - kgPerDay * LEGACY_DEFAULT_CONFIG.energyDensity,
    halfWidthKcal: (band, level) => {
      const rule: BandRule = BANDS[band];
      const correlation = rule.correlation === 'own' ? scatter.ownCorrelation : rule.correlation;
      const z = BAND_LEVELS[level];
      const slope =
        studentQuantile(z, scatter.freedom(correlation)) *
        scatter.slopeSd(correlation) *
        LEGACY_DEFAULT_CONFIG.energyDensity;
      return Math.hypot(slope, z * Math.sqrt(intakeVariance), z * wanderSd(rule.wanderKcalPerWeek, spanDays + 1));
    },
  };
}

export interface BandScore {
  /** Median half width. */
  halfWidthKcal: number;
  /** Share of the scored days on which the band holds the true TDEE of that day, 0 to 1. */
  holds: number;
}

export interface BandScores {
  bands: Record<BandName, Record<BandLevel, BandScore>>;
  /** The half width that would have held the truth exactly as often as it says, had it been the same for everybody. */
  neededKcal: Record<BandLevel, number>;
}

/** The value that `share` of the values do not exceed. */
function quantile(values: readonly number[], share: number): number {
  const sorted = Float64Array.from(values).sort();
  return sorted[Math.ceil(sorted.length * share) - 1] ?? NaN;
}

/** Scores all bands on `runs` simulated people, on every `step`-th scored day: neighbouring days say almost the same. */
export function scoreBands(scenario: Scenario, windowDays: number, runs: number, step = 1): BandScores {
  const absErrors: number[] = [];
  const tallies = BAND_NAMES.flatMap((band) =>
    ([80, 90] as const).map((level) => ({ band, level, widths: [] as number[], held: 0 })),
  );
  for (let seed = 1; seed <= runs; seed++) {
    const days = simulate(scenario, seed);
    for (let day = scenario.from; day <= scenario.to; day += step) {
      const today = days[day - 1];
      const estimate = estimateWithBands(days.slice(0, day), windowDays);
      if (!today || !estimate) continue;
      const absError = Math.abs(estimate.tdeeKcal - trueTdee(today));
      absErrors.push(absError);
      for (const tally of tallies) {
        const halfWidth = estimate.halfWidthKcal(tally.band, tally.level);
        tally.widths.push(halfWidth);
        if (absError <= halfWidth) tally.held += 1;
      }
    }
  }
  const scoreOf = (band: BandName, level: BandLevel): BandScore => {
    const tally = tallies.find((t) => t.band === band && t.level === level);
    return { halfWidthKcal: quantile(tally?.widths ?? [], 0.5), holds: (tally?.held ?? NaN) / absErrors.length };
  };
  return {
    bands: Object.fromEntries(
      BAND_NAMES.map((band) => [band, { 80: scoreOf(band, 80), 90: scoreOf(band, 90) }]),
    ) as BandScores['bands'],
    neededKcal: { 80: quantile(absErrors, 0.8), 90: quantile(absErrors, 0.9) },
  };
}

// The straight line of tdee-regression-v1: least squares, then Huber weights
// (docs/plans/2026-12-28-tdee-fix.md §3).
import { HUBER_LIMIT, HUBER_ROUNDS, MAD_TO_SD, MIN_SCALE_KG } from './config.ts';

export interface WeighIn {
  /** Calendar day as a number; only differences count. */
  day: number;
  weightKg: number;
}

interface Line {
  meanDay: number;
  meanKg: number;
  kgPerDay: number;
}

/** Weighted least squares through at least two different days. Plain loops: this runs six times per day shown. */
function fitLine(points: readonly WeighIn[], weightOf: (p: WeighIn) => number): Line {
  let total = 0;
  let meanDay = 0;
  let meanKg = 0;
  let dayDay = 0;
  let dayKg = 0;
  for (const p of points) {
    const w = weightOf(p);
    total += w;
    // Running means, so that large day numbers cost no precision.
    const fromMeanDay = p.day - meanDay;
    meanDay += (w / total) * fromMeanDay;
    meanKg += (w / total) * (p.weightKg - meanKg);
    dayDay += w * fromMeanDay * (p.day - meanDay);
    dayKg += w * fromMeanDay * (p.weightKg - meanKg);
  }
  return { meanDay, meanKg, kgPerDay: dayKg / dayDay };
}

/** The mean of the two middle values for an even count. */
function median(values: readonly number[]): number {
  const sorted = Float64Array.from(values).sort();
  const at = (i: number) => sorted[i] ?? NaN;
  const half = sorted.length / 2;
  return (at(Math.ceil(half) - 1) + at(Math.floor(half))) / 2;
}

/**
 * Change of weight in kg per day. A weigh-in far from the line counts less, by
 * how far it is from the sloped line and not from a level, so a steady loss is
 * not an outlier. Needs weigh-ins on at least two different days.
 */
export function robustSlopeKgPerDay(points: readonly WeighIn[]): number {
  let line = fitLine(points, () => 1);
  for (let round = 0; round < HUBER_ROUNDS; round++) {
    const { meanDay, meanKg, kgPerDay } = line;
    const residual = (p: WeighIn) => Math.abs(p.weightKg - meanKg - kgPerDay * (p.day - meanDay));
    const limitKg = HUBER_LIMIT * Math.max(MIN_SCALE_KG, MAD_TO_SD * median(points.map(residual)));
    line = fitLine(points, (p) => Math.min(1, limitKg / residual(p)));
  }
  return line.kgPerDay;
}

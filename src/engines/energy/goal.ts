// Goal presets are kcal/day offsets from TDEE; the UI labels them in kcal/day
// (review-fixes plan §9 F1). Trenda labelled them in kg/week ("Lose 0.5 kg /
// week" for −550 kcal/day); that figure is kept only as a secondary note. It
// rests on the 7700 kcal/kg approximation (spec §6.4, AGENTS rule 7), so it is
// an `assumed` Estimate with low confidence and is not a forecast. Evidence is
// low: the register (nutrition.md "Weight forecasts", hall-2011) uses
// 7700 kcal/kg only for trend → TDEE and rules out a linear forecast from a
// deficit, and goal rates are low evidence (feature-summary.md "Goal rates").
import type { Estimate } from '../../types/quality.ts';
import { LEGACY_ALGORITHM_VERSION } from './legacy-ewma-v0/config.ts';

/** Trenda goal options, kcal/day relative to TDEE, in Trenda's order, and +550 for a heavier body (Kuba, 2026-12-26). */
export const GOAL_PRESETS_KCAL = [0, -275, -550, -825, -1100, 275, 550] as const;

export const GOAL_RATE_VERSION = 'goal-rate-v1';

/**
 * The fastest goals the app lists, in % of body weight per week: the top of
 * the ranges in nutrition.md "Goal-rate presets" (low). Loss: garthe-2011,
 * helms-2014-jissn. Gain: iraki-2019.
 */
export const MAX_LOSS_PCT_PER_WEEK = 1;
export const MAX_GAIN_PCT_PER_WEEK = 0.5;
/** Absorbs floating-point error at exactly the limit. */
const PCT_EPSILON = 1e-9;

const DAYS_PER_WEEK = 7;

export function approxWeeklyChangeKg(goalOffsetKcal: number, energyDensityKcalPerKg: number): Estimate<number> {
  if (!Number.isFinite(goalOffsetKcal)) throw new RangeError(`goalOffsetKcal must be finite, got ${goalOffsetKcal}`);
  if (!Number.isFinite(energyDensityKcalPerKg) || energyDensityKcalPerKg <= 0) {
    throw new RangeError(`energyDensityKcalPerKg must be positive, got ${energyDensityKcalPerKg}`);
  }
  return {
    value: (goalOffsetKcal * DAYS_PER_WEEK) / energyDensityKcalPerKg,
    quality: 'assumed',
    evidence: 'low',
    confidence: 'low',
    algorithmVersion: LEGACY_ALGORITHM_VERSION,
    basis:
      `${energyDensityKcalPerKg} kcal/kg, an approximation; ` +
      'rough short-term figure, not a forecast: water, glycogen and adaptation change it',
  };
}

/** The planned weekly change as % of body weight. As rough as the kg figure it is made from. */
export function weeklyChangePct(goalOffsetKcal: number, energyDensityKcalPerKg: number, weightKg: number): Estimate<number> {
  if (!Number.isFinite(weightKg) || weightKg <= 0) throw new RangeError(`weightKg must be positive, got ${weightKg}`);
  const kg = approxWeeklyChangeKg(goalOffsetKcal, energyDensityKcalPerKg);
  return { ...kg, value: (kg.value / weightKg) * 100, algorithmVersion: GOAL_RATE_VERSION, basis: `share of the trend weight; ${kg.basis}` };
}

/** Whether a goal stays within the fastest rates the app lists. A slower one always does. */
export function goalFitsWeight(goalOffsetKcal: number, energyDensityKcalPerKg: number, weightKg: number): boolean {
  const pct = weeklyChangePct(goalOffsetKcal, energyDensityKcalPerKg, weightKg).value;
  return pct >= -MAX_LOSS_PCT_PER_WEEK - PCT_EPSILON && pct <= MAX_GAIN_PCT_PER_WEEK + PCT_EPSILON;
}

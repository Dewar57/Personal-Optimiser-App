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

/** Trenda goal options, kcal/day relative to TDEE, in Trenda's order. */
export const GOAL_PRESETS_KCAL = [0, -275, -550, -825, -1100, 275] as const;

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

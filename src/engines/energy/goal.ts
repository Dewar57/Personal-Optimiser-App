// Goal presets and their approximate weekly weight change, as Trenda labelled
// them ("Lose 0.5 kg / week" for −550 kcal/day). The kg figure rests on the
// 7700 kcal/kg approximation (spec §6.4, AGENTS rule 7), so it is an Estimate
// with low confidence, never a promise. Evidence is low: the register
// (nutrition.md, hall-2011) uses 7700 kcal/kg only for trend → TDEE, not for
// linear forecasts, and goal rates are low evidence (feature-summary.md).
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
      `${energyDensityKcalPerKg} kcal per kg (approximation); ` +
      'real change also varies with water, glycogen and adaptation',
  };
}

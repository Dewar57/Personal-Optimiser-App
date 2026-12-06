import type { LegacyConfig } from './types.ts';

export const LEGACY_ALGORITHM_VERSION = 'legacy-ewma-v0';

/** Trenda `DEFAULT_CONFIG`, verbatim. 7700 kcal/kg is an approximation (spec §6.4). */
export const LEGACY_DEFAULT_CONFIG: Readonly<LegacyConfig> = Object.freeze({
  baselineCals: 2500,
  calFloor: 1500,
  alpha: 0.1,
  outlierThreshold: 0.015,
  baseFatPerKg: 1.0,
  minFatPerKg: 0.8,
  bulkFatPerKg: 1.2,
  bulkTrainFatPerKg: 1.0,
  energyDensity: 7700,
});

/** Hard-coded in Trenda `processEWMA`; not part of its config. */
export const LEGACY_OUTLIER_ALPHA = 0.02;

/** TDEE uses the trend weight this many records back (records, not days: spec §6.5). */
export const LEGACY_TDEE_LOOKBACK_RECORDS = 7;

/** Imputation window: median of up to this many previous effective intakes. */
export const LEGACY_IMPUTATION_WINDOW = 7;

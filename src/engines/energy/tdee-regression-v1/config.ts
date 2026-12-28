// Constants of tdee-regression-v1 (docs/plans/2026-12-28-tdee-fix.md §3). Those
// outside `TdeeRegressionConfig` belong to the version: a change is a new
// `algorithmVersion` (AGENTS rule 4). The window was chosen on simulated people
// (§2 of the plan); the other limits are conventions.

export const TDEE_REGRESSION_VERSION = 'tdee-regression-v1';

/** What the settings may change. */
export interface TdeeRegressionConfig {
  /** Weight of a new weigh-in in the trend weight, one day after the last one. The TDEE does not use it. */
  alpha: number;
  /** kcal per kg of body weight. 7700 is an approximation (spec §6.4). */
  energyDensity: number;
}

export const TDEE_REGRESSION_DEFAULT_CONFIG: Readonly<TdeeRegressionConfig> = Object.freeze({
  alpha: 0.1,
  energyDensity: 7700,
});

/** Calendar days, the day of the estimate included. */
export const TDEE_WINDOW_DAYS = 28;

/** Below any of these there is no estimate. */
export const TDEE_MIN_WEIGH_INS = 10;
export const TDEE_MIN_LOGGED_INTAKES = 10;
/** Days between the first and the last weigh-in of the window. */
export const TDEE_MIN_SPAN_DAYS = 13;

/** Both counts from which the confidence is `moderate`. It is never `high`. */
export const TDEE_MODERATE_MIN_WEIGH_INS = 21;
export const TDEE_MODERATE_MIN_LOGGED_INTAKES = 21;

export const HUBER_ROUNDS = 5;
/** Residuals up to this many scales keep their full weight. */
export const HUBER_LIMIT = 1.345;
/** Makes the median absolute residual an estimate of the SD of normal noise. */
export const MAD_TO_SD = 1.4826;
/** Lower limit of the scale, so that it is never 0: how far a scale that shows 0.1 kg rounds. */
export const MIN_SCALE_KG = 0.05;

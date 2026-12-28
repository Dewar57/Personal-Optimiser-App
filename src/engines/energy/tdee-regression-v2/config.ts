// Constants of tdee-regression-v2: the method of v1 with a longer window and a
// limit for old data (docs/plans/2026-12-28-tdee-fix.md §3 and §10). Those
// outside `TdeeRegressionConfig` belong to the version: a change is a new
// `algorithmVersion` (AGENTS rule 4). The window was chosen on simulated people
// (§10 of the plan); the other limits are conventions.

export const TDEE_REGRESSION_VERSION = 'tdee-regression-v2';

/** The robust line and the settings are those of v1. */
export {
  HUBER_LIMIT,
  HUBER_ROUNDS,
  MIN_SCALE_KG,
  TDEE_REGRESSION_DEFAULT_CONFIG,
  type TdeeRegressionConfig,
} from '../tdee-regression-v1/config.ts';

/** Calendar days, the day of the estimate included. */
export const TDEE_WINDOW_DAYS = 42;

/** Below any of these there is no estimate. */
export const TDEE_MIN_WEIGH_INS = 10;
export const TDEE_MIN_LOGGED_INTAKES = 10;
/** Days between the first and the last weigh-in of the window. */
export const TDEE_MIN_SPAN_DAYS = 13;

/** The last weigh-in and the last logged intake may be this many days before the day of the estimate, not more. */
export const TDEE_MAX_AGE_DAYS = 14;

/** Both counts from which the confidence is `moderate`. It is never `high`. */
export const TDEE_MODERATE_MIN_WEIGH_INS = 32;
export const TDEE_MODERATE_MIN_LOGGED_INTAKES = 32;

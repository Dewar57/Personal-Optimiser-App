export {
  TDEE_MAX_AGE_DAYS,
  TDEE_MIN_LOGGED_INTAKES,
  TDEE_MIN_SPAN_DAYS,
  TDEE_MIN_WEIGH_INS,
  TDEE_REGRESSION_DEFAULT_CONFIG,
  TDEE_REGRESSION_VERSION,
  TDEE_WINDOW_DAYS,
  type TdeeRegressionConfig,
} from './config.ts';
export {
  estimateEnergyRegressionV2,
  tdeeRegressionConfidence,
  tdeeShortages,
  type TdeeDay,
  type TdeePoint,
  type TdeeRegressionResult,
  type TdeeShortage,
} from './estimateEnergy.ts';

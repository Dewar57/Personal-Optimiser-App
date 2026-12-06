export { calculateMacros } from './calculateMacros.ts';
export { calculateTargets, type CalFloorWarning, type LegacyTargets } from './calculateTargets.ts';
export {
  LEGACY_ALGORITHM_VERSION,
  LEGACY_DEFAULT_CONFIG,
  LEGACY_OUTLIER_ALPHA,
  LEGACY_TDEE_LOOKBACK_RECORDS,
} from './config.ts';
export {
  estimateEnergyLegacyV0,
  LEGACY_MODERATE_CONFIDENCE_MIN_RECORDS,
  legacyTdeeConfidence,
  type LegacyEnergyPoint,
  type LegacyEnergyResult,
} from './estimateEnergy.ts';
export { isLegacyIntakeMissing, processEwma } from './processEwma.ts';
export type { LegacyConfig, LegacyLog, LegacyMacros, LegacyProcessedLog } from './types.ts';

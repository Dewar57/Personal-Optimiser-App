// Record shapes of the legacy Trenda MathEngine. They keep the legacy field
// names (`wt`, `cal`) because the golden fixture is written in them; outside
// this folder, names carry units (AGENTS style).

/** Trenda `DEFAULT_CONFIG`. */
export interface LegacyConfig {
  baselineCals: number;
  calFloor: number;
  alpha: number;
  outlierThreshold: number;
  baseFatPerKg: number;
  minFatPerKg: number;
  bulkFatPerKg: number;
  bulkTrainFatPerKg: number;
  energyDensity: number;
}

/** One Trenda log entry. `cal` null, undefined or 0 counts as missing. */
export interface LegacyLog {
  date: string;
  wt: number;
  cal?: number | null;
  training?: boolean;
  waist?: number | null;
}

export interface LegacyProcessedLog extends LegacyLog {
  effectiveCal: number;
  trendWt: number;
  trendCal: number;
  trendWaist: number | null;
  tdee: number | null;
}

/** Grams, rounded to integers as in Trenda. */
export interface LegacyMacros {
  p: number;
  f: number;
  c: number;
}

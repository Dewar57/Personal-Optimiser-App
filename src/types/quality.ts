// Data-quality model (spec §4, D6). Every input value carries its quality and
// source; every estimate carries the evidence level of its rule, the confidence
// of the personal estimate, and the algorithm that produced it (D26).

export type DataQuality = 'measured' | 'estimated' | 'assumed';

/** Order of the qualities, weakest first. */
export const QUALITY_RANK: Readonly<Record<DataQuality, number>> = { assumed: 0, estimated: 1, measured: 2 };

/** The lower of two qualities. */
export const lowerQuality = (a: DataQuality, b: DataQuality): DataQuality => (QUALITY_RANK[a] <= QUALITY_RANK[b] ? a : b);

/** Confidence in a personal estimate: how well this user's data pins the value down. */
export type Confidence = 'high' | 'moderate' | 'low' | 'unknown';

/**
 * Evidence level of the rule or method behind an output (AGENTS rule 7,
 * `docs/evidence/README.md`). Outputs that rest on a convention use
 * `unknown` and say "convention" in the basis.
 */
export type EvidenceLevel = 'high' | 'moderate' | 'low' | 'unknown';

/**
 * Computed when shown, never stored as a reading:
 * - `food-log`: summed from food entries (M3d plan §4);
 * - `workout-log`: from the logged workouts (M3g plan §3);
 * - `supplement-log`: from supplement entries (M3g plan §4.3).
 */
export type Source =
  | 'manual'
  | 'csv-import'
  | 'apple-health'
  | 'food-log'
  | 'workout-log'
  | 'supplement-log'
  | 'imputed'
  | 'missing'
  | 'default';

/** A value that is present: it always has a quality and a real source. */
export interface PresentReading<T> {
  value: T;
  quality: DataQuality;
  source: Exclude<Source, 'missing'>;
}

/** Nothing was recorded. With no value there is no quality to assign (C7). */
export interface MissingReading {
  value: null;
  source: 'missing';
}

/** An input value. Missing data is never filled with a plausible number. */
export type Reading<T> = PresentReading<T> | MissingReading;

export const MISSING: MissingReading = Object.freeze({ value: null, source: 'missing' });

export function isPresent<T>(reading: Reading<T>): reading is PresentReading<T> {
  return reading.source !== 'missing';
}

/**
 * What a range means (review-fixes plan §5):
 * - `sensitivity`: how far the answer moves under other equations or assumptions (e1RM);
 * - `target`: a recommended band, not an uncertainty (nutrition targets);
 * - `prediction`: a statistical prediction interval. Reserved: used only when a
 *   statistical method supports it (M6 at the earliest), named in the basis.
 */
export type RangeKind = 'sensitivity' | 'target' | 'prediction';

/** A range always says what it means; without one, neither field is set. */
export type EstimateRange<T> = { range: [T, T]; rangeKind: RangeKind } | { range?: never; rangeKind?: never };

/**
 * An estimated or rule-derived output. Never a bare number (AGENTS rule 2).
 * `evidence` rates the rule or method; `confidence` rates only the personal
 * estimate (for rule-based targets: the confidence of the input they use).
 * The UI shows both where they differ (D26).
 */
export type Estimate<T> = EstimateFields<T> & EstimateRange<T>;

interface EstimateFields<T> {
  value: T;
  quality: Exclude<DataQuality, 'measured'>;
  /** Evidence level of the rule or method (docs/evidence/feature-summary.md). */
  evidence: EvidenceLevel;
  /** Confidence in this personal estimate. */
  confidence: Confidence;
  algorithmVersion: string;
  /** Short human explanation, e.g. "21 logged days, 3 imputed". */
  basis: string;
}

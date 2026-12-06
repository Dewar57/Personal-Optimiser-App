// Data-quality model (spec §4, D6). Every input value carries its quality and
// source; every estimate carries confidence and the algorithm that produced it.

export type DataQuality = 'measured' | 'estimated' | 'assumed';

export type Confidence = 'high' | 'moderate' | 'low' | 'unknown';

export type Source = 'manual' | 'csv-import' | 'apple-health' | 'imputed' | 'missing' | 'default';

/** An input value. Missing data is `value: null` with `source: 'missing'`. */
export interface Reading<T> {
  value: T | null;
  quality: DataQuality;
  source: Source;
}

/**
 * An estimated or rule-derived output. Never a bare number (AGENTS rule 2).
 * For rule-based targets, `confidence` is the evidence level of the rule.
 */
export interface Estimate<T> {
  value: T;
  range?: [T, T];
  quality: Exclude<DataQuality, 'measured'>;
  confidence: Confidence;
  algorithmVersion: string;
  /** Short human explanation, e.g. "21 logged days, 3 imputed". */
  basis: string;
}

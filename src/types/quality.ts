// Data-quality model (spec §4, D6). Every input value carries its quality and
// source; every estimate carries confidence and the algorithm that produced it.

export type DataQuality = 'measured' | 'estimated' | 'assumed';

export type Confidence = 'high' | 'moderate' | 'low' | 'unknown';

export type Source = 'manual' | 'csv-import' | 'apple-health' | 'imputed' | 'missing' | 'default';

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

import type { NotEnough, Sufficiency } from '../engines/quality/sufficiency.ts';
import type { LiveResult } from './useLiveQuery.ts';

/**
 * The state of one metric's data (M3g plan §4.6): the `LiveResult` it is read
 * with, and the two states between "read" and "has a value". `MetricState`
 * renders every state but `ready`, so no screen words them itself.
 */
export type MetricData<T> =
  | Exclude<LiveResult<T>, { status: 'ready' }>
  /** Nothing is logged that this metric uses. */
  | { status: 'empty' }
  | NotEnough
  | { status: 'ready'; value: T };

/** A value that was worked out, with the answer to "enough data?". Null with enough data has nothing to show. */
export function metricData<T>(value: T | null, sufficiency: Sufficiency): MetricData<T> {
  if (sufficiency.status === 'notEnough') return sufficiency;
  return value === null ? { status: 'empty' } : { status: 'ready', value };
}

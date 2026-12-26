import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

export type LiveResult<T> =
  | { status: 'loading' }
  /** `remembered`: from the last visit; the live query corrects it at once. */
  | { status: 'ready'; value: T; remembered: boolean }
  | { status: 'error'; error: unknown };

/** The last result of each query, while the app is open, so that a tab opens without "Loading…". */
const lastResults = new Map<string, unknown>();

function startWith<T>(key: string, remember: boolean): LiveResult<T> {
  if (!remember || !lastResults.has(key)) return { status: 'loading' };
  return { status: 'ready', value: lastResults.get(key) as T, remembered: true };
}

/**
 * Subscribes to a Dexie live query; re-renders whenever the tables it reads
 * change. `key` names the query: it must change when the query itself changes,
 * and no two queries may share one.
 *
 * A remembered result can be older than the database, so it must never be
 * saved. A form that copies its record once waits until `remembered` is false,
 * or its query is not remembered; `useLiveForm` follows the record by itself.
 */
export function useLiveQuery<T>(query: () => Promise<T>, key: string, { remember = true }: { remember?: boolean } = {}): LiveResult<T> {
  const [state, setState] = useState(() => ({ key, result: startWith<T>(key, remember) }));
  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: (value) => {
        if (remember) lastResults.set(key, value);
        setState({ key, result: { status: 'ready', value, remembered: false } });
      },
      error: (error: unknown) => {
        lastResults.delete(key);
        setState({ key, result: { status: 'error', error } });
      },
    });
    return () => {
      subscription.unsubscribe();
    };
    // The query closure is identified by `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // Never the result of another key.
  return state.key === key ? state.result : startWith<T>(key, remember);
}

/** True while one of the results is only remembered: too early to fill a form that copies its record. */
export const isRemembered = (results: readonly LiveResult<unknown>[]): boolean =>
  results.some((r) => r.status === 'ready' && r.remembered);

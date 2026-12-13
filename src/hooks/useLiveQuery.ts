import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

export type LiveResult<T> = { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error'; error: unknown };

/**
 * Subscribes to a Dexie live query; re-renders whenever the tables it reads
 * change. `key` must change when the query itself changes.
 */
export function useLiveQuery<T>(query: () => Promise<T>, key: string): LiveResult<T> {
  const [result, setResult] = useState<LiveResult<T>>({ status: 'loading' });
  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: (value) => {
        setResult({ status: 'ready', value });
      },
      error: (error: unknown) => {
        setResult({ status: 'error', error });
      },
    });
    return () => {
      subscription.unsubscribe();
    };
    // The query closure is identified by `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return result;
}

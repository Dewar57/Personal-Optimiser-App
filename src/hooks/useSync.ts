import { useSyncExternalStore } from 'react';
import { getAppSync } from '../app/sync.ts';
import { getDb, type PoeDb } from '../storage/db.ts';
import { readSyncState } from '../storage/sync/engine.ts';
import type { SyncScheduler } from '../storage/sync/scheduler.ts';
import { syncView, type SyncView } from '../storage/sync/status.ts';
import { useLiveQuery } from './useLiveQuery.ts';

/** Sync state, pending changes and open conflicts, kept live; null while loading. */
export function useSyncView(db: PoeDb = getDb(), scheduler: SyncScheduler = getAppSync()): SyncView | null {
  const live = useLiveQuery(
    async () => ({
      state: await readSyncState(db),
      pending: await db.outbox.count(),
      openConflicts: await db.syncConflicts.filter((c) => c.resolvedAt === null).count(),
      nowMs: Date.now(),
    }),
    `sync:${db.name}`,
  );
  const { running } = useSyncExternalStore(scheduler.subscribe, scheduler.getStatus);
  if (live.status !== 'ready') return null;
  return syncView({ ...live.value, running });
}


import { useSyncExternalStore } from 'react';
import { getAppSync } from '../app/sync.ts';
import { getDb, type PoeDb } from '../storage/db.ts';
import type { SyncConflict } from '../storage/schema/sync.ts';
import { readSyncState } from '../storage/sync/engine.ts';
import type { SyncScheduler } from '../storage/sync/scheduler.ts';
import { syncView, type SyncView } from '../storage/sync/status.ts';
import { useNowMs } from './useNow.ts';
import { useLiveQuery, type LiveResult } from './useLiveQuery.ts';

/** Sync state, pending changes and open conflicts, kept live; null while loading. */
export function useSyncView(db: PoeDb = getDb(), scheduler: SyncScheduler = getAppSync()): SyncView | null {
  const live = useLiveQuery(
    async () => ({
      state: await readSyncState(db),
      outbox: await db.outbox.toArray(),
      openConflicts: await db.syncConflicts.filter((c) => c.resolvedAt === null).count(),
    }),
    `sync:${db.name}`,
  );
  const { running } = useSyncExternalStore(scheduler.subscribe, scheduler.getStatus);
  const nowMs = useNowMs();
  if (live.status !== 'ready') return null;
  return syncView({ ...live.value, running, nowMs });
}


/** Conflicts not yet resolved, newest first. */
export function useOpenConflicts(db: PoeDb = getDb()): LiveResult<SyncConflict[]> {
  return useLiveQuery(
    async () => (await db.syncConflicts.filter((c) => c.resolvedAt === null).toArray()).sort((a, b) => b.detectedAt - a.detectedAt),
    `conflicts:${db.name}`,
  );
}

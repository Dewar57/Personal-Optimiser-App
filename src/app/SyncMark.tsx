import { useSyncView } from '../hooks/useSync.ts';
import type { PoeDb } from '../storage/db.ts';
import type { SyncScheduler } from '../storage/sync/scheduler.ts';

/** The sync state beside the Settings tab: synced / pending / offline / error / needs an update; nothing when sync is off. */
export function SyncMark({ db, scheduler }: { db?: PoeDb; scheduler?: SyncScheduler }) {
  const view = useSyncView(db, scheduler);
  if (view === null || view.kind === 'off') return null;
  return <small data-sync={view.kind}> · {view.mark}</small>;
}

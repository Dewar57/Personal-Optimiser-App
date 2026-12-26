import { useSyncView } from '../hooks/useSync.ts';
import type { PoeDb } from '../storage/db.ts';
import type { SyncScheduler } from '../storage/sync/scheduler.ts';
import { syncLine } from '../storage/sync/status.ts';
import { getAppSync } from './sync.ts';

/** The sync state under the title of a tab (`g-10`), as one button; nothing when sync is off. */
export function SyncLine({ db, scheduler = getAppSync() }: { db?: PoeDb; scheduler?: SyncScheduler }) {
  const view = useSyncView(db, scheduler);
  const line = view === null ? null : syncLine(view);
  if (line === null) return null;
  if (line.tap === 'open') {
    return (
      <a className="sync-line" href="#/settings/sync">
        {line.text}
      </a>
    );
  }
  const running = line.tap === 'none';
  return (
    <button
      type="button"
      className="sync-line"
      // Not `disabled`: the focus would be lost with every sync.
      aria-disabled={running}
      onClick={() => {
        if (!running) void scheduler.request();
      }}
    >
      {running && <span className="spinner" aria-hidden="true" />}
      {line.text}
    </button>
  );
}

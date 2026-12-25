// The app's sync (M3s plan §4): one scheduler for the app's database, started
// once in main.tsx. It syncs on start, when the app becomes visible, focused
// or online, 5 s after local writes and every 15 min; signed out, each sync is a no-op.
import { liveQuery } from 'dexie';
import { getDb, type PoeDb } from '../storage/db.ts';
import { syncNow, type SyncDeps } from '../storage/sync/engine.ts';
import { SyncScheduler, type Timers } from '../storage/sync/scheduler.ts';

const browserTimers: Timers = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (handle) => {
    globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>);
  },
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval: (handle) => {
    globalThis.clearInterval(handle as ReturnType<typeof setInterval>);
  },
};

const isVisible = (): boolean => typeof document === 'undefined' || document.visibilityState === 'visible';

export function createSync(db: PoeDb, deps: SyncDeps, timers: Timers = browserTimers): SyncScheduler {
  return new SyncScheduler({ run: () => syncNow(db, deps), timers, isVisible });
}

let appSync: SyncScheduler | undefined;

/** The scheduler for the app's database. Tests make their own with createSync. */
export function getAppSync(): SyncScheduler {
  appSync ??= createSync(getDb(), { fetchFn: (...args) => fetch(...args) });
  return appSync;
}

/**
 * Calls `onChange` after a local write: when the outbox gains a row or a
 * row's stamp changes. A sync removing rows is no local write.
 */
export function watchLocalWrites(db: PoeDb, onChange: () => void): () => void {
  let seen: Map<string, number> | null = null;
  const subscription = liveQuery(() => db.outbox.toArray()).subscribe({
    next: (rows) => {
      const previous = seen;
      seen = new Map(rows.map((r) => [`${r.table}/${r.key}`, r.updatedAt]));
      if (previous !== null && rows.some((r) => previous.get(`${r.table}/${r.key}`) !== r.updatedAt)) onChange();
    },
  });
  return () => {
    subscription.unsubscribe();
  };
}

/** Starts the app's sync triggers. Returns a function that stops them. */
export function startSync(db: PoeDb, scheduler: SyncScheduler): () => void {
  const wake = () => {
    if (isVisible()) scheduler.wake();
  };
  document.addEventListener('visibilitychange', wake);
  // Another window on a desktop: this one stays visible, only the focus changes.
  window.addEventListener('focus', wake);
  window.addEventListener('online', wake);
  const stopWatching = watchLocalWrites(db, () => {
    scheduler.localChange();
  });
  scheduler.start();
  return () => {
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('focus', wake);
    window.removeEventListener('online', wake);
    stopWatching();
    scheduler.stop();
  };
}

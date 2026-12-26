// What the tab bar's sync mark and the page Settings → Sync show
// (M3s plan §5): synced / pending / offline / error / needs an update, from the
// stored sync state, the outbox and whether a sync is running.
import type { OutboxItem, SyncState } from '../schema/sync.ts';
import { OFFLINE_TEXT, SIGN_IN_AGAIN_TEXT, type SyncOutcome } from './engine.ts';

export const STALE_AFTER_DAYS = 7;
const MS_PER_DAY = 86_400_000;

export type SyncMarkKind = 'off' | 'syncing' | 'synced' | 'pending' | 'offline' | 'error' | 'outdated';

export interface SyncView {
  kind: SyncMarkKind;
  /** Short text for the tab bar; '' when sync is off. */
  mark: string;
  /** The server and account last signed in to, if any. */
  serverUrl: string | null;
  email: string | null;
  signedIn: boolean;
  /** Was signed in, and the sign-in expired: the password is needed again. */
  signInAgain: boolean;
  pending: number;
  openConflicts: number;
  /** Server records this app cannot read: they need a newer version of it (`y-2`). */
  unread: number;
  /** Waiting changes of such records: the server keeps its version, so they wait for the update too. */
  pendingUnread: number;
  lastSyncAt: number | null;
  /** Whole days since the last successful sync, if there was one. */
  daysSinceSync: number | null;
  /** Signed in, and the last successful sync is more than 7 days old. */
  stale: boolean;
  error: string | null;
}

export interface SyncViewInput {
  state: SyncState | null;
  /** The changes waiting to be sent. */
  outbox: readonly Pick<OutboxItem, 'table' | 'key'>[];
  openConflicts: number;
  running: boolean;
  nowMs: number;
}

export function syncView({ state, outbox, openConflicts, running, nowMs }: SyncViewInput): SyncView {
  const signedIn = state !== null && state.serverUrl !== null && state.userId !== null && state.token !== null;
  const signInAgain = !signedIn && state !== null && state.userId !== null && state.lastError === SIGN_IN_AGAIN_TEXT;
  const error = signedIn || signInAgain ? state.lastError : null;
  const lastSyncAt = state?.lastSyncAt ?? null;
  const daysSinceSync = lastSyncAt === null ? null : Math.floor((nowMs - lastSyncAt) / MS_PER_DAY);

  const pending = outbox.length;
  const unreadRecords = signedIn ? state.unread : [];
  const unread = unreadRecords.length;
  const pendingUnread = outbox.filter((o) => unreadRecords.some((u) => u.table === o.table && u.key === o.key)).length;

  let kind: SyncMarkKind;
  if (!signedIn && !signInAgain) kind = 'off';
  else if (running && signedIn) kind = 'syncing';
  else if (error === OFFLINE_TEXT) kind = 'offline';
  else if (error !== null) kind = 'error';
  else if (unread > 0) kind = 'outdated';
  else if (pending > 0) kind = 'pending';
  else kind = 'synced';

  const mark: Record<SyncMarkKind, string> = {
    off: '',
    syncing: 'syncing…',
    synced: 'synced',
    pending: `${String(pending)} pending`,
    offline: 'offline',
    error: signInAgain ? 'sign in again' : 'sync error',
    outdated: 'needs an update',
  };
  return {
    kind,
    mark: mark[kind],
    serverUrl: state?.serverUrl ?? null,
    email: state?.email ?? null,
    signedIn,
    signInAgain,
    pending,
    openConflicts,
    unread,
    pendingUnread,
    lastSyncAt,
    daysSinceSync,
    stale: signedIn && daysSinceSync !== null && daysSinceSync > STALE_AFTER_DAYS,
    error,
  };
}

const plural = (n: number, word: string) => `${String(n)} ${word}${n === 1 ? '' : 's'}`;

/** The value of the row Sync in Settings. Conflicts wait for the owner, so they show once nothing keeps sync from working. */
export function syncRowText({ kind, mark, openConflicts }: SyncView): string {
  if (openConflicts > 0 && (kind === 'off' || kind === 'synced')) return plural(openConflicts, 'conflict');
  return kind === 'off' ? 'off' : mark;
}

/** "3 records need a newer app". */
export const unreadText = (n: number): string => `${plural(n, 'record')} ${n === 1 ? 'needs' : 'need'} a newer app`;

/** A finished sync in plain words, for Settings → Sync. */
export function outcomeText(outcome: SyncOutcome): string {
  switch (outcome.status) {
    case 'ok': {
      const parts = [`received ${plural(outcome.pulled, 'change')}`, `sent ${plural(outcome.pushed, 'change')}`];
      if (outcome.conflicts > 0) parts.push(`${plural(outcome.conflicts, 'new conflict')} to look at`);
      // Never plainly "synced" while records are missing here.
      const done = outcome.unread > 0 ? 'Synced only in part' : 'Synced';
      const missing = outcome.unread > 0 ? [`${unreadText(outcome.unread)}.`] : [];
      return [`${done}: ${parts.join(', ')}.`, ...missing, ...outcome.problems].join(' ');
    }
    case 'signedOut':
      return 'Not signed in.';
    case 'authExpired':
      return SIGN_IN_AGAIN_TEXT;
    case 'offline':
    case 'error':
      return outcome.message;
  }
}

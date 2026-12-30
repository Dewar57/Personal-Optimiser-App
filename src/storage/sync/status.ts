// What the sync line under a title, the row Sync in Settings and its page show
// (M3s plan §5): synced / pending / offline / error / needs an update, from the
// stored sync state, the outbox and whether a sync is running.
import type { OutboxItem, SyncState } from '../schema/sync.ts';
import { OFFLINE_TEXT, SIGN_IN_AGAIN_TEXT, type SyncOutcome } from './engine.ts';

export const STALE_AFTER_DAYS = 7;
const MS_PER_DAY = 86_400_000;

export type SyncMarkKind = 'off' | 'syncing' | 'synced' | 'pending' | 'offline' | 'error' | 'outdated';

export interface SyncView {
  kind: SyncMarkKind;
  /** The server and account last signed in to, if any. */
  serverUrl: string | null;
  email: string | null;
  signedIn: boolean;
  /** Was signed in, and the sign-in expired: the password is needed again. */
  signInAgain: boolean;
  /** Holds made-up data, so sync cannot be set up here (roadmap `x-19`). */
  madeUp: boolean;
  pending: number;
  openConflicts: number;
  /** Server records this app cannot read: they need a newer version of it (`y-2`). */
  unread: number;
  /** Waiting changes of such records: the server keeps its version, so they wait for the update too. */
  pendingUnread: number;
  lastSyncAt: number | null;
  /** "2 min ago": when the last successful sync was, if there was one. */
  lastSyncAgo: string | null;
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

/** "just now", "2 min ago", "3 h ago", "2 days ago". A clock that was set back gives "just now". */
export function agoText(thenMs: number, nowMs: number): string {
  const minutes = Math.floor((nowMs - thenMs) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${String(minutes)} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${String(hours)} h ago` : `${plural(Math.floor(hours / 24), 'day')} ago`;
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

  return {
    kind,
    serverUrl: state?.serverUrl ?? null,
    email: state?.email ?? null,
    signedIn,
    signInAgain,
    madeUp: state?.madeUp === true,
    pending,
    openConflicts,
    unread,
    pendingUnread,
    lastSyncAt,
    lastSyncAgo: lastSyncAt === null ? null : agoText(lastSyncAt, nowMs),
    daysSinceSync,
    stale: signedIn && daysSinceSync !== null && daysSinceSync > STALE_AFTER_DAYS,
    error,
  };
}

const plural = (n: number, word: string) => `${String(n)} ${word}${n === 1 ? '' : 's'}`;

/** An error in a few words; Settings → Sync has all of it. */
function shortReason(error: string | null): string {
  const http = /HTTP \d+/.exec(error ?? '')?.[0];
  if (http !== undefined) return `sync failed: ${http}`;
  const first = (error ?? '').split('. ')[0] ?? '';
  return `sync failed: ${first.length > 48 ? `${first.slice(0, 47)}…` : first}`;
}

export interface SyncLine {
  text: string;
  /** What a tap does: a sync, nothing while one runs, or it opens Settings → Sync, where only the owner can go on. */
  tap: 'sync' | 'none' | 'open';
}

/** The line under the title of a tab (`g-10`); null when sync is off. Conflicts show once nothing keeps sync from working. */
export function syncLine(view: SyncView): SyncLine | null {
  const { kind, pending, openConflicts, lastSyncAgo } = view;
  const waiting = `${plural(pending, 'change')} waiting`;
  const withWaiting = (reason: string) => (pending > 0 ? `${reason} · ${waiting}` : reason);
  switch (kind) {
    case 'off':
      return null;
    case 'syncing':
      return { text: 'syncing…', tap: 'none' };
    case 'offline':
      return { text: withWaiting('server not reached'), tap: 'sync' };
    case 'error':
      if (view.signInAgain) return { text: 'sign in again', tap: 'open' };
      return { text: withWaiting(shortReason(view.error)), tap: 'sync' };
    case 'outdated':
      return { text: 'needs an update', tap: 'open' };
    case 'pending':
      return { text: waiting, tap: 'sync' };
    case 'synced':
      if (openConflicts > 0) return { text: plural(openConflicts, 'conflict'), tap: 'open' };
      return { text: lastSyncAgo === null ? 'not synced yet' : `synced ${lastSyncAgo}`, tap: 'sync' };
  }
}

/** The value of the row Sync in Settings: the same words, and only the time when all is well. */
export function syncRowText(view: SyncView): string {
  const { kind, openConflicts, lastSyncAgo } = view;
  if (kind === 'off') return openConflicts > 0 ? plural(openConflicts, 'conflict') : 'off';
  if (kind === 'synced' && openConflicts === 0 && lastSyncAgo !== null) return lastSyncAgo;
  return syncLine(view)?.text ?? '';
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

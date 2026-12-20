// What the tab bar's sync mark and the Data screen's Sync section show
// (M3s plan §5): synced / pending / offline / error, from the stored sync
// state, the outbox and whether a sync is running.
import type { SyncState } from '../schema/sync.ts';
import { OFFLINE_TEXT, SIGN_IN_AGAIN_TEXT, type SyncOutcome } from './engine.ts';

export const STALE_AFTER_DAYS = 7;
const MS_PER_DAY = 86_400_000;

export type SyncMarkKind = 'off' | 'syncing' | 'synced' | 'pending' | 'offline' | 'error';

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
  lastSyncAt: number | null;
  /** Whole days since the last successful sync, if there was one. */
  daysSinceSync: number | null;
  /** Signed in, and the last successful sync is more than 7 days old. */
  stale: boolean;
  error: string | null;
}

export interface SyncViewInput {
  state: SyncState | null;
  pending: number;
  openConflicts: number;
  running: boolean;
  nowMs: number;
}

export function syncView({ state, pending, openConflicts, running, nowMs }: SyncViewInput): SyncView {
  const signedIn = state !== null && state.serverUrl !== null && state.userId !== null && state.token !== null;
  const signInAgain = !signedIn && state !== null && state.userId !== null && state.lastError === SIGN_IN_AGAIN_TEXT;
  const error = signedIn || signInAgain ? state.lastError : null;
  const lastSyncAt = state?.lastSyncAt ?? null;
  const daysSinceSync = lastSyncAt === null ? null : Math.floor((nowMs - lastSyncAt) / MS_PER_DAY);

  let kind: SyncMarkKind;
  if (!signedIn && !signInAgain) kind = 'off';
  else if (running && signedIn) kind = 'syncing';
  else if (error === OFFLINE_TEXT) kind = 'offline';
  else if (error !== null) kind = 'error';
  else if (pending > 0) kind = 'pending';
  else kind = 'synced';

  const mark: Record<SyncMarkKind, string> = {
    off: '',
    syncing: 'syncing…',
    synced: 'synced',
    pending: `${String(pending)} pending`,
    offline: 'offline',
    error: signInAgain ? 'sign in again' : 'sync error',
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
    lastSyncAt,
    daysSinceSync,
    stale: signedIn && daysSinceSync !== null && daysSinceSync > STALE_AFTER_DAYS,
    error,
  };
}

const plural = (n: number, word: string) => `${String(n)} ${word}${n === 1 ? '' : 's'}`;

/** A finished sync in plain words, for the Data screen. */
export function outcomeText(outcome: SyncOutcome): string {
  switch (outcome.status) {
    case 'ok': {
      const parts = [`received ${plural(outcome.pulled, 'change')}`, `sent ${plural(outcome.pushed, 'change')}`];
      if (outcome.conflicts > 0) parts.push(`${plural(outcome.conflicts, 'new conflict')} to look at`);
      return [`Synced: ${parts.join(', ')}.`, ...outcome.problems].join(' ');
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

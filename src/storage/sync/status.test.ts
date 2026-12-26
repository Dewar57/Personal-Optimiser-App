import { describe, expect, it } from 'vitest';
import type { SyncState } from '../schema/sync.ts';
import { initialSyncState } from './capture.ts';
import { OFFLINE_TEXT, SIGN_IN_AGAIN_TEXT } from './engine.ts';
import { outcomeText, syncRowText, syncView } from './status.ts';

const NOW = Date.UTC(2026, 11, 19, 12, 0, 0);
const DAY = 86_400_000;

const signedIn = (patch: Partial<SyncState> = {}): SyncState => ({
  ...initialSyncState('dev-a'),
  serverUrl: 'https://pi.example.ts.net',
  userId: 'user00000000001',
  email: 'kuba@example.com',
  token: 'token',
  lastSyncAt: NOW - DAY,
  ...patch,
});

const waiting = (n: number) => Array.from({ length: n }, (_, i) => ({ table: 'workouts' as const, key: `w${String(i)}` }));

const view = (state: SyncState | null, extra: { pending?: number; running?: boolean } = {}) =>
  syncView({ state, outbox: waiting(extra.pending ?? 0), openConflicts: 0, running: extra.running ?? false, nowMs: NOW });

describe('syncView', () => {
  it('shows nothing until signed in, or after signing out', () => {
    expect(view(null)).toMatchObject({ kind: 'off', mark: '', signedIn: false });
    expect(view(initialSyncState('dev-a'), { pending: 3 })).toMatchObject({ kind: 'off', mark: '' });
    expect(view(signedIn({ token: null }))).toMatchObject({ kind: 'off', signInAgain: false });
  });

  it('synced, pending, syncing', () => {
    expect(view(signedIn())).toMatchObject({ kind: 'synced', mark: 'synced', daysSinceSync: 1, stale: false });
    expect(view(signedIn(), { pending: 3 })).toMatchObject({ kind: 'pending', mark: '3 pending' });
    expect(view(signedIn(), { pending: 3, running: true })).toMatchObject({ kind: 'syncing', mark: 'syncing…' });
  });

  it('offline and errors in plain words', () => {
    expect(view(signedIn({ lastError: OFFLINE_TEXT }), { pending: 2 })).toMatchObject({ kind: 'offline', mark: 'offline', error: OFFLINE_TEXT });
    expect(view(signedIn({ lastError: 'The server refused …' }))).toMatchObject({ kind: 'error', mark: 'sync error' });
    expect(view(signedIn({ token: null, lastError: SIGN_IN_AGAIN_TEXT }))).toMatchObject({
      kind: 'error',
      mark: 'sign in again',
      signedIn: false,
      signInAgain: true,
    });
  });

  it('never says synced while records need a newer app, and says which changes wait for the same reason', () => {
    const unread = [
      { id: 'a', table: 'workouts', key: 'w1' },
      { id: 'b', table: 'climbs', key: 'c1' },
    ];
    const state = signedIn({ unread, skippedAtSchema: 11 });
    expect(view(state)).toMatchObject({ kind: 'outdated', mark: 'needs an update', unread: 2, pendingUnread: 0 });
    // w0, w1 and w2 wait; only w1 is such a record.
    expect(view(state, { pending: 3 })).toMatchObject({ kind: 'outdated', pending: 3, pendingUnread: 1 });
    expect(view({ ...state, lastError: OFFLINE_TEXT })).toMatchObject({ kind: 'offline', unread: 2 });
    expect(view({ ...state, token: null })).toMatchObject({ kind: 'off', unread: 0 });
  });

  it('warns once the last successful sync is more than 7 days old', () => {
    expect(view(signedIn({ lastSyncAt: NOW - 7 * DAY })).stale).toBe(false);
    expect(view(signedIn({ lastSyncAt: NOW - 8 * DAY }))).toMatchObject({ stale: true, daysSinceSync: 8 });
    expect(view(signedIn({ lastSyncAt: null })).stale).toBe(false);
  });
});

describe('syncRowText', () => {
  const row = (state: SyncState | null, openConflicts: number, pending = 0) =>
    syncRowText({ ...view(state, { pending }), openConflicts });

  it('shows the state, and open conflicts once nothing keeps sync from working', () => {
    expect(row(null, 0)).toBe('off');
    expect(row(null, 1)).toBe('1 conflict');
    expect(row(signedIn(), 0)).toBe('synced');
    expect(row(signedIn(), 2)).toBe('2 conflicts');
    expect(row(signedIn(), 2, 3)).toBe('3 pending');
    expect(row(signedIn({ lastError: OFFLINE_TEXT }), 2)).toBe('offline');
  });
});

describe('outcomeText', () => {
  it('says what a sync did, in plain words', () => {
    expect(outcomeText({ status: 'ok', pulled: 1, pushed: 3, conflicts: 0, unread: 0, problems: [] })).toBe('Synced: received 1 change, sent 3 changes.');
    expect(outcomeText({ status: 'ok', pulled: 0, pushed: 0, conflicts: 2, unread: 0, problems: ['1 record … skipped.'] })).toBe(
      'Synced: received 0 changes, sent 0 changes, 2 new conflicts to look at. 1 record … skipped.',
    );
    expect(outcomeText({ status: 'ok', pulled: 1, pushed: 0, conflicts: 0, unread: 3, problems: [] })).toBe(
      'Synced only in part: received 1 change, sent 0 changes. 3 records need a newer app.',
    );
    expect(outcomeText({ status: 'offline', message: OFFLINE_TEXT })).toBe(OFFLINE_TEXT);
    expect(outcomeText({ status: 'authExpired' })).toBe(SIGN_IN_AGAIN_TEXT);
  });
});

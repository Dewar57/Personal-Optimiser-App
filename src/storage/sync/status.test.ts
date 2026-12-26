import { describe, expect, it } from 'vitest';
import type { SyncState } from '../schema/sync.ts';
import { initialSyncState } from './capture.ts';
import { OFFLINE_TEXT, SIGN_IN_AGAIN_TEXT } from './engine.ts';
import { agoText, outcomeText, syncLine, syncRowText, syncView } from './status.ts';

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
    expect(view(null)).toMatchObject({ kind: 'off', signedIn: false });
    expect(view(initialSyncState('dev-a'), { pending: 3 })).toMatchObject({ kind: 'off' });
    expect(view(signedIn({ token: null }))).toMatchObject({ kind: 'off', signInAgain: false });
  });

  it('synced, pending, syncing', () => {
    expect(view(signedIn())).toMatchObject({ kind: 'synced', daysSinceSync: 1, stale: false });
    expect(view(signedIn(), { pending: 3 })).toMatchObject({ kind: 'pending' });
    expect(view(signedIn(), { pending: 3, running: true })).toMatchObject({ kind: 'syncing' });
  });

  it('offline and errors in plain words', () => {
    expect(view(signedIn({ lastError: OFFLINE_TEXT }), { pending: 2 })).toMatchObject({ kind: 'offline', error: OFFLINE_TEXT });
    expect(view(signedIn({ lastError: 'The server refused …' }))).toMatchObject({ kind: 'error' });
    expect(view(signedIn({ token: null, lastError: SIGN_IN_AGAIN_TEXT }))).toMatchObject({
      kind: 'error',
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
    expect(view(state)).toMatchObject({ kind: 'outdated', unread: 2, pendingUnread: 0 });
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

describe('agoText', () => {
  const MIN = 60_000;
  it.each([
    [0, 'just now'],
    [59_999, 'just now'],
    [MIN, '1 min ago'],
    [59 * MIN, '59 min ago'],
    [60 * MIN, '1 h ago'],
    [DAY - 1, '23 h ago'],
    [DAY, '1 day ago'],
    [9 * DAY, '9 days ago'],
    // The clock was set back.
    [-5 * MIN, 'just now'],
  ])('%i ms: %s', (ms, text) => {
    expect(agoText(NOW - ms, NOW)).toBe(text);
  });
});

describe('syncLine and the row in Settings', () => {
  const recent = (patch: Partial<SyncState> = {}) => signedIn({ lastSyncAt: NOW - 2 * 60_000, ...patch });
  const unread = [{ id: 'a', table: 'workouts', key: 'w1' }];
  const HTTP = 'Pull: HTTP 500 (Something went wrong while processing your request.)';

  it.each<[string, SyncState | null, { pending?: number; running?: boolean; conflicts?: number }, string | null, string | null, string]>([
    // state, stored state, extra, the line, what a tap does, the row
    ['off', null, {}, null, null, 'off'],
    ['off, with a conflict', null, { conflicts: 1 }, null, null, '1 conflict'],
    ['synced', recent(), {}, 'synced 2 min ago', 'sync', '2 min ago'],
    ['never synced', recent({ lastSyncAt: null }), {}, 'not synced yet', 'sync', 'not synced yet'],
    ['running', recent(), { running: true, pending: 3 }, 'syncing…', 'none', 'syncing…'],
    ['one change', recent(), { pending: 1 }, '1 change waiting', 'sync', '1 change waiting'],
    ['changes before conflicts', recent(), { pending: 3, conflicts: 2 }, '3 changes waiting', 'sync', '3 changes waiting'],
    ['offline', recent({ lastError: OFFLINE_TEXT }), {}, 'server not reached', 'sync', 'server not reached'],
    ['offline, changes', recent({ lastError: OFFLINE_TEXT }), { pending: 3 }, 'server not reached · 3 changes waiting', 'sync', 'server not reached · 3 changes waiting'],
    ['server error', recent({ lastError: HTTP }), { pending: 1 }, 'sync failed: HTTP 500 · 1 change waiting', 'sync', 'sync failed: HTTP 500 · 1 change waiting'],
    ['other error', recent({ lastError: 'Storage is full. Free some space.' }), {}, 'sync failed: Storage is full', 'sync', 'sync failed: Storage is full'],
    ['sign in again', recent({ token: null, lastError: SIGN_IN_AGAIN_TEXT }), { pending: 3 }, 'sign in again', 'open', 'sign in again'],
    ['newer app needed', recent({ unread, skippedAtSchema: 11 }), { pending: 3 }, 'needs an update', 'open', 'needs an update'],
    ['conflicts', recent(), { conflicts: 2 }, '2 conflicts', 'open', '2 conflicts'],
  ])('%s', (_, state, { conflicts = 0, ...extra }, text, tap, row) => {
    const shown = { ...view(state, extra), openConflicts: conflicts };
    expect(syncLine(shown)).toEqual(text === null ? null : { text, tap });
    expect(syncRowText(shown)).toBe(row);
  });

  it('cuts a long reason', () => {
    expect(syncLine(view(signedIn({ lastError: 'x'.repeat(300) })))?.text).toBe(`sync failed: ${'x'.repeat(47)}…`);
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

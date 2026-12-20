import { describe, expect, it } from 'vitest';
import {
  initialSyncState,
  OutboxItemSchema,
  RemoteRecordSchema,
  SyncConflictSchema,
  SyncMetaSchema,
  SyncStateSchema,
  type SyncConflict,
  type SyncMeta,
  type SyncState,
} from './sync.ts';

const deviceId = '7f1c2a9e-4b3d-4c5e-8f60-1a2b3c4d5e6f';

const meta: SyncMeta = { table: 'dayLogs', key: '2026-12-18', updatedAt: 1_766_000_000_000, deviceId, deleted: false };

const conflict: SyncConflict = {
  id: '00000000-0000-4000-8000-000000000001',
  table: 'exercises',
  key: 'b3f0',
  local: { id: 'b3f0', name: 'Cable fly' },
  remote: null,
  resolvedAt: null,
  reason: 'nameClash',
};

const state: SyncState = {
  id: 'sync',
  serverUrl: 'https://pi-home.tail1234.ts.net',
  deviceId,
  token: null,
  pullCursor: null,
  lastSyncAt: null,
  lastError: null,
  clock: 0,
};

describe('SyncMetaSchema', () => {
  it('accepts a record and a tombstone, including the pre-sync clock 0', () => {
    expect(SyncMetaSchema.safeParse(meta).success).toBe(true);
    expect(SyncMetaSchema.safeParse({ ...meta, table: 'settings', key: 'hevyNames' }).success).toBe(true);
    expect(SyncMetaSchema.safeParse({ ...meta, updatedAt: 0, deleted: true }).success).toBe(true);
  });

  it('rejects unsynced tables, bad keys, clocks and device ids', () => {
    for (const bad of [
      { ...meta, table: 'drafts' },
      { ...meta, table: 'syncMeta' },
      { ...meta, key: '' },
      { ...meta, key: 'Has Space' },
      { ...meta, updatedAt: -1 },
      { ...meta, updatedAt: 1.5 },
      { ...meta, deviceId: 'phone' },
      { ...meta, extra: 1 },
    ]) {
      expect(SyncMetaSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe('OutboxItemSchema', () => {
  it('accepts one change per record and nothing else', () => {
    expect(OutboxItemSchema.safeParse({ table: 'settings', key: 'energy', updatedAt: 3 }).success).toBe(true);
    expect(OutboxItemSchema.safeParse({ table: 'settings', key: 'energy' }).success).toBe(false);
    expect(OutboxItemSchema.safeParse({ table: 'settings', key: 'energy', updatedAt: 3, deviceId }).success).toBe(false);
  });

  it('carries the server version the change replaced, null, or none (rows captured before commit 5)', () => {
    const row = { table: 'settings', key: 'energy', updatedAt: 3 };
    expect(OutboxItemSchema.safeParse({ ...row, base: { updatedAt: 2, deviceId } }).success).toBe(true);
    expect(OutboxItemSchema.safeParse({ ...row, base: null }).success).toBe(true);
    expect(OutboxItemSchema.safeParse({ ...row, base: { updatedAt: 2 } }).success).toBe(false);
    expect(OutboxItemSchema.safeParse({ ...row, base: { updatedAt: 2, deviceId: 'phone' } }).success).toBe(false);
  });
});

describe('RemoteRecordSchema', () => {
  const remote = { table: 'dayLogs', key: '2026-12-18', data: { date: '2026-12-18' }, updatedAt: 5, deviceId, deleted: false };

  it('accepts any table name, so a newer app version’s table can be reported', () => {
    expect(RemoteRecordSchema.safeParse(remote).success).toBe(true);
    expect(RemoteRecordSchema.safeParse({ ...remote, table: 'foodLogs' }).success).toBe(true);
    expect(RemoteRecordSchema.safeParse({ ...remote, data: null, deleted: true }).success).toBe(true);
  });

  it('rejects a bad envelope', () => {
    for (const bad of [
      { ...remote, table: '' },
      { ...remote, key: 'a b' },
      { ...remote, updatedAt: -1 },
      { ...remote, deviceId: 'phone' },
      { ...remote, deleted: 'no' },
      { ...remote, updated: '2026-12-18 08:00:00Z' },
    ]) {
      expect(RemoteRecordSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe('SyncConflictSchema', () => {
  it('keeps both sides, null for a deleted side', () => {
    expect(SyncConflictSchema.safeParse(conflict).success).toBe(true);
    expect(SyncConflictSchema.safeParse({ ...conflict, local: null, remote: { id: 'b3f0' }, resolvedAt: 9 }).success).toBe(true);
  });

  it('requires both sides to be present and a known reason', () => {
    const noLocal: Partial<SyncConflict> = { ...conflict };
    delete noLocal.local;
    expect(SyncConflictSchema.safeParse(noLocal).success).toBe(false);
    expect(SyncConflictSchema.safeParse({ ...conflict, reason: 'other' }).success).toBe(false);
  });
});

describe('SyncStateSchema', () => {
  it('accepts a signed-out device and a signed-in one', () => {
    expect(SyncStateSchema.safeParse({ ...state, serverUrl: null }).success).toBe(true);
    expect(
      SyncStateSchema.safeParse({
        ...state,
        token: 'tok',
        pullCursor: '2026-12-19 10:00:00.000Z',
        lastSyncAt: 1_766_000_000_000,
        lastError: 'Sign in again',
        clock: 1_766_000_000_001,
      }).success,
    ).toBe(true);
  });

  it('accepts http(s) server URLs only, and has no password field', () => {
    expect(SyncStateSchema.safeParse({ ...state, serverUrl: 'http://127.0.0.1:8090' }).success).toBe(true);
    expect(SyncStateSchema.safeParse({ ...state, serverUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(SyncStateSchema.safeParse({ ...state, serverUrl: 'pi-home' }).success).toBe(false);
    expect(SyncStateSchema.safeParse({ ...state, password: 'secret' }).success).toBe(false);
    expect(SyncStateSchema.safeParse({ ...state, id: 'other' }).success).toBe(false);
  });
});

describe('initialSyncState', () => {
  it('is a valid state with only the device id set and clock 0', () => {
    expect(initialSyncState(deviceId)).toEqual({ ...state, serverUrl: null });
    expect(() => initialSyncState('phone')).toThrow();
  });
});

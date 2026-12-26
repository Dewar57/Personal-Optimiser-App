import { describe, expect, it } from 'vitest';
import { isSyncedTable, OutboxItemSchema, SyncConflictSchema, SyncMetaSchema, SyncStateSchema } from './sync.ts';

describe('sync schemas', () => {
  it('accepts meta for synced tables only', () => {
    const meta = { table: 'dayLogs', key: '2026-12-19', updatedAt: 0, deviceId: 'd1', deleted: false };
    expect(SyncMetaSchema.safeParse(meta).success).toBe(true);
    expect(SyncMetaSchema.safeParse({ ...meta, table: 'drafts' }).success).toBe(false);
    expect(SyncMetaSchema.safeParse({ ...meta, updatedAt: -1 }).success).toBe(false);
    expect(OutboxItemSchema.safeParse({ table: 'workouts', key: 'w1', updatedAt: 3, base: null }).success).toBe(true);
    const based = { table: 'workouts', key: 'w1', updatedAt: 3, base: { updatedAt: 2, deviceId: 'd2' } };
    expect(OutboxItemSchema.safeParse(based).success).toBe(true);
  });

  it('keeps deleted sides as null in conflicts', () => {
    const conflict = {
      id: 'c1',
      table: 'exercises',
      key: 'e1',
      local: null,
      remote: { id: 'e1' },
      kept: 'remote',
      reason: 'concurrentEdit',
      detectedAt: 10,
      resolvedAt: null,
    };
    expect(SyncConflictSchema.safeParse(conflict).success).toBe(true);
    expect(SyncConflictSchema.safeParse({ ...conflict, reason: 'other' }).success).toBe(false);
  });

  it('sync state never has a password field', () => {
    const state = {
      id: 'sync',
      deviceId: 'd1',
      serverUrl: null,
      userId: null,
      email: null,
      token: null,
      pullCursor: null,
      lastSyncAt: null,
      lastError: null,
      skippedAtSchema: null,
      unread: [],
      clock: 0,
    };
    expect(SyncStateSchema.safeParse(state).success).toBe(true);
    expect(SyncStateSchema.safeParse({ ...state, password: 'x' }).success).toBe(false);
  });

  it('knows which tables sync', () => {
    expect(['dayLogs', 'settings', 'exercises', 'workouts', 'routines', 'foods', 'foodEntries', 'foodDays'].every(isSyncedTable)).toBe(true);
    expect(['energyGoals', 'bodyMeasurements', 'supplements', 'supplementEntries'].every(isSyncedTable)).toBe(true);
    expect(['drafts', 'syncMeta', 'outbox', 'syncConflicts', 'syncState'].some(isSyncedTable)).toBe(false);
  });
});

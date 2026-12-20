import { describe, expect, it } from 'vitest';
import type { OutboxItem, SyncMeta } from '../schema/sync.ts';
import { compareVersions, nextClock, observeClock, outboxBase } from './clock.ts';

const A = '0b9c3f6e-5a1d-4c2b-9e8f-7a6b5c4d3e2f';
const B = '7f1c2a9e-4b3d-4c5e-8f60-1a2b3c4d5e6f';
const T0 = 1_766_000_000_000;

describe('hybrid clock', () => {
  it('follows the wall clock while it is ahead', () => {
    expect(nextClock(T0, 0)).toBe(T0);
    expect(nextClock(T0 + 500, T0)).toBe(T0 + 500);
    expect(nextClock(T0 + 0.9, 0)).toBe(T0);
  });

  it('is monotonic when the wall clock stalls or steps back', () => {
    let clock = 0;
    const stamps: number[] = [];
    for (const now of [T0, T0, T0 - 60_000, T0 + 1, T0 + 5]) {
      clock = nextClock(now, clock);
      stamps.push(clock);
    }
    expect(stamps).toEqual([T0, T0 + 1, T0 + 2, T0 + 3, T0 + 5]);
  });

  it('rises to remote clocks, so a device that runs behind still beats what it has seen', () => {
    const remote = T0 + 10 * 60_000; // another device, ten minutes ahead
    const clock = observeClock(nextClock(T0, 0), remote);
    expect(clock).toBe(remote);
    expect(observeClock(clock, T0)).toBe(remote);
    const local = nextClock(T0 + 1000, clock);
    expect(local).toBe(remote + 1);
    expect(compareVersions({ updatedAt: local, deviceId: A }, { updatedAt: remote, deviceId: B })).toBeGreaterThan(0);
  });

  it('refuses to leave the safe integer range', () => {
    expect(() => nextClock(0, Number.MAX_SAFE_INTEGER)).toThrow(RangeError);
  });
});

describe('version order', () => {
  it('orders by updatedAt, then by device id', () => {
    expect(compareVersions({ updatedAt: 2, deviceId: A }, { updatedAt: 1, deviceId: B })).toBe(1);
    expect(compareVersions({ updatedAt: 1, deviceId: B }, { updatedAt: 2, deviceId: A })).toBe(-1);
    expect(compareVersions({ updatedAt: 5, deviceId: B }, { updatedAt: 5, deviceId: A })).toBe(1);
    expect(compareVersions({ updatedAt: 5, deviceId: A }, { updatedAt: 5, deviceId: B })).toBe(-1);
    expect(compareVersions({ updatedAt: 5, deviceId: A }, { updatedAt: 5, deviceId: A })).toBe(0);
  });

  it('never lets one pre-sync (clock 0) record beat another', () => {
    expect(compareVersions({ updatedAt: 0, deviceId: B }, { updatedAt: 0, deviceId: A })).toBe(0);
    expect(compareVersions({ updatedAt: 0, deviceId: A }, { updatedAt: 0, deviceId: B })).toBe(0);
    expect(compareVersions({ updatedAt: 1, deviceId: A }, { updatedAt: 0, deviceId: B })).toBe(1);
  });
});

describe('outbox base', () => {
  const meta: SyncMeta = { table: 'dayLogs', key: '2026-12-18', updatedAt: T0, deviceId: B, deleted: false };
  const row: OutboxItem = { table: 'dayLogs', key: '2026-12-18', updatedAt: T0 + 5, base: { updatedAt: T0 - 9, deviceId: A } };

  it('is the meta for a first change, kept by later changes, null for a new record', () => {
    expect(outboxBase(undefined, meta)).toEqual({ updatedAt: T0, deviceId: B });
    expect(outboxBase(row, meta)).toEqual({ updatedAt: T0 - 9, deviceId: A });
    expect(outboxBase(undefined, undefined)).toBeNull();
  });

  it('reads a row captured before commit 5 (no base) as null', () => {
    expect(outboxBase({ table: 'dayLogs', key: '2026-12-18', updatedAt: T0 }, meta)).toBeNull();
  });
});

// Hybrid clock and version order for sync (D28, plan 2026-12-19-m3s-sync §2,
// §4 and §10 commit 5). Pure functions: the wall clock is passed in.
import type { OutboxItem, SyncMeta, SyncVersion } from '../schema/sync.ts';

/**
 * The clock value of a local write: the wall clock, but always above every
 * value this device has written or seen, so a device whose clock runs behind
 * still beats data it has already seen.
 */
export function nextClock(nowMs: number, clock: number): number {
  const next = Math.max(Math.floor(nowMs), clock + 1);
  if (!Number.isSafeInteger(next)) throw new RangeError(`Sync clock out of range: ${next}`);
  return next;
}

/** The clock after seeing a remote write stamped `seenMs`. */
export function observeClock(clock: number, seenMs: number): number {
  return Math.max(clock, seenMs);
}

/**
 * Last-write-wins order: > 0 when `a` beats `b`, < 0 when `b` beats `a`, 0
 * when neither does. Higher `updatedAt` wins; a tie is broken by `deviceId`,
 * except at 0: records from before a device's first sync never beat each
 * other, so the copy already on the server stays (plan §10, commit 5). The
 * server's update rule (commit 6) uses the same order.
 */
export function compareVersions(a: SyncVersion, b: SyncVersion): number {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? 1 : -1;
  if (a.updatedAt === 0 || a.deviceId === b.deviceId) return 0;
  return a.deviceId > b.deviceId ? 1 : -1;
}

export const versionOf = (v: SyncVersion): SyncVersion => ({ updatedAt: v.updatedAt, deviceId: v.deviceId });

/**
 * The base of a new outbox row: an existing row keeps its base (the change is
 * still against the same server version); otherwise the record's meta, which
 * is the version the server holds; null for a record the server never had.
 */
export function outboxBase(existing: OutboxItem | undefined, meta: SyncMeta | undefined): SyncVersion | null {
  if (existing !== undefined) return existing.base ?? null;
  return meta === undefined ? null : versionOf(meta);
}

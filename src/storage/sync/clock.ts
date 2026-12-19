// Hybrid clock for sync stamps (plan `docs/plans/2026-12-19-m3s-sync.md` §2).
// Pure functions; the current time is passed in.

/**
 * The stamp for a new local write: wall time in ms, but always past every
 * stamp this device has seen. A device whose clock runs a few minutes behind
 * still wins over data it has already seen.
 */
export function nextStamp(clock: number, nowMs: number): number {
  return Math.max(Math.floor(nowMs), clock + 1);
}

/** The clock after seeing a remote stamp: it never goes back. */
export function observeStamp(clock: number, remoteUpdatedAt: number): number {
  return Math.max(clock, remoteUpdatedAt);
}

/** A version of a record: when and where it was written. */
export interface Stamp {
  updatedAt: number;
  deviceId: string;
}

/**
 * Orders two versions of the same record: 1 if `a` is newer, -1 if older.
 * 0 means neither wins: the same write (same stamp, same device), or two
 * devices' data from before sync (both stamped 0), where the copy already on
 * the server stays (plan §4). A tie of real stamps goes to the greater device
 * id, so every device and the server pick the same winner.
 */
export function compareStamps(a: Stamp, b: Stamp): -1 | 0 | 1 {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? 1 : -1;
  if (a.deviceId === b.deviceId || a.updatedAt === 0) return 0;
  return a.deviceId > b.deviceId ? 1 : -1;
}

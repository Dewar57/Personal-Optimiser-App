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

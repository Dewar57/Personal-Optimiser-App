// Rest timer (M3c plan §3). Counted from the stored instant ✓ was tapped, so
// it stays right after the screen locks, the tab sleeps or the page reloads.
import type { WorkoutDraft } from '../../storage/schema/strength.ts';

export type Rest = WorkoutDraft['rest'];

/** Whole seconds left; negative once the rest is over (time since zero). */
export function restRemainingSec(rest: NonNullable<Rest>, nowMs: number): number {
  return rest.durationSec - Math.floor((nowMs - rest.startedAtMs) / 1000);
}

/** ±15 s buttons: changes the length, 0–900 s. */
export function adjustRest(rest: NonNullable<Rest>, deltaSec: number): NonNullable<Rest> {
  return { ...rest, durationSec: Math.min(900, Math.max(0, rest.durationSec + deltaSec)) };
}

/** `125` → '2:05'; `-7` → '+0:07' (over by 7 s). */
export function fmtClock(sec: number): string {
  const abs = Math.abs(sec);
  const text = `${String(Math.floor(abs / 60))}:${String(abs % 60).padStart(2, '0')}`;
  return sec < 0 ? `+${text}` : text;
}

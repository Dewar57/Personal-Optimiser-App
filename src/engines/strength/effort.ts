// Effort as reps in reserve (RIR). RPE converts by the RIR-based RPE scale,
// RPE 10 = 0 RIR, 9 = 1, … (zourdos-2016, helms-2016): a convention.
import type { Effort } from '../../types/strength.ts';

/** RIR known exactly, known only as a minimum, or not logged. */
export type RirReading = { kind: 'exact'; rir: number } | { kind: 'atLeast'; rir: number } | { kind: 'unknown' };

/** RPE 6 and below map to "4 or more RIR" (the scale gives 4–6 RIR at RPE 5–6). */
export const RPE_EXACT_MIN = 6.5;
export const RIR_FLOOR_BELOW_RPE_EXACT = 4;

export function rirFromEffort(effort: Effort): RirReading {
  if (effort === null) return { kind: 'unknown' };
  if (effort.kind === 'rir') return { kind: 'exact', rir: effort.value };
  return effort.value >= RPE_EXACT_MIN
    ? { kind: 'exact', rir: 10 - effort.value }
    : { kind: 'atLeast', rir: RIR_FLOOR_BELOW_RPE_EXACT };
}

export type Hardness = 'hard' | 'notHard' | 'unknown';

/** Whether a set counts as hard at `maxRir` (M3b Q1: default 4, a convention with no cited threshold). */
export function hardness(reading: RirReading, maxRir: number): Hardness {
  switch (reading.kind) {
    case 'exact':
      return reading.rir <= maxRir ? 'hard' : 'notHard';
    case 'atLeast':
      return reading.rir > maxRir ? 'notHard' : 'unknown';
    case 'unknown':
      return 'unknown';
  }
}

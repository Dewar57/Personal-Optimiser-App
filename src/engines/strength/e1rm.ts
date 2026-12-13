// Estimated one-repetition maximum, `e1rm-v1` (M3b plan §2; evidence register
// docs/evidence/strength.md). Pure: inputs in, Estimate out.
import type { Confidence, Estimate } from '../../types/quality.ts';
import type { Effort, LoadType, SetType } from '../../types/strength.ts';
import { rirFromEffort } from './effort.ts';

export const E1RM_ALGORITHM_VERSION = 'e1rm-v1';

/** Reps to failure up to which estimates can be moderate (reynolds-2006). */
export const E1RM_MODERATE_MAX_RTF = 10;
/** RIR up to which self-reports are trusted for moderate (halperin-2022). */
export const E1RM_MODERATE_MAX_RIR = 4;
/** Beyond this many reps to failure, no estimate (convention). */
export const E1RM_MAX_RTF = 15;
/** Range half-width for logged RIR, in reps (halperin-2022: mean error ≈ 1 rep). */
export const E1RM_RIR_ERROR_REPS = 1;
/** Range span above a lower bound when RIR is not known, in reps (convention). */
export const E1RM_LOWER_BOUND_SPAN_REPS = 3;

export interface E1rmSetInput {
  type: SetType;
  loadKg: number;
  reps: number;
  effort: Effort;
}

export type E1rmSkipReason = 'warmupOrDrop' | 'loadType' | 'noReps' | 'noLoad' | 'tooManyReps';

export type E1rmResult =
  | { estimate: Estimate<number>; repsToFailure: number; isLowerBound: boolean }
  | { estimate: null; reason: E1rmSkipReason };

/** Epley (1985); exact at a single. */
export const epley = (loadKg: number, repsToFailure: number): number =>
  repsToFailure <= 1 ? loadKg : loadKg * (1 + repsToFailure / 30);

/** Brzycki (1993); exact at a single. */
export const brzycki = (loadKg: number, repsToFailure: number): number =>
  repsToFailure <= 1 ? loadKg : (loadKg * 36) / (37 - repsToFailure);

const both = (loadKg: number, rtf: number): number[] => [epley(loadKg, rtf), brzycki(loadKg, rtf)];
const fmt = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

const CAVEAT = 'Equations validated on bench and leg press only.';

export function estimateE1rm(set: E1rmSetInput, loadType: LoadType): E1rmResult {
  if (set.type !== 'working') return { estimate: null, reason: 'warmupOrDrop' };
  if (loadType !== 'external') return { estimate: null, reason: 'loadType' };
  if (set.reps < 1) return { estimate: null, reason: 'noReps' };
  if (set.loadKg <= 0) return { estimate: null, reason: 'noLoad' };

  const reading = rirFromEffort(set.effort);
  const known = reading.kind === 'exact';
  const rir = reading.kind === 'unknown' ? 0 : reading.rir;
  const rtf = set.reps + rir;
  if (rtf > E1RM_MAX_RTF) return { estimate: null, reason: 'tooManyReps' };

  const value = epley(set.loadKg, rtf);
  let low: number[];
  let high: number[];
  let confidence: Confidence;
  let basis: string;
  if (known) {
    // Cannot have had fewer reps in reserve than none.
    const lowRtf = Math.max(set.reps, rtf - E1RM_RIR_ERROR_REPS);
    const highRtf = rtf + E1RM_RIR_ERROR_REPS;
    low = both(set.loadKg, lowRtf);
    high = both(set.loadKg, highRtf);
    const reasons: string[] = [];
    if (rtf > E1RM_MODERATE_MAX_RTF) reasons.push(`more than ${E1RM_MODERATE_MAX_RTF} reps to failure`);
    if (rir > E1RM_MODERATE_MAX_RIR) reasons.push(`RIR above ${E1RM_MODERATE_MAX_RIR} is hard to judge`);
    confidence = reasons.length === 0 ? 'moderate' : 'low';
    basis =
      `Epley at ${fmt(rtf)} reps to failure (${set.reps} reps + ${fmt(rir)} RIR); ` +
      `range: Epley and Brzycki at ${fmt(lowRtf)}–${fmt(highRtf)} reps. ` +
      (reasons.length > 0 ? `Low: ${reasons.join('; ')}. ` : '') +
      CAVEAT;
  } else {
    low = both(set.loadKg, rtf);
    high = both(set.loadKg, rtf + E1RM_LOWER_BOUND_SPAN_REPS);
    confidence = 'low';
    const why =
      reading.kind === 'unknown'
        ? `${set.reps} reps, RIR not logged`
        : `${set.reps} reps at RPE ${fmt(10 - rir)} or less, so at least ${fmt(rir)} RIR`;
    basis = `Lower bound: ${why}. Epley at ${fmt(rtf)} reps to failure. ${CAVEAT}`;
  }

  return {
    estimate: {
      value,
      range: [Math.min(...low), Math.max(...high)],
      quality: 'estimated',
      confidence,
      algorithmVersion: E1RM_ALGORITHM_VERSION,
      basis,
    },
    repsToFailure: rtf,
    isLowerBound: !known,
  };
}

const RANK: Record<Confidence, number> = { unknown: 0, low: 1, moderate: 2, high: 3 };

/** Orders estimates: higher confidence first, then higher value. */
export function compareE1rm(a: Estimate<number>, b: Estimate<number>): number {
  return RANK[b.confidence] - RANK[a.confidence] || b.value - a.value;
}

/** The best estimate among `sets`: highest confidence, then highest value. */
export function bestE1rm(
  sets: readonly E1rmSetInput[],
  loadType: LoadType,
): { setIndex: number; estimate: Estimate<number>; isLowerBound: boolean } | null {
  let best: { setIndex: number; estimate: Estimate<number>; isLowerBound: boolean } | null = null;
  sets.forEach((set, setIndex) => {
    const r = estimateE1rm(set, loadType);
    if (r.estimate === null) return;
    if (best === null || compareE1rm(r.estimate, best.estimate) < 0) {
      best = { setIndex, estimate: r.estimate, isLowerBound: r.isLowerBound };
    }
  });
  return best;
}

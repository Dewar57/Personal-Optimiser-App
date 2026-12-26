// Estimated one-repetition maximum, `e1rm-v7` (M3b plan §2, review-fixes plan
// §3–4 and §9 F3, F5, F10; decision 53 in docs/roadmap/decisions.md; evidence
// register docs/evidence/strength.md). Pure: inputs in, Estimate out.
// `evidence` comes from the exercise's validation class and is `low` beyond 10
// reps to failure, on the leg press beyond 5; `confidence` from the set alone
// (reps to failure and RIR).
import type { Confidence, Estimate, EvidenceLevel } from '../../types/quality.ts';
import type { Effort, LoadType, SetType } from '../../types/strength.ts';
import { rirFromEffort } from './effort.ts';

export const E1RM_ALGORITHM_VERSION = 'e1rm-v7';

/**
 * Reps to failure up to which evidence and confidence can be moderate
 * (reynolds-2006: no more than 10 reps in linear equations).
 */
export const E1RM_MODERATE_MAX_RTF = 10;
/**
 * Reps to failure up to which evidence can be moderate on the leg press
 * (decision 53). reynolds-2006 tested Epley and Brzycki at 5 reps only; by its
 * averages at 10 reps they run 6–7 % low on the leg press. Evidence only:
 * confidence keeps E1RM_MODERATE_MAX_RTF.
 */
export const E1RM_LEG_PRESS_MODERATE_MAX_RTF = 5;
/**
 * RIR up to which self-reports are trusted for moderate confidence. A
 * convention, informed by halperin-2022 (better accuracy near failure and at
 * ≤ 12 reps); that entry gives no 4-RIR threshold.
 */
export const E1RM_MODERATE_MAX_RIR = 4;
/** Beyond this many reps to failure, no estimate (convention). */
export const E1RM_MAX_RTF = 15;
/** Range half-width for logged RIR, in reps (halperin-2022: mean error ≈ 1 rep; see its register entry). */
export const E1RM_RIR_ERROR_REPS = 1;
/** Range span above a lower bound when RIR is not known, in reps (convention). */
export const E1RM_LOWER_BOUND_SPAN_REPS = 3;

/**
 * Exercises the equations were validated on (reynolds-2006: bench and leg
 * press), by seed id. Strict (review-fixes plan Q1): incline and dumbbell
 * bench are not included, and exercises the owner creates never are.
 */
export const E1RM_VALIDATED_EXERCISE_IDS: ReadonlySet<string> = new Set(['seed-barbell-bench-press', 'seed-leg-press']);

/** Validated exercises held to E1RM_LEG_PRESS_MODERATE_MAX_RTF, by seed id (e1rm-v7). */
export const E1RM_LEG_PRESS_EXERCISE_IDS: ReadonlySet<string> = new Set(['seed-leg-press']);

/** Sentence the basis adds on the leg press above E1RM_LEG_PRESS_MODERATE_MAX_RTF (reynolds-2006). */
export const E1RM_LEG_PRESS_NOTE =
  `Above ${E1RM_LEG_PRESS_MODERATE_MAX_RTF} reps to failure the equations run low on the leg press: ` +
  'on average 6–7 % at 10 reps (our calculation from reynolds-2006, which tested them at 5 reps only).';

/**
 * Exercises the extended basis says the equations tend to underestimate, by
 * seed id (lesuer-1997: every equation underestimated the deadlift). The
 * conventional deadlift only, the lift lesuer-1997 tested; Romanian and other
 * variants are not included. Basis text only (e1rm-v5): value, range, evidence
 * and confidence do not change.
 */
export const E1RM_DEADLIFT_EXERCISE_IDS: ReadonlySet<string> = new Set(['seed-conventional-deadlift']);

/** Whether the basis carries the deadlift note; `deadliftIds` is config (E1RM_DEADLIFT_EXERCISE_IDS). */
export const e1rmDeadliftNote = (exerciseId: string, deadliftIds: ReadonlySet<string>): boolean => deadliftIds.has(exerciseId);

/** Sentence the extended basis adds for E1RM_DEADLIFT_EXERCISE_IDS (lesuer-1997). */
export const E1RM_DEADLIFT_NOTE = 'Equations tend to underestimate deadlift 1RM (lesuer-1997).';

/**
 * Whether the e1RM equations were validated on the exercise or are extended to
 * it; the leg press is validated, but with a lower limit of reps (e1rm-v7).
 */
export type E1rmValidation = 'validated' | 'validatedLegPress' | 'extended';

/**
 * The validation class of an exercise; `validatedIds` (E1RM_VALIDATED_EXERCISE_IDS)
 * and `legPressIds` are config. An exercise outside `validatedIds` is extended.
 */
export const e1rmValidation = (
  exerciseId: string,
  validatedIds: ReadonlySet<string>,
  legPressIds: ReadonlySet<string> = E1RM_LEG_PRESS_EXERCISE_IDS,
): E1rmValidation => {
  if (!validatedIds.has(exerciseId)) return 'extended';
  return legPressIds.has(exerciseId) ? 'validatedLegPress' : 'validated';
};

/**
 * Evidence level of the equations for each class, up to its limit of reps to
 * failure (reynolds-2006 entry, feature-summary.md).
 */
export const E1RM_VALIDATION_EVIDENCE: Record<E1rmValidation, EvidenceLevel> = {
  validated: 'moderate',
  validatedLegPress: 'moderate',
  extended: 'low',
};

const aboveLegPressLimit = (validation: E1rmValidation, repsToFailure: number): boolean =>
  validation === 'validatedLegPress' && repsToFailure > E1RM_LEG_PRESS_MODERATE_MAX_RTF;

/**
 * Evidence of an estimate: the validation class up to E1RM_MODERATE_MAX_RTF
 * reps to failure, `low` beyond, whatever the lift (e1rm-v4); on the leg press
 * `low` already beyond E1RM_LEG_PRESS_MODERATE_MAX_RTF (e1rm-v7).
 */
export const e1rmEvidence = (validation: E1rmValidation, repsToFailure: number): EvidenceLevel =>
  repsToFailure > E1RM_MODERATE_MAX_RTF || aboveLegPressLimit(validation, repsToFailure)
    ? 'low'
    : E1RM_VALIDATION_EVIDENCE[validation];

const VALIDATED_TEXT = 'Equations validated on bench and leg press; this is one of them';
const VALIDATION_TEXT: Record<E1rmValidation, string> = {
  validated: VALIDATED_TEXT,
  validatedLegPress: VALIDATED_TEXT,
  extended: 'Equations validated on bench and leg press; this lift is an extension',
};

const evidenceText = (validation: E1rmValidation, repsToFailure: number, deadliftNote: boolean): string =>
  classText(validation, repsToFailure) +
  (validation === 'extended' && deadliftNote ? ` ${E1RM_DEADLIFT_NOTE}` : '') +
  (aboveLegPressLimit(validation, repsToFailure) ? ` ${E1RM_LEG_PRESS_NOTE}` : '');

const classText = (validation: E1rmValidation, repsToFailure: number): string =>
  repsToFailure > E1RM_MODERATE_MAX_RTF
    ? `${VALIDATION_TEXT[validation]}, but at more than ${E1RM_MODERATE_MAX_RTF} reps to failure ` +
      `(reynolds-2006: no more than ${E1RM_MODERATE_MAX_RTF} reps in linear equations); ` +
      `${E1RM_MODERATE_MAX_RTF + 1}–${E1RM_MAX_RTF} reps to failure are estimated with evidence low.`
    : `${VALIDATION_TEXT[validation]} (evidence ${e1rmEvidence(validation, repsToFailure)}).`;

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

/** Epley (1985); exact at a single. The app's convention for the point value (see the register entry). */
export const epley = (loadKg: number, repsToFailure: number): number =>
  repsToFailure <= 1 ? loadKg : loadKg * (1 + repsToFailure / 30);

/** Brzycki (1993); exact at a single. */
export const brzycki = (loadKg: number, repsToFailure: number): number =>
  repsToFailure <= 1 ? loadKg : (loadKg * 36) / (37 - repsToFailure);

const both = (loadKg: number, rtf: number): number[] => [epley(loadKg, rtf), brzycki(loadKg, rtf)];
const fmt = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

const RANK: Record<Confidence, number> = { unknown: 0, low: 1, moderate: 2, high: 3 };

/**
 * `deadliftNote` (from e1rmDeadliftNote) adds E1RM_DEADLIFT_NOTE to the basis
 * of an extended lift; it changes nothing else.
 */
export function estimateE1rm(set: E1rmSetInput, loadType: LoadType, validation: E1rmValidation, deadliftNote = false): E1rmResult {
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
  /** Confidence from the set alone: reps to failure and RIR. */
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
      `Epley (convention) for the value, at ${fmt(rtf)} reps to failure (${set.reps} reps + ${fmt(rir)} RIR); ` +
      `range: Epley and Brzycki at ${fmt(lowRtf)}–${fmt(highRtf)} reps.` +
      (reasons.length > 0 ? ` Low: ${reasons.join('; ')}.` : '');
  } else {
    low = both(set.loadKg, rtf);
    high = both(set.loadKg, rtf + E1RM_LOWER_BOUND_SPAN_REPS);
    confidence = 'low';
    const why =
      reading.kind === 'unknown'
        ? `${set.reps} reps, RIR not logged`
        : `${set.reps} reps at RPE ${fmt(10 - rir)} or less, so at least ${fmt(rir)} RIR`;
    basis = `Lower bound: ${why}. Epley (convention) for the value, at ${fmt(rtf)} reps to failure.`;
  }
  // e1rm-v2 capped confidence by the validation class; since e1rm-v3 the
  // class sets `evidence` and confidence reflects the set only. Since e1rm-v4
  // evidence is also `low` beyond E1RM_MODERATE_MAX_RTF reps to failure.
  // e1rm-v5 adds the deadlift note to the basis only. e1rm-v6 labels Epley as
  // the convention for the point value (epley-1985 unverified, brzycki-1993
  // not read; docs/evidence/strength.md), also in the basis only. e1rm-v7
  // changes the leg press only: evidence `low` beyond
  // E1RM_LEG_PRESS_MODERATE_MAX_RTF reps to failure, with E1RM_LEG_PRESS_NOTE
  // in the basis.
  basis = `${basis} ${evidenceText(validation, rtf, deadliftNote)}`;

  return {
    estimate: {
      value,
      range: [Math.min(...low), Math.max(...high)],
      rangeKind: 'sensitivity',
      quality: 'estimated',
      evidence: e1rmEvidence(validation, rtf),
      confidence,
      algorithmVersion: E1RM_ALGORITHM_VERSION,
      basis,
    },
    repsToFailure: rtf,
    isLowerBound: !known,
  };
}

/** Orders estimates: higher confidence first, then higher value. */
export function compareE1rm(a: Estimate<number>, b: Estimate<number>): number {
  return RANK[b.confidence] - RANK[a.confidence] || b.value - a.value;
}

/** The best estimate among `sets`: highest confidence, then highest value. */
export function bestE1rm(
  sets: readonly E1rmSetInput[],
  loadType: LoadType,
  validation: E1rmValidation,
  deadliftNote = false,
): { setIndex: number; estimate: Estimate<number>; isLowerBound: boolean } | null {
  let best: { setIndex: number; estimate: Estimate<number>; isLowerBound: boolean } | null = null;
  sets.forEach((set, setIndex) => {
    const r = estimateE1rm(set, loadType, validation, deadliftNote);
    if (r.estimate === null) return;
    if (best === null || compareE1rm(r.estimate, best.estimate) < 0) {
      best = { setIndex, estimate: r.estimate, isLowerBound: r.isLowerBound };
    }
  });
  return best;
}

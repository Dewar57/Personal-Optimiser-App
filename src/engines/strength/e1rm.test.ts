import { describe, expect, it } from 'vitest';
import type { Estimate } from '../../types/quality.ts';
import {
  bestE1rm,
  brzycki,
  E1RM_VALIDATED_EXERCISE_IDS,
  e1rmValidation,
  epley,
  estimateE1rm,
  type E1rmSetInput,
  type E1rmValidation,
} from './e1rm.ts';

const set = (loadKg: number, reps: number, effort: E1rmSetInput['effort'], type: E1rmSetInput['type'] = 'working') => ({
  type,
  loadKg,
  reps,
  effort,
});
const rir = (value: number) => ({ kind: 'rir' as const, value });
const rpe = (value: number) => ({ kind: 'rpe' as const, value });

// The v1 cases below run on a validated lift, where e1rm-v3 keeps v1's confidence rules.
function ok(input: E1rmSetInput, validation: E1rmValidation = 'validated') {
  const r = estimateE1rm(input, 'external', validation);
  if (r.estimate === null) throw new Error(`skipped: ${r.reason}`);
  return r;
}

describe('equations', () => {
  it('match hand-computed values and are exact at one rep', () => {
    expect(epley(100, 7)).toBeCloseTo(123.3333, 4);
    expect(brzycki(100, 6)).toBeCloseTo(116.1290, 4);
    expect(epley(100, 1)).toBe(100);
    expect(brzycki(100, 1)).toBe(100);
    expect(epley(100, 10)).toBeCloseTo(brzycki(100, 10), 10); // the two meet at 10
  });
});

describe('estimateE1rm', () => {
  it('100 kg × 5 at 2 RIR: Epley at 7, range from Brzycki at 6 to Epley at 8, moderate', () => {
    const r = ok(set(100, 5, rir(2)));
    expect(r.repsToFailure).toBe(7);
    expect(r.isLowerBound).toBe(false);
    expect(r.estimate.value).toBeCloseTo(123.3333, 4);
    expect(r.estimate.range?.[0]).toBeCloseTo(116.1290, 4);
    expect(r.estimate.range?.[1]).toBeCloseTo(126.6667, 4);
    expect(r.estimate.rangeKind).toBe('sensitivity');
    expect(r.estimate).toMatchObject({
      quality: 'estimated',
      evidence: 'moderate',
      confidence: 'moderate',
      algorithmVersion: 'e1rm-v3',
    });
    expect(r.estimate.basis).toContain('5 reps + 2 RIR');
    expect(r.estimate.basis).toContain('validated on bench and leg press; this is one of them');
  });

  it('a single at 0 RIR is the load, with a range only upward', () => {
    const r = ok(set(100, 1, rir(0)));
    expect(r.estimate.value).toBe(100);
    expect(r.estimate.range?.[0]).toBe(100);
    expect(r.estimate.range?.[1]).toBeCloseTo(106.6667, 4);
  });

  it('never puts the lower end below the reps done', () => {
    const r = ok(set(100, 5, rir(0)));
    expect(r.estimate.range?.[0]).toBeCloseTo(brzycki(100, 5), 10);
  });

  it('is moderate up to 10 reps to failure and RIR 4, low beyond', () => {
    expect(ok(set(100, 10, rir(0))).estimate.confidence).toBe('moderate');
    expect(ok(set(100, 6, rir(4))).estimate.confidence).toBe('moderate');
    const far = ok(set(100, 10, rir(1)));
    expect(far.estimate.confidence).toBe('low');
    expect(far.estimate.basis).toContain('more than 10 reps to failure');
    const easy = ok(set(60, 3, rir(5)));
    expect(easy.estimate.confidence).toBe('low');
    expect(easy.estimate.basis).toContain('RIR above 4');
  });

  it('converts RPE to RIR', () => {
    const r = ok(set(100, 5, rpe(8.5)));
    expect(r.repsToFailure).toBe(6.5);
    expect(r.estimate.value).toBeCloseTo(121.6667, 4);
    expect(r.estimate.confidence).toBe('moderate');
  });

  it('without RIR gives a low-confidence lower bound (M3b Q2)', () => {
    const r = ok(set(100, 5, null));
    expect(r.isLowerBound).toBe(true);
    expect(r.estimate.value).toBeCloseTo(116.6667, 4);
    expect(r.estimate.range?.[0]).toBeCloseTo(112.5, 4);
    expect(r.estimate.range?.[1]).toBeCloseTo(126.6667, 4);
    expect(r.estimate.confidence).toBe('low');
    expect(r.estimate.basis).toContain('RIR not logged');
  });

  it('RPE 6 or less gives a lower bound at 4 RIR', () => {
    const r = ok(set(100, 5, rpe(6)));
    expect(r.isLowerBound).toBe(true);
    expect(r.repsToFailure).toBe(9);
    expect(r.estimate.value).toBeCloseTo(130, 6);
    expect(r.estimate.basis).toContain('at least 4 RIR');
  });

  it('skips what it cannot estimate', () => {
    const reason = (input: E1rmSetInput, loadType: 'external' | 'bodyweight' | 'assisted' = 'external') => {
      const r = estimateE1rm(input, loadType, 'validated');
      return r.estimate === null ? r.reason : 'estimated';
    };
    expect(reason(set(60, 8, null, 'warmup'))).toBe('warmupOrDrop');
    expect(reason(set(60, 8, rir(0), 'drop'))).toBe('warmupOrDrop');
    expect(reason(set(0, 8, rir(1)), 'bodyweight')).toBe('loadType');
    expect(reason(set(20, 8, rir(1)), 'assisted')).toBe('loadType');
    expect(reason(set(100, 0, rir(0)))).toBe('noReps');
    expect(reason(set(0, 5, rir(2)))).toBe('noLoad');
    expect(reason(set(50, 14, rir(2)))).toBe('tooManyReps');
    expect(reason(set(50, 15, rir(0)))).toBe('estimated');
  });

  it('always has the value inside its range', () => {
    for (const reps of [1, 3, 5, 8, 10, 12]) {
      for (const effort of [rir(0), rir(2), rir(3), rpe(7), null]) {
        const r = estimateE1rm(set(80, reps, effort), 'external', 'extended');
        if (r.estimate === null) continue;
        const [lo, hi] = r.estimate.range as [number, number];
        expect(lo).toBeLessThanOrEqual(r.estimate.value);
        expect(hi).toBeGreaterThanOrEqual(r.estimate.value);
      }
    }
  });
});

describe('validation by exercise (e1rm-v3: evidence, not confidence)', () => {
  it('counts only seed bench press and leg press as validated (Q1, strict)', () => {
    expect([...E1RM_VALIDATED_EXERCISE_IDS].sort()).toEqual(['seed-barbell-bench-press', 'seed-leg-press']);
    expect(e1rmValidation('seed-barbell-bench-press', E1RM_VALIDATED_EXERCISE_IDS)).toBe('validated');
    expect(e1rmValidation('seed-leg-press', E1RM_VALIDATED_EXERCISE_IDS)).toBe('validated');
    for (const id of ['seed-incline-barbell-bench-press', 'seed-dumbbell-bench-press', 'seed-barbell-back-squat', 'seed-lying-leg-curl']) {
      expect(e1rmValidation(id, E1RM_VALIDATED_EXERCISE_IDS)).toBe('extended');
    }
  });

  it('a user-made exercise is extended, whatever its name', () => {
    expect(e1rmValidation('3f2c9a1e-own-bench-press', E1RM_VALIDATED_EXERCISE_IDS)).toBe('extended');
  });

  it('uses the config it is given', () => {
    expect(e1rmValidation('squat', new Set(['squat']))).toBe('validated');
    expect(e1rmValidation('seed-leg-press', new Set())).toBe('extended');
  });

  it('the same set: evidence moderate on a validated lift, low on an extended one; same confidence, value and range', () => {
    const validated = ok(set(100, 5, rir(2)), 'validated');
    const extended = ok(set(100, 5, rir(2)), 'extended');
    expect(validated.estimate.evidence).toBe('moderate');
    expect(extended.estimate.evidence).toBe('low');
    expect(validated.estimate.confidence).toBe('moderate');
    expect(extended.estimate.confidence).toBe('moderate');
    expect(extended.estimate.value).toBe(validated.estimate.value);
    expect(extended.estimate.range).toEqual(validated.estimate.range);
    expect(extended.repsToFailure).toBe(validated.repsToFailure);
    expect(extended.estimate.algorithmVersion).toBe('e1rm-v3');
    expect(extended.estimate.basis).toContain('validated on bench and leg press; this lift is an extension (evidence low)');
  });

  it('a user-made exercise gets low evidence', () => {
    const own = ok(set(100, 5, rir(2)), e1rmValidation('3f2c9a1e-own-bench-press', E1RM_VALIDATED_EXERCISE_IDS));
    expect(own.estimate.evidence).toBe('low');
  });

  it('extended lifts keep the set-level reasons and lower bounds', () => {
    const far = ok(set(100, 10, rir(1)), 'extended');
    expect(far.estimate.evidence).toBe('low');
    expect(far.estimate.confidence).toBe('low');
    expect(far.estimate.basis).toContain('more than 10 reps to failure');
    expect(far.estimate.basis).toContain('this lift is an extension');
    const bound = ok(set(100, 5, null), 'extended');
    expect(bound.isLowerBound).toBe(true);
    expect(bound.estimate.confidence).toBe('low');
    expect(bound.estimate.basis).toContain('RIR not logged');
  });
});

describe('bestE1rm', () => {
  it('prefers higher confidence over a higher value, then the higher value', () => {
    const best = bestE1rm(
      [set(60, 10, null, 'warmup'), set(100, 5, null), set(100, 5, rir(2)), set(102.5, 5, rir(2)), set(60, 5, rir(6))],
      'external',
      'validated',
    );
    expect(best?.setIndex).toBe(3);
    expect((best?.estimate as Estimate<number>).confidence).toBe('moderate');
  });

  it('is null when no set can be estimated', () => {
    expect(bestE1rm([set(60, 10, null, 'warmup')], 'external', 'validated')).toBeNull();
    expect(bestE1rm([], 'external', 'validated')).toBeNull();
  });

  it('on an extended lift picks the same set, with low evidence', () => {
    const sets = [set(100, 5, null), set(100, 5, rir(2)), set(102.5, 5, rir(2))];
    const validated = bestE1rm(sets, 'external', 'validated');
    const extended = bestE1rm(sets, 'external', 'extended');
    expect(extended?.setIndex).toBe(validated?.setIndex);
    expect(extended?.estimate.confidence).toBe(validated?.estimate.confidence);
    expect(extended?.estimate.evidence).toBe('low');
  });
});

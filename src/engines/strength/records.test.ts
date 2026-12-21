import { describe, expect, it } from 'vitest';
import type { Effort, SetType } from '../../types/strength.ts';
import { exerciseRecords, type RecordWorkoutInput } from './records.ts';

/** Config under test: 'bench' counts as validated, 'squat' and the rest are extended. */
const VALIDATED: ReadonlySet<string> = new Set(['bench']);
const DEADLIFT: ReadonlySet<string> = new Set(['deadlift']);

type S = [loadKg: number, reps: number, effort?: Effort, type?: SetType];
const rir = (value: number): Effort => ({ kind: 'rir', value });
const w = (id: string, date: string, sets: S[], exerciseId = 'bench'): RecordWorkoutInput => ({
  id,
  date,
  entries: [{ exerciseId, sets: sets.map(([loadKg, reps, effort = rir(2), type = 'working']) => ({ type, loadKg, reps, effort })) }],
});

describe('exerciseRecords', () => {
  it('a first session sets records without events', () => {
    const r = exerciseRecords([w('a', '2026-12-01', [[100, 5], [105, 5], [100, 6]])], 'bench', 'external', VALIDATED, DEADLIFT);
    expect(r.events).toEqual([]);
    expect(r.loadAtReps.map((x) => [x.reps, x.loadKg])).toEqual([
      [5, 105],
      [6, 100],
    ]);
    expect(r.repsAtLoad.map((x) => [x.loadKg, x.reps])).toEqual([
      [100, 6],
      [105, 5],
    ]);
    expect(r.bestE1rm?.loadKg).toBe(105);
  });

  it('reports load-at-reps, reps-at-load and e1RM records, compared with earlier workouts', () => {
    const r = exerciseRecords(
      [
        w('b', '2026-12-04', [[100, 6], [100, 6]]),
        w('a', '2026-12-01', [[100, 5], [60, 10, null, 'warmup']]),
        w('c', '2026-12-08', [[100, 6], [97.5, 6], [102.5, 6]]),
      ],
      'bench',
      'external',
      VALIDATED,
      DEADLIFT,
    );
    // 'a' had no 6-rep set, so 100 × 6 in 'b' is a reps-at-load record, not a load-at-reps one.
    expect(r.events.map((e) => [e.workoutId, e.kind, e.loadKg, e.reps])).toEqual([
      ['b', 'repsAtLoad', 100, 6],
      ['b', 'e1rm', 100, 6],
      ['c', 'loadAtReps', 102.5, 6],
      ['c', 'e1rm', 102.5, 6],
    ]);
    expect(r.events[1]?.e1rm?.algorithmVersion).toBe('e1rm-v5');
    expect(r.bestE1rm?.workoutId).toBe('c');
  });

  it('ignores warm-ups and other exercises', () => {
    const r = exerciseRecords(
      [w('a', '2026-12-01', [[100, 5]]), w('b', '2026-12-02', [[120, 5, null, 'warmup']]), w('c', '2026-12-03', [[200, 5]], 'squat')],
      'bench',
      'external',
      VALIDATED,
      DEADLIFT,
    );
    expect(r.events).toEqual([]);
    expect(r.loadAtReps).toHaveLength(1);
  });

  it('a low-confidence e1RM never beats a moderate record, but a moderate one replaces a low record', () => {
    const r = exerciseRecords(
      [
        w('a', '2026-12-01', [[100, 5, null]]), // lower bound, low: 116.7
        w('b', '2026-12-03', [[100, 3, rir(1)]]), // moderate: 113.3
        w('c', '2026-12-05', [[100, 6, null]]), // low: 120, higher value
      ],
      'bench',
      'external',
      VALIDATED,
      DEADLIFT,
    );
    expect(r.events.filter((e) => e.kind === 'e1rm')).toEqual([]);
    expect(r.bestE1rm?.workoutId).toBe('b');
    expect(r.bestE1rm?.isLowerBound).toBe(false);
  });

  it('assisted: less assistance is the record; bodyweight: most reps only', () => {
    const assisted = exerciseRecords(
      [w('a', '2026-12-01', [[30, 8]], 'pull'), w('b', '2026-12-03', [[25, 8]], 'pull')],
      'pull',
      'assisted',
      VALIDATED,
      DEADLIFT,
    );
    expect(assisted.events.map((e) => [e.kind, e.loadKg])).toEqual([['loadAtReps', 25]]);
    expect(assisted.bestE1rm).toBeNull();

    const bodyweight = exerciseRecords(
      [w('a', '2026-12-01', [[0, 15]], 'push'), w('b', '2026-12-03', [[0, 18]], 'push')],
      'push',
      'bodyweight',
      VALIDATED,
      DEADLIFT,
    );
    expect(bodyweight.events.map((e) => [e.kind, e.reps])).toEqual([['repsAtLoad', 18]]);
    expect(bodyweight.loadAtReps).toEqual([]);
  });

  it('orders same-day workouts by start time', () => {
    const am = { ...w('am', '2026-12-01', [[100, 5]]), startTime: '07:00' };
    const pm = { ...w('pm', '2026-12-01', [[100, 7]]), startTime: '18:00' };
    expect(exerciseRecords([pm, am], 'bench', 'external', VALIDATED, DEADLIFT).events.map((e) => e.workoutId)).toContain('pm');
  });

  it('the validation class comes from the config passed in, not from the name', () => {
    const sets = [w('a', '2026-12-01', [[100, 5]], 'squat')];
    expect(exerciseRecords(sets, 'squat', 'external', VALIDATED, DEADLIFT).bestE1rm?.estimate.evidence).toBe('low');
    expect(exerciseRecords(sets, 'squat', 'external', new Set(['squat']), DEADLIFT).bestE1rm?.estimate.evidence).toBe('moderate');
  });
});

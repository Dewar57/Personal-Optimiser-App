import { describe, expect, it } from 'vitest';
import type { Effort, SetType } from '../../types/strength.ts';
import { e1rmSeries, previousSets, type HistoryWorkoutInput } from './history.ts';

/** Config under test: 'bench' counts as validated. */
const VALIDATED: ReadonlySet<string> = new Set(['bench']);
const DEADLIFT: ReadonlySet<string> = new Set(['deadlift']);

type S = [loadKg: number, reps: number, effort?: Effort, type?: SetType];
const rir = (value: number): Effort => ({ kind: 'rir', value });
const w = (id: string, date: string, entries: [string, S[]][], startTime?: string): HistoryWorkoutInput => ({
  id,
  date,
  ...(startTime === undefined ? {} : { startTime }),
  entries: entries.map(([exerciseId, sets]) => ({
    exerciseId,
    sets: sets.map(([loadKg, reps, effort = rir(2), type = 'working']) => ({ type, loadKg, reps, effort })),
  })),
});

const history = [
  w('a', '2026-12-01', [['bench', [[60, 10, null, 'warmup'], [80, 8], [80, 7]]]]),
  w('b', '2026-12-04', [['squat', [[100, 5]]]]),
  w('c', '2026-12-08', [['bench', [[82.5, 8]]], ['row', [[60, 10]]], ['bench', [[70, 12]]]], '07:00'),
  w('d', '2026-12-08', [['bench', [[85, 6]]]], '18:00'),
];

describe('previousSets', () => {
  it('returns every set of the exercise from the latest earlier workout', () => {
    expect(previousSets(history, 'bench', { date: '2026-12-08', startTime: '12:00' })).toEqual({
      workoutId: 'c',
      date: '2026-12-08',
      sets: [
        { type: 'working', loadKg: 82.5, reps: 8, effort: rir(2) },
        { type: 'working', loadKg: 70, reps: 12, effort: rir(2) },
      ],
    });
  });

  it('skips workouts without the exercise and ignores later ones', () => {
    expect(previousSets(history, 'bench', { date: '2026-12-05' })?.workoutId).toBe('a');
    expect(previousSets(history, 'bench', { date: '2026-12-20' })?.workoutId).toBe('d');
    expect(previousSets(history, 'bench', { date: '2026-12-01' })).toBeNull();
    expect(previousSets(history, 'deadlift', { date: '2026-12-20' })).toBeNull();
  });

  it('returns copies, so the caller can edit them', () => {
    const prev = previousSets(history, 'squat', { date: '2026-12-20' });
    if (prev?.sets[0]) prev.sets[0].loadKg = 1;
    expect(history[1]?.entries[0]?.sets[0]?.loadKg).toBe(100);
  });
});

describe('e1rmSeries', () => {
  it('gives the best estimate per workout in time order, skipping warm-ups', () => {
    const series = e1rmSeries([...history].reverse(), 'bench', 'external', VALIDATED, DEADLIFT);
    expect(series.map((p) => [p.workoutId, p.set.loadKg, p.set.reps])).toEqual([
      ['a', 80, 8],
      ['c', 82.5, 8],
      ['d', 85, 6],
    ]);
    expect(series[0]?.estimate.algorithmVersion).toBe('e1rm-v5');
    expect(series[0]?.estimate.range).toBeDefined();
    expect(series.map((p) => p.estimate.confidence)).toEqual(['moderate', 'moderate', 'moderate']);
  });

  it('an extended exercise gets the same values and confidence, with low evidence', () => {
    const extended = e1rmSeries(history, 'bench', 'external', new Set(), DEADLIFT);
    const validated = e1rmSeries(history, 'bench', 'external', VALIDATED, DEADLIFT);
    expect(extended.map((p) => [p.workoutId, p.estimate.value, p.estimate.range])).toEqual(
      validated.map((p) => [p.workoutId, p.estimate.value, p.estimate.range]),
    );
    expect(extended.map((p) => p.estimate.confidence)).toEqual(validated.map((p) => p.estimate.confidence));
    expect(extended.map((p) => p.estimate.evidence)).toEqual(['low', 'low', 'low']);
    expect(validated.map((p) => p.estimate.evidence)).toEqual(['moderate', 'moderate', 'moderate']);
  });

  it('adds the deadlift note only for the configured ids', () => {
    const dl = [w('x', '2026-12-01', [['deadlift', [[140, 5, rir(2)]]]])];
    expect(e1rmSeries(dl, 'deadlift', 'external', VALIDATED, DEADLIFT)[0]?.estimate.basis).toContain('underestimate deadlift 1RM');
    expect(e1rmSeries(dl, 'deadlift', 'external', VALIDATED, new Set())[0]?.estimate.basis).not.toContain('deadlift');
  });

  it('marks lower bounds when RIR was not logged', () => {
    const [point] = e1rmSeries([w('x', '2026-12-01', [['bench', [[100, 5, null]]]])], 'bench', 'external', VALIDATED, DEADLIFT);
    expect(point?.isLowerBound).toBe(true);
    expect(point?.estimate.confidence).toBe('low');
  });

  it('is empty for bodyweight and assisted exercises', () => {
    expect(e1rmSeries(history, 'bench', 'assisted', VALIDATED, DEADLIFT)).toEqual([]);
    expect(e1rmSeries(history, 'bench', 'bodyweight', VALIDATED, DEADLIFT)).toEqual([]);
  });
});

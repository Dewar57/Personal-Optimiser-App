import { describe, expect, it } from 'vitest';
import { ExerciseSchema, WorkoutSchema, type Exercise, type Workout } from './strength.ts';

const exercise: Exercise = {
  id: 'seed-barbell-back-squat',
  name: 'Barbell back squat',
  loadType: 'external',
  muscles: { direct: ['quads', 'glutes'], indirect: ['adductors'] },
  archived: false,
  origin: 'seed',
  schemaVersion: 1,
};

const workout: Workout = {
  id: '0b6f3c1e-8d2a-4c55-9b7e-1f2a3b4c5d6e',
  date: '2026-12-14',
  timeZone: 'Europe/Prague',
  startTime: '17:30',
  source: 'manual',
  entries: [
    {
      exerciseId: exercise.id,
      sets: [
        { type: 'warmup', loadKg: 60, reps: 8, effort: null },
        { type: 'working', loadKg: 100, reps: 5, effort: { kind: 'rir', value: 2 } },
        { type: 'working', loadKg: 100, reps: 5, effort: { kind: 'rpe', value: 8.5 } },
        { type: 'drop', loadKg: 80, reps: 8, effort: { kind: 'rir', value: 0 } },
      ],
    },
  ],
  schemaVersion: 1,
};

const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }): string[] =>
  r.error?.issues.map((i) => i.path.map(String).join('.')) ?? [];

describe('ExerciseSchema', () => {
  it('accepts a valid exercise', () => {
    expect(ExerciseSchema.parse(exercise)).toEqual(exercise);
  });

  it('rejects a muscle that is both direct and indirect, or listed twice', () => {
    expect(ExerciseSchema.safeParse({ ...exercise, muscles: { direct: ['quads'], indirect: ['quads'] } }).success).toBe(false);
    expect(ExerciseSchema.safeParse({ ...exercise, muscles: { direct: ['quads', 'quads'], indirect: [] } }).success).toBe(false);
  });

  it('rejects unknown muscles, load types, empty names and upper-case ids', () => {
    expect(ExerciseSchema.safeParse({ ...exercise, muscles: { direct: ['shoulders'], indirect: [] } }).success).toBe(false);
    expect(ExerciseSchema.safeParse({ ...exercise, loadType: 'machine' }).success).toBe(false);
    expect(ExerciseSchema.safeParse({ ...exercise, name: '  ' }).success).toBe(false);
    expect(ExerciseSchema.safeParse({ ...exercise, id: 'Seed-Squat' }).success).toBe(false);
  });
});

describe('WorkoutSchema', () => {
  it('accepts a valid workout with every set type and effort kind', () => {
    expect(WorkoutSchema.parse(workout)).toEqual(workout);
  });

  const withSet = (set: Record<string, unknown>) => ({
    ...workout,
    entries: [{ exerciseId: exercise.id, sets: [{ type: 'working', loadKg: 100, reps: 5, effort: null, ...set }] }],
  });

  it('rejects impossible sets with the field path', () => {
    expect(paths(WorkoutSchema.safeParse(withSet({ loadKg: -1 })))).toEqual(['entries.0.sets.0.loadKg']);
    expect(paths(WorkoutSchema.safeParse(withSet({ reps: 5.5 })))).toEqual(['entries.0.sets.0.reps']);
    expect(paths(WorkoutSchema.safeParse(withSet({ type: 'failure' })))).toEqual(['entries.0.sets.0.type']);
  });

  it('allows half steps of RIR and RPE, nothing finer, and only in range', () => {
    expect(WorkoutSchema.safeParse(withSet({ effort: { kind: 'rir', value: 1.5 } })).success).toBe(true);
    expect(WorkoutSchema.safeParse(withSet({ effort: { kind: 'rpe', value: 8.3 } })).success).toBe(false);
    expect(WorkoutSchema.safeParse(withSet({ effort: { kind: 'rir', value: 11 } })).success).toBe(false);
    expect(WorkoutSchema.safeParse(withSet({ effort: { kind: 'rpe', value: 0.5 } })).success).toBe(false);
    expect(WorkoutSchema.safeParse(withSet({ effort: { kind: 'rpe' } })).success).toBe(false);
  });

  it('requires the effort field: a missing effort is stored as null, not left out', () => {
    const set: Record<string, unknown> = { type: 'working', loadKg: 100, reps: 5 };
    expect(WorkoutSchema.safeParse({ ...workout, entries: [{ exerciseId: exercise.id, sets: [set] }] }).success).toBe(false);
  });

  it('rejects unknown sources, bad times and unknown keys', () => {
    expect(WorkoutSchema.safeParse({ ...workout, source: 'strong-app' }).success).toBe(false);
    expect(WorkoutSchema.safeParse({ ...workout, startTime: '25:00' }).success).toBe(false);
    expect(WorkoutSchema.safeParse({ ...workout, mood: 3 }).success).toBe(false);
  });
});

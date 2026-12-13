import { describe, expect, it } from 'vitest';
import { splitLegacyStrength } from './legacyStrength.ts';
import type { DayLogV1 } from './schema/dayLog.ts';
import { DayLogSchema } from './schema/dayLog.ts';
import { ExerciseSchema, WorkoutSchema, type Exercise } from './schema/strength.ts';

const day = (date: string, strength?: DayLogV1['strength']): DayLogV1 => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: true,
  ...(strength === undefined ? {} : { strength }),
  schemaVersion: 1,
});

const ids = () => {
  let n = 0;
  return () => `id-${++n}`;
};

const squat: Exercise = {
  id: 'seed-barbell-back-squat',
  name: 'Barbell back squat',
  loadType: 'external',
  muscles: { direct: ['quads', 'glutes'], indirect: [] },
  archived: false,
  origin: 'seed',
  schemaVersion: 1,
};

describe('splitLegacyStrength', () => {
  it('leaves days without strength unchanged and creates nothing', () => {
    const r = splitLegacyStrength([day('2026-01-05')], [], ids());
    expect(r).toEqual({ dayLogs: [day('2026-01-05')], exercises: [], workouts: [] });
  });

  it('moves entries into one workout per day and valid records', () => {
    const r = splitLegacyStrength(
      [
        day('2026-01-05', [
          { exercise: 'barbell back squat ', sets: [{ loadKg: 100, reps: 5, rir: 2, rpe: 8 }] },
          { exercise: 'Bench', sets: [{ loadKg: 70, reps: 8, rpe: 8.3 }, { loadKg: 70, reps: 7 }] },
        ]),
        day('2026-01-07', [{ exercise: 'bench', sets: [{ loadKg: 72.5, reps: 6 }] }]),
      ],
      [squat],
      ids(),
    );
    expect(r.dayLogs.every((d) => DayLogSchema.safeParse(d).success)).toBe(true);
    expect(r.dayLogs.some((d) => 'strength' in d)).toBe(false);
    expect(r.exercises.map((e) => [e.id, e.name, e.origin, e.muscles.direct])).toEqual([['id-2', 'Bench', 'user', []]]);
    expect(r.exercises.every((e) => ExerciseSchema.safeParse(e).success)).toBe(true);
    expect(r.workouts.every((w) => WorkoutSchema.safeParse(w).success)).toBe(true);
    expect(r.workouts.map((w) => [w.date, w.entries.map((e) => e.exerciseId)])).toEqual([
      ['2026-01-05', ['seed-barbell-back-squat', 'id-2']],
      ['2026-01-07', ['id-2']],
    ]);
    expect(r.workouts[0]?.entries[0]?.sets).toEqual([
      { type: 'working', loadKg: 100, reps: 5, effort: { kind: 'rir', value: 2 } },
    ]);
    expect(r.workouts[0]?.entries[1]?.sets.map((s) => s.effort)).toEqual([{ kind: 'rpe', value: 8.5 }, null]);
  });
});

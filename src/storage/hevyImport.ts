// Writes a planned Hevy import (M3c §5): new exercises, new workouts and the
// remembered name mapping, all or nothing.
import type { HevyImportPlan } from '../adapters/hevy-csv/map.ts';
import type { PoeDb } from './db.ts';
import { HevyNamesSchema, type HevyNames } from './schema/settings.ts';
import { ExerciseSchema, WorkoutSchema } from './schema/strength.ts';
import { parseOrThrow } from './validation.ts';

export async function readHevyNames(db: PoeDb): Promise<Record<string, string>> {
  const stored = await db.settings.get('hevyNames');
  return stored === undefined ? {} : parseOrThrow(HevyNamesSchema, stored, 'Stored Hevy names').names;
}

export async function applyHevyImport(db: PoeDb, plan: HevyImportPlan): Promise<{ workouts: number; exercises: number }> {
  const exercises = plan.newExercises.map((e) => parseOrThrow(ExerciseSchema, e, `Exercise ${e.name}`));
  const workouts = plan.workouts.map((w) => parseOrThrow(WorkoutSchema, w, `Workout ${w.date}`));
  await db.transaction('rw', [db.exercises, db.workouts, db.settings], async () => {
    await db.exercises.bulkAdd(exercises);
    // bulkAdd: a workout stored since the preview makes the whole import fail rather than overwrite it.
    await db.workouts.bulkAdd(workouts);
    const names: HevyNames = {
      id: 'hevyNames',
      names: { ...(await readHevyNames(db)), ...plan.mapping },
      schemaVersion: 1,
    };
    await db.settings.put(parseOrThrow(HevyNamesSchema, names, 'Hevy names'));
  });
  return { workouts: workouts.length, exercises: exercises.length };
}

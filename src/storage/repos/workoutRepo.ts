import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { WorkoutSchema, type Workout } from '../schema/strength.ts';
import { deleteWithUndo, type Deleted } from '../undo.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface WorkoutRepo {
  get(id: string): Promise<Workout | undefined>;
  /** All workouts, ascending by date, then start time. */
  all(): Promise<Workout[]>;
  /** Workouts with from ≤ date ≤ to, ascending. */
  range(from: string, to: string): Promise<Workout[]>;
  /** The days with a workout, each once, ascending, all or only from ≤ date ≤ to. Reads only the index. */
  dates(from?: string, to?: string): Promise<string[]>;
  /** Validates, checks every exercise exists, inserts or replaces. With `edit`, fails when the record is no longer the one edited (`ChangedMeanwhileError`). */
  put(workout: Workout, edit?: EditBase<Workout>): Promise<void>;
  /** Null when there is none. */
  delete(id: string): Promise<Deleted<Workout> | null>;
}

const byDateThenStart = (a: Workout, b: Workout): number =>
  a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? '');

export function createWorkoutRepo(db: PoeDb): WorkoutRepo {
  const repo: WorkoutRepo = {
    get: (id) => db.workouts.get(id),
    all: async () => (await db.workouts.toArray()).sort(byDateThenStart),
    range: async (from, to) => (await db.workouts.where('date').between(from, to, true, true).toArray()).sort(byDateThenStart),
    dates: async (from = '', to = '\uffff') => (await db.workouts.where('date').between(from, to, true, true).uniqueKeys()).map(String),
    put: async (workout, edit) => {
      const valid = parseOrThrow(WorkoutSchema, workout, `Workout ${workout.date}`);
      await db.transaction('rw', db.exercises, db.workouts, db.syncConflicts, async () => {
        const ids = [...new Set(valid.entries.map((e) => e.exerciseId))];
        const found = await db.exercises.bulkGet(ids);
        const missing = ids.filter((_, i) => found[i] === undefined);
        if (missing.length > 0) {
          throw new ValidationError(`Workout ${valid.date}`, [
            { path: 'entries', message: `unknown exercise ${missing.join(', ')}` },
          ]);
        }
        await checkEdit(db, 'workouts', valid.id, { mine: valid, stored: await db.workouts.get(valid.id), edit });
        await db.workouts.put(valid);
      });
    },
    delete: (id) => deleteWithUndo<Workout>(db, 'workouts', id, { putBack: (record) => repo.put(record), uses: [db.exercises, db.syncConflicts] }),
  };
  return repo;
}

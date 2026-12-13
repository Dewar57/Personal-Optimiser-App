import type { PoeDb } from '../db.ts';
import { ExerciseSchema, type Exercise } from '../schema/strength.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface ExerciseRepo {
  get(id: string): Promise<Exercise | undefined>;
  /** All exercises, archived included, sorted by name. */
  all(): Promise<Exercise[]>;
  /** Validates, checks the name is unique (case-insensitive), inserts or replaces. */
  put(exercise: Exercise): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;
  /** Deletes an exercise no workout uses; a used one can only be archived. */
  delete(id: string): Promise<void>;
}

export const exerciseNameKey = (name: string): string => name.trim().toLocaleLowerCase('en');

export function createExerciseRepo(db: PoeDb): ExerciseRepo {
  return {
    get: (id) => db.exercises.get(id),
    all: async () =>
      (await db.exercises.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
    put: async (exercise) => {
      const valid = parseOrThrow(ExerciseSchema, exercise, `Exercise ${exercise.name}`);
      await db.transaction('rw', db.exercises, async () => {
        const key = exerciseNameKey(valid.name);
        const clash = await db.exercises.filter((e) => e.id !== valid.id && exerciseNameKey(e.name) === key).first();
        if (clash !== undefined) {
          throw new ValidationError(`Exercise ${valid.name}`, [{ path: 'name', message: `"${clash.name}" already exists` }]);
        }
        await db.exercises.put(valid);
      });
    },
    setArchived: async (id, archived) => {
      const updated = await db.exercises.update(id, { archived });
      if (updated === 0) throw new ValidationError('Exercise', [{ path: 'id', message: `no exercise ${id}` }]);
    },
    delete: async (id) => {
      await db.transaction('rw', db.exercises, db.workouts, async () => {
        const uses = await db.workouts.filter((w) => w.entries.some((e) => e.exerciseId === id)).count();
        if (uses > 0) {
          throw new ValidationError('Exercise', [
            { path: 'id', message: `used by ${uses} workout${uses === 1 ? '' : 's'}; archive it instead` },
          ]);
        }
        await db.exercises.delete(id);
      });
    },
  };
}

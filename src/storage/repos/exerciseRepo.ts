import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { DRAFT_ID, ExerciseSchema, type Exercise } from '../schema/strength.ts';
import { deleteWithUndo, type Deleted } from '../undo.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface ExerciseRepo {
  get(id: string): Promise<Exercise | undefined>;
  /** All exercises, archived included, sorted by name. */
  all(): Promise<Exercise[]>;
  /** Validates, checks the name is unique (case-insensitive), inserts or replaces. With `edit`, fails when the record is no longer the one edited (`ChangedMeanwhileError`). */
  put(exercise: Exercise, edit?: EditBase<Exercise>): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;
  /**
   * Deletes an exercise no workout, routine or workout in progress uses; a
   * used one can only be archived. Null when there is none. Undo fails when
   * another exercise has its name by then.
   */
  delete(id: string): Promise<Deleted<Exercise> | null>;
}

export const exerciseNameKey = (name: string): string => name.trim().toLocaleLowerCase('en');

export function createExerciseRepo(db: PoeDb): ExerciseRepo {
  const repo: ExerciseRepo = {
    get: (id) => db.exercises.get(id),
    all: async () =>
      (await db.exercises.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
    put: async (exercise, edit) => {
      const valid = parseOrThrow(ExerciseSchema, exercise, `Exercise ${exercise.name}`);
      await db.transaction('rw', db.exercises, db.syncConflicts, async () => {
        const key = exerciseNameKey(valid.name);
        const clash = await db.exercises.filter((e) => e.id !== valid.id && exerciseNameKey(e.name) === key).first();
        if (clash !== undefined) {
          throw new ValidationError(`Exercise ${valid.name}`, [{ path: 'name', message: `"${clash.name}" already exists` }]);
        }
        await checkEdit(db, 'exercises', valid.id, { mine: valid, stored: await db.exercises.get(valid.id), edit });
        await db.exercises.put(valid);
      });
    },
    setArchived: async (id, archived) => {
      const updated = await db.exercises.update(id, { archived });
      if (updated === 0) throw new ValidationError('Exercise', [{ path: 'id', message: `no exercise ${id}` }]);
    },
    delete: (id) =>
      db.transaction('rw', [db.exercises, db.workouts, db.routines, db.drafts], async () => {
        const uses = (list: readonly { exerciseId: string }[]) => list.some((e) => e.exerciseId === id);
        const workouts = await db.workouts.filter((w) => uses(w.entries)).count();
        const routines = await db.routines.filter((r) => uses(r.items)).count();
        const draft = await db.drafts.get(DRAFT_ID);
        const users = [
          ...(workouts > 0 ? [`${workouts} workout${workouts === 1 ? '' : 's'}`] : []),
          ...(routines > 0 ? [`${routines} routine${routines === 1 ? '' : 's'}`] : []),
          ...(draft !== undefined && uses(draft.entries) ? ['the workout in progress'] : []),
        ];
        if (users.length > 0) {
          // A routine or draft naming a missing exercise would make the JSON
          // backup fail to import and the draft impossible to finish.
          throw new ValidationError('Exercise', [
            { path: 'id', message: `used by ${listOf(users)}; archive it instead` },
          ]);
        }
        return deleteWithUndo<Exercise>(db, 'exercises', id, { putBack: (record) => repo.put(record), uses: [db.syncConflicts] });
      }),
  };
  return repo;
}

/** "a", "a and b", "a, b and c". */
function listOf(items: readonly string[]): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1) ?? ''}`;
}

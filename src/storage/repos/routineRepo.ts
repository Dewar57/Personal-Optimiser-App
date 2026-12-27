import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { RoutineSchema, type Routine } from '../schema/strength.ts';
import { deleteWithUndo, type Deleted } from '../undo.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface RoutineRepo {
  get(id: string): Promise<Routine | undefined>;
  /** All routines, archived included, sorted by name. */
  all(): Promise<Routine[]>;
  /** Validates, checks every exercise exists, inserts or replaces. With `edit`, fails when the record is no longer the one edited (`ChangedMeanwhileError`). */
  put(routine: Routine, edit?: EditBase<Routine>): Promise<void>;
  /** Null when there is none. */
  delete(id: string): Promise<Deleted<Routine> | null>;
}

export function createRoutineRepo(db: PoeDb): RoutineRepo {
  const repo: RoutineRepo = {
    get: (id) => db.routines.get(id),
    all: async () =>
      (await db.routines.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
    put: async (routine, edit) => {
      const valid = parseOrThrow(RoutineSchema, routine, `Routine ${routine.name}`);
      await db.transaction('rw', db.exercises, db.routines, db.syncConflicts, async () => {
        const ids = [...new Set(valid.items.map((i) => i.exerciseId))];
        const found = await db.exercises.bulkGet(ids);
        const missing = ids.filter((_, i) => found[i] === undefined);
        if (missing.length > 0) {
          throw new ValidationError(`Routine ${valid.name}`, [
            { path: 'items', message: `unknown exercise ${missing.join(', ')}` },
          ]);
        }
        await checkEdit(db, 'routines', valid.id, { mine: valid, stored: await db.routines.get(valid.id), edit });
        await db.routines.put(valid);
      });
    },
    delete: (id) => deleteWithUndo<Routine>(db, 'routines', id, { putBack: (record) => repo.put(record), uses: [db.exercises, db.syncConflicts] }),
  };
  return repo;
}

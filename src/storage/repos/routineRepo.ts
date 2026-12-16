import type { PoeDb } from '../db.ts';
import { RoutineSchema, type Routine } from '../schema/strength.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface RoutineRepo {
  get(id: string): Promise<Routine | undefined>;
  /** All routines, archived included, sorted by name. */
  all(): Promise<Routine[]>;
  /** Validates, checks every exercise exists, inserts or replaces. */
  put(routine: Routine): Promise<void>;
  delete(id: string): Promise<void>;
}

export function createRoutineRepo(db: PoeDb): RoutineRepo {
  return {
    get: (id) => db.routines.get(id),
    all: async () =>
      (await db.routines.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
    put: async (routine) => {
      const valid = parseOrThrow(RoutineSchema, routine, `Routine ${routine.name}`);
      await db.transaction('rw', db.exercises, db.routines, async () => {
        const ids = [...new Set(valid.items.map((i) => i.exerciseId))];
        const found = await db.exercises.bulkGet(ids);
        const missing = ids.filter((_, i) => found[i] === undefined);
        if (missing.length > 0) {
          throw new ValidationError(`Routine ${valid.name}`, [
            { path: 'items', message: `unknown exercise ${missing.join(', ')}` },
          ]);
        }
        await db.routines.put(valid);
      });
    },
    delete: (id) => db.routines.delete(id),
  };
}

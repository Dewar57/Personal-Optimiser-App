import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { SupplementEntrySchema, type SupplementEntry } from '../schema/supplement.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface SupplementEntryRepo {
  /** All supplement entries, ascending by date. */
  all(): Promise<SupplementEntry[]>;
  /**
   * Validates, then inserts or replaces. The supplement must be in the library,
   * unless the stored entry already points to it, as for a food entry. With
   * `edit`, fails when the entry is no longer the one edited (`ChangedMeanwhileError`).
   */
  put(entry: SupplementEntry, edit?: EditBase<SupplementEntry>): Promise<void>;
  delete(id: string): Promise<void>;
}

export function createSupplementEntryRepo(db: PoeDb): SupplementEntryRepo {
  return {
    all: () => db.supplementEntries.orderBy('date').toArray(),
    put: async (entry, edit) => {
      const what = `Supplement entry ${entry.name}`;
      const valid = parseOrThrow(SupplementEntrySchema, entry, what);
      await db.transaction('rw', db.supplements, db.supplementEntries, db.syncConflicts, async () => {
        const { id, supplementId } = valid;
        const stored = await db.supplementEntries.get(id);
        await checkEdit(db, 'supplementEntries', id, { mine: valid, stored, edit });
        if (stored?.supplementId !== supplementId && (await db.supplements.get(supplementId)) === undefined) {
          throw new ValidationError(what, [{ path: 'supplementId', message: `unknown supplement ${supplementId}` }]);
        }
        await db.supplementEntries.put(valid);
      });
    },
    delete: (id) => db.supplementEntries.delete(id),
  };
}

import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { updatedAtFor } from '../recipeUpdate.ts';
import { SUPPLEMENT_SCHEMA_VERSION, SupplementSchema, type Supplement } from '../schema/supplement.ts';
import { sameRecord } from '../sync/records.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

/** What the supplement editor changes. The repository keeps the rest. */
export type SupplementContent = Omit<Supplement, 'createdAt' | 'updatedAt' | 'schemaVersion'>;

/** The supplement library. */
export interface SupplementRepo {
  get(id: string): Promise<Supplement | undefined>;
  /** All supplements, archived included, sorted by name. */
  all(): Promise<Supplement[]>;
  /**
   * Validates, then adds or changes a supplement; entries already logged stay
   * as they are. Saving without a change writes nothing. With `edit`, fails when
   * the record is no longer the one edited (`ChangedMeanwhileError`).
   */
  save(content: SupplementContent, edit?: EditBase<Supplement>): Promise<Supplement>;
  setArchived(id: string, archived: boolean): Promise<void>;
  /** Deletes a supplement; one that has entries is archived instead. */
  delete(id: string): Promise<void>;
}

export function createSupplementRepo(db: PoeDb): SupplementRepo {
  const archive = async (id: string, archived: boolean): Promise<void> => {
    const stored = await db.supplements.get(id);
    if (stored === undefined) throw new ValidationError('Supplement', [{ path: 'id', message: `no supplement ${id}` }]);
    await db.supplements.put({ ...stored, archived, updatedAt: updatedAtFor(db, stored.createdAt) });
  };

  return {
    get: (id) => db.supplements.get(id),
    all: async () =>
      (await db.supplements.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'cs', { sensitivity: 'base' })),
    save: (content, edit) =>
      db.transaction('rw', db.supplements, db.syncConflicts, async () => {
        const stored = await db.supplements.get(content.id);
        const { createdAt, updatedAt } = stored ?? {};
        const record = (stamps: { createdAt: string | undefined; updatedAt: string | undefined }): Supplement =>
          parseOrThrow(
            SupplementSchema,
            { ...content, ...stamps, schemaVersion: SUPPLEMENT_SCHEMA_VERSION },
            `Supplement ${content.name}`,
          );
        const now = updatedAtFor(db, createdAt);
        const valid = record({ createdAt: createdAt ?? now, updatedAt: now });
        // Saved already: a double tap on Save.
        if (stored !== undefined && sameRecord(stored, { ...valid, updatedAt })) return stored;
        await checkEdit(db, 'supplements', valid.id, { mine: valid, stored, edit });
        await db.supplements.put(valid);
        return valid;
      }),
    setArchived: (id, archived) => db.transaction('rw', db.supplements, () => archive(id, archived)),
    delete: (id) =>
      db.transaction('rw', db.supplements, db.supplementEntries, async () => {
        if ((await db.supplementEntries.where('supplementId').equals(id).count()) > 0) await archive(id, true);
        else await db.supplements.delete(id);
      }),
  };
}

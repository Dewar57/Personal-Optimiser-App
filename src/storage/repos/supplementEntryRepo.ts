import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { dailyEntryId, SupplementEntrySchema, type SupplementEntry } from '../schema/supplement.ts';
import { openDaily, skippedEntry, takenEntry, type LogDay } from '../supplementDose.ts';
import { deleteWithUndo, type Deleted } from '../undo.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface SupplementEntryRepo {
  /** All supplement entries, ascending by date. */
  all(): Promise<SupplementEntry[]>;
  /**
   * Validates, then inserts or replaces. The supplement must be in the library,
   * unless the stored entry already points to it, as for a food entry. A day
   * never holds a supplement as both taken and skipped: a taken one replaces the
   * skipped one, a skipped one is refused beside a taken one. With `edit`, fails
   * when the entry is no longer the one edited (`ChangedMeanwhileError`).
   */
  put(entry: SupplementEntry, edit?: EditBase<SupplementEntry>): Promise<void>;
  /**
   * "Take daily": the usual dose of every daily supplement without an entry that
   * day, all of them or none. A skipped one stays skipped. What is stored
   * decides, not the screen, so a second tap logs nothing.
   */
  takeDaily(day: LogDay & { time: string | null }): Promise<void>;
  /** "Skip" on a daily supplement; changes nothing when the day has an entry of it by now. */
  skip(supplementId: string, day: LogDay): Promise<void>;
  /** Null when there is none. Undo needs no supplement in the library. */
  delete(id: string): Promise<Deleted<SupplementEntry> | null>;
}

export function createSupplementEntryRepo(db: PoeDb): SupplementEntryRepo {
  const valid = (entry: SupplementEntry) => parseOrThrow(SupplementEntrySchema, entry, `Supplement entry ${entry.name}`);
  const entriesOn = (date: string) => db.supplementEntries.where('date').equals(date).toArray();

  /** Writes a checked entry and keeps the day free of both states. Inside a transaction. */
  const write = async (entry: SupplementEntry): Promise<void> => {
    const dailyId = dailyEntryId(entry.date, entry.supplementId);
    const others = (await entriesOn(entry.date)).filter((e) => e.supplementId === entry.supplementId && e.id !== entry.id);
    if (entry.status === 'taken') {
      if (others.some((e) => e.status === 'skipped')) await db.supplementEntries.delete(dailyId);
    } else if (others.length > 0) {
      throw new ValidationError(`Supplement entry ${entry.name}`, [{ path: '', message: 'it is logged as taken on that day' }]);
    }
    await db.supplementEntries.put(entry);
  };

  return {
    all: () => db.supplementEntries.orderBy('date').toArray(),
    put: async (entry, edit) => {
      const mine = valid(entry);
      await db.transaction('rw', db.supplements, db.supplementEntries, db.syncConflicts, async () => {
        const { id, supplementId } = mine;
        const stored = await db.supplementEntries.get(id);
        await checkEdit(db, 'supplementEntries', id, { mine, stored, edit });
        if (stored?.supplementId !== supplementId && (await db.supplements.get(supplementId)) === undefined) {
          throw new ValidationError(`Supplement entry ${entry.name}`, [{ path: 'supplementId', message: `unknown supplement ${supplementId}` }]);
        }
        await write(mine);
      });
    },
    takeDaily: ({ time, ...day }) =>
      db.transaction('rw', db.supplements, db.supplementEntries, async () => {
        const open = openDaily(await db.supplements.toArray(), await entriesOn(day.date));
        await db.supplementEntries.bulkAdd(
          open.map((s) => valid(takenEntry(s, day, { id: dailyEntryId(day.date, s.id), dose: s.usualDose, time }))),
        );
      }),
    skip: (supplementId, day) =>
      db.transaction('rw', db.supplements, db.supplementEntries, async () => {
        const supplement = await db.supplements.get(supplementId);
        if (supplement === undefined) throw new ValidationError('Supplement', [{ path: 'id', message: `no supplement ${supplementId}` }]);
        if ((await entriesOn(day.date)).some((e) => e.supplementId === supplementId)) return;
        await db.supplementEntries.add(valid(skippedEntry(supplement, day)));
      }),
    delete: (id) =>
      deleteWithUndo<SupplementEntry>(db, 'supplementEntries', id, { putBack: (entry) => write(valid(entry)), uses: [] }),
  };
}

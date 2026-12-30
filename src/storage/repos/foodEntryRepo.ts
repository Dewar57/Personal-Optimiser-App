import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { copyEntry } from '../foodEntryUpdate.ts';
import { updatedAtFor } from '../recipeUpdate.ts';
import { FoodEntrySchema, type FoodEntry } from '../schema/food.ts';
import { deleteWithUndo, undoOfAllLogged, undoOfLogged, type Deleted, type Logged, type LoggedTogether } from '../undo.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface FoodEntryRepo {
  /** All food entries, ascending by date. */
  all(): Promise<FoodEntry[]>;
  /** The entries of from ≤ date ≤ to, ascending by date. */
  range(from: string, to: string): Promise<FoodEntry[]>;
  /** The days with an entry, from ≤ date ≤ to, each once, ascending. Reads only the index. */
  dates(from: string, to: string): Promise<string[]>;
  /**
   * Validates, then inserts or replaces. The food must be in the library,
   * unless the stored entry already points to it: an entry can outlive its
   * food (Q16) and stays editable. A new entry brings an archived food back
   * to the library (Q47); a changed one does not. With `edit`, fails when the
   * entry is no longer the one edited (`ChangedMeanwhileError`).
   */
  put(entry: FoodEntry, edit?: EditBase<FoodEntry>): Promise<void>;
  /** Saves a new entry like `put`, and says how to take it back. */
  log(entry: FoodEntry): Promise<Logged>;
  /**
   * Copies entries to another day as new ones, with their foods' current
   * values (`copyEntry`); all of them or none. An entry whose food is gone is
   * copied too (Q55). Says how to take the copies back together.
   */
  copy(entries: readonly FoodEntry[], to: Pick<FoodEntry, 'date' | 'timeZone'>, newId: () => string): Promise<LoggedTogether>;
  /**
   * Null when there is none. Undo is no new use: the food may be gone from
   * the library by then, and an archived one stays archived.
   */
  delete(id: string): Promise<Deleted<FoodEntry> | null>;
}

export function createFoodEntryRepo(db: PoeDb): FoodEntryRepo {
  /** `put`, giving the entry as it was stored. */
  const write = async (entry: FoodEntry, edit?: EditBase<FoodEntry>): Promise<FoodEntry> => {
    const what = `Food entry ${entry.name}`;
    const valid = parseOrThrow(FoodEntrySchema, entry, what);
    await db.transaction('rw', db.foods, db.foodEntries, db.syncConflicts, async () => {
      const { id, foodId } = valid;
      const stored = await db.foodEntries.get(id);
      await checkEdit(db, 'foodEntries', id, { mine: valid, stored, edit });
      if (foodId !== null) {
        const food = await db.foods.get(foodId);
        const isNewUse = stored?.foodId !== foodId;
        if (food === undefined && isNewUse) {
          throw new ValidationError(what, [{ path: 'foodId', message: `unknown food ${foodId}` }]);
        }
        if (food?.archived && isNewUse) {
          await db.foods.put({ ...food, archived: false, updatedAt: updatedAtFor(db, food.createdAt) });
        }
      }
      await db.foodEntries.put(valid);
    });
    return valid;
  };
  return {
    all: () => db.foodEntries.orderBy('date').toArray(),
    range: (from, to) => db.foodEntries.where('date').between(from, to, true, true).sortBy('date'),
    dates: async (from, to) => (await db.foodEntries.where('date').between(from, to, true, true).uniqueKeys()).map(String),
    put: async (entry, edit) => {
      await write(entry, edit);
    },
    log: async (entry) => undoOfLogged(db, 'foodEntries', entry.id, await write(entry, { basedOn: null })),
    copy: async (entries, { date, timeZone }, newId) => {
      const copied = await db.transaction('rw', db.foods, db.foodEntries, async () => {
        const foodIds = [...new Set(entries.flatMap((e) => (e.foodId === null ? [] : [e.foodId])))];
        const foods = new Map((await db.foods.bulkGet(foodIds)).flatMap((f) => (f === undefined ? [] : [[f.id, f]])));
        const copies = entries.map((e) => {
          const food = e.foodId === null ? undefined : foods.get(e.foodId);
          return parseOrThrow(FoodEntrySchema, copyEntry(e, food, { id: newId(), date, timeZone }), `Food entry ${e.name}`);
        });
        await db.foodEntries.bulkAdd(copies);
        return copies;
      });
      return undoOfAllLogged(db, 'foodEntries', copied);
    },
    delete: (id) =>
      deleteWithUndo<FoodEntry>(db, 'foodEntries', id, {
        putBack: (entry) => db.foodEntries.put(parseOrThrow(FoodEntrySchema, entry, `Food entry ${entry.name}`)),
        uses: [],
      }),
  };
}

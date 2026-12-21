import type { PoeDb } from '../db.ts';
import { FoodEntrySchema, type FoodEntry } from '../schema/food.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface FoodEntryRepo {
  /** All food entries, ascending by date. */
  all(): Promise<FoodEntry[]>;
  /**
   * Validates, then inserts or replaces. The food must be in the library,
   * unless the stored entry already points to it: an entry can outlive its
   * food (Q16) and stays editable.
   */
  put(entry: FoodEntry): Promise<void>;
  delete(id: string): Promise<void>;
}

export function createFoodEntryRepo(db: PoeDb): FoodEntryRepo {
  return {
    all: () => db.foodEntries.orderBy('date').toArray(),
    put: async (entry) => {
      const what = `Food entry ${entry.name}`;
      const valid = parseOrThrow(FoodEntrySchema, entry, what);
      await db.transaction('rw', db.foods, db.foodEntries, async () => {
        const { id, foodId } = valid;
        if (foodId !== null && (await db.foods.get(foodId)) === undefined) {
          const stored = await db.foodEntries.get(id);
          if (stored?.foodId !== foodId) {
            throw new ValidationError(what, [{ path: 'foodId', message: `unknown food ${foodId}` }]);
          }
        }
        await db.foodEntries.put(valid);
      });
    },
    delete: (id) => db.foodEntries.delete(id),
  };
}

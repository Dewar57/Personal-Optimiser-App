import type { PoeDb } from '../db.ts';
import type { FoodEntry } from '../schema/food.ts';

export interface FoodEntryRepo {
  /** All food entries, ascending by date. */
  all(): Promise<FoodEntry[]>;
}

export function createFoodEntryRepo(db: PoeDb): FoodEntryRepo {
  return {
    all: () => db.foodEntries.orderBy('date').toArray(),
  };
}

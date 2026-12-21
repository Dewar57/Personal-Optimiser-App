import type { PoeDb } from '../db.ts';
import { FOOD_DAY_SCHEMA_VERSION, FoodDaySchema, type FoodDay } from '../schema/food.ts';
import { parseOrThrow } from '../validation.ts';

export interface FoodDayRepo {
  /** All marked days, ascending by date. A day without a row was never marked (Q3). */
  all(): Promise<FoodDay[]>;
  /** Marks a day; `null` removes the mark. */
  setStatus(date: string, status: FoodDay['status'] | null): Promise<void>;
}

export function createFoodDayRepo(db: PoeDb): FoodDayRepo {
  return {
    all: () => db.foodDays.orderBy('date').toArray(),
    setStatus: async (date, status) => {
      if (status === null) {
        await db.foodDays.delete(date);
        return;
      }
      await db.foodDays.put(
        parseOrThrow(FoodDaySchema, { date, status, schemaVersion: FOOD_DAY_SCHEMA_VERSION }, `Food day ${date}`),
      );
    },
  };
}

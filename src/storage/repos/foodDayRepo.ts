import type { PoeDb } from '../db.ts';
import type { FoodDay } from '../schema/food.ts';

export interface FoodDayRepo {
  /** All marked days, ascending by date. A day without a row was never marked (Q3). */
  all(): Promise<FoodDay[]>;
}

export function createFoodDayRepo(db: PoeDb): FoodDayRepo {
  return {
    all: () => db.foodDays.orderBy('date').toArray(),
  };
}

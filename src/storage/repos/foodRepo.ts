import type { PoeDb } from '../db.ts';
import type { Food } from '../schema/food.ts';

/** The food library. Editing it comes with the food editor (M3d commit 9). */
export interface FoodRepo {
  get(id: string): Promise<Food | undefined>;
}

export function createFoodRepo(db: PoeDb): FoodRepo {
  return {
    get: (id) => db.foods.get(id),
  };
}

// "Also update past entries" (M3d plan §2, Q6): logged entries taken over from
// a food again after it was changed. The amount, portion, time and meal stay
// as logged; the name, nutrients, quality and source come from the food.
import { amountQuality, nutrientsForAmount } from '../engines/nutrition/foodMath.ts';
import { lowerQuality } from '../types/quality.ts';
import { PORTION_QUALITY_CAP, type Food, type FoodEntry } from './schema/food.ts';

/**
 * The entry with the food's current values; null when its amount cannot be
 * turned into the food's unit (the food changed between 100 g and 100 ml and
 * has no density, Q14), or when it is not an entry of this food.
 */
export function refreshEntry(entry: FoodEntry, food: Food): FoodEntry | null {
  const { foodId, amount, unit, portion } = entry;
  if (foodId !== food.id || amount === null || unit === null || portion === null) return null;
  const nutrients = nutrientsForAmount(food, amount, unit);
  if (nutrients === null) return null;
  return {
    ...entry,
    name: food.name,
    nutrients,
    quality: lowerQuality(amountQuality(food, unit), PORTION_QUALITY_CAP[portion]),
    source: food.source,
    foodRevision: food.revision,
  };
}

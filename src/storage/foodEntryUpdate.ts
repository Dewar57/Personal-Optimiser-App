// Logged entries taken over from their food again: "also update past entries"
// after a food was changed (M3d plan §2, Q6), and entries copied to another day
// (§7, Q55). The amount, portion, time and meal stay as logged; the name,
// nutrients, quality and source come from the food.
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

/**
 * A logged entry as a new one on another day (plan §7), with the food's
 * current values (Q55). The logged values stay when the food is gone
 * (`food` undefined), when it no longer gives the entry's unit (Q65), and for
 * a quick add, which has no food.
 */
export function copyEntry(entry: FoodEntry, food: Food | undefined, to: Pick<FoodEntry, 'id' | 'date' | 'timeZone'>): FoodEntry {
  const { id, date, timeZone } = to;
  return { ...((food && refreshEntry(entry, food)) ?? entry), id, date, timeZone };
}

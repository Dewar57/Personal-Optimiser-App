// Writes a NutriDatabáze export into the food library (M3d plan §5, Q8, Q46):
// new foods, new values of the ones already here, and the recipes made with
// those, all or nothing. Logged entries keep their snapshots (Q6).
import { toFood, type NdbFood } from '../adapters/food/nutriDatabaze.ts';
import { alcoholFromEnergy } from '../engines/nutrition/foodMath.ts';
import type { PoeDb } from './db.ts';
import { recomputeRecipe, updatedAtFor } from './recipeUpdate.ts';
import { FoodSchema, type Food, type Nutrients } from './schema/food.ts';
import { writeAs } from './sync/capture.ts';
import { sameRecord } from './sync/records.ts';
import { parseOrThrow } from './validation.ts';

export interface NdbImportPlan {
  added: NdbFood[];
  /** Foods here whose values, edible part or version change, with the change made. */
  updated: Food[];
  unchanged: number;
  /** Foods here that are no longer the database's: their source was changed to label or own (Q46). */
  kept: Food[];
}

/**
 * The database's values. It has no alcohol, so what the owner filled in from
 * the energy (`g-4`) is worked out again from the new values, not lost.
 */
function newNutrients({ nutrients }: NdbFood, { nutrients: { alcoholG } }: Food): Nutrients {
  if (alcoholG === undefined) return nutrients;
  return { ...nutrients, alcoholG: alcoholG === null ? null : (alcoholFromEnergy(nutrients)?.alcoholG ?? null) };
}

/**
 * What importing `items` does to the library `stored`. A food already here
 * takes the database's values only: its name, brand, servings, note, favourite
 * and archived marks can be the owner's, so they stay.
 */
export function planNdbImport(items: readonly NdbFood[], version: string, stored: readonly Food[]): NdbImportPlan {
  const byId = new Map(stored.map((f) => [f.id, f]));
  const plan: NdbImportPlan = { added: [], updated: [], unchanged: 0, kept: [] };
  for (const item of items) {
    const food = byId.get(item.id);
    if (food === undefined) {
      plan.added.push(item);
    } else if (food.source !== 'ndb') {
      plan.kept.push(food);
    } else {
      const next: Food = {
        ...food,
        nutrients: newNutrients(item, food),
        ediblePortion: item.ediblePortion,
        sourceRef: { ndbCode: item.code, ndbVersion: version },
      };
      if (sameRecord(food, next)) plan.unchanged += 1;
      else plan.updated.push(next);
    }
  }
  return plan;
}

export interface NdbImportResult {
  added: number;
  updated: number;
  unchanged: number;
  kept: number;
  /** Recipes with new values. */
  recipes: number;
  /** Why a recipe keeps its old values, in plain words. */
  problems: string[];
}

export async function applyNdbImport(db: PoeDb, items: readonly NdbFood[], version: string): Promise<NdbImportResult> {
  return db.transaction('rw', db.foods, async (tx) => {
    // Planned again here: sync may have changed the library since the preview.
    const plan = planNdbImport(items, version, await db.foods.toArray());
    const now = updatedAtFor(db);
    const added = plan.added.map((item) => parseOrThrow(FoodSchema, toFood(item, version, now), `Food ${item.name}`));
    const updated = plan.updated.map((food) =>
      parseOrThrow(
        FoodSchema,
        { ...food, revision: food.revision + 1, updatedAt: updatedAtFor(db, food.createdAt) },
        `Food ${food.name}`,
      ),
    );
    // As shipped: the same import on another device is no conflict, and any edit beats it (plan §2).
    await writeAs(tx, 'seed', () => db.foods.bulkAdd(added));

    const result: NdbImportResult = {
      added: added.length,
      updated: updated.length,
      unchanged: plan.unchanged,
      kept: plan.kept.length,
      recipes: 0,
      problems: [],
    };
    // New values are no edit of the owner's: one made on another device wins (Q46, Q62).
    await writeAs(tx, 'recompute', async () => {
      await db.foods.bulkPut(updated);
      // One pass once all foods are in, as after a sync pull (Q57): a recipe can use several of them.
      const ids = new Set(updated.map((f) => f.id));
      const uses = (f: Food): boolean => f.recipe?.ingredients.some((i) => ids.has(i.foodId)) ?? false;
      for (const recipe of await db.foods.filter(uses).toArray()) {
        const next = await recomputeRecipe(db, recipe);
        if (!next.ok) {
          result.problems.push(`${next.problem}; it keeps its old ones`);
        } else if (next.food !== recipe) {
          await db.foods.put(next.food);
          result.recipes += 1;
        }
      }
    });
    return result;
  });
}

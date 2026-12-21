// Recipes after a pull (M3d plan §11, Q57). A recipe stores values computed
// from its foods, and sync merges whole records, so after a pull a recipe and
// its foods may not fit together: it was made on a device that had not seen a
// changed food, or two of its foods were changed on two devices and only one
// device's version of the recipe stayed. So every recipe is computed again
// from the foods now here, and one that changes is pushed like an edit.
//
// This ends: the foods are the same on every device once synced, the same
// foods give the same values, and a recipe whose values do not change is not
// written. All recipes are checked, not only those just pulled, so a sync cut
// off halfway is made up for by the next one.
import type { PoeDb } from '../db.ts';
import { recomputeRecipe } from '../recipeUpdate.ts';
import { markTransaction } from './capture.ts';

/**
 * Recomputes the recipes whose values do not fit their foods, and queues them
 * for the server. Logged entries stay as they are (Q6). Returns a problem, in
 * plain words, for each recipe that cannot take its new values.
 */
export async function recomputeRecipes(db: PoeDb): Promise<string[]> {
  return db.transaction('rw', db.foods, db.foodEntries, async (tx) => {
    // Not the owner's edits: an edit made since on another device still wins.
    markTransaction(tx, 'recompute');
    const problems: string[] = [];
    for (const stored of await db.foods.filter((f) => f.recipe !== undefined).toArray()) {
      // Above every revision that was logged: a version that lost to another
      // device's may have had a higher one than the version that stayed.
      const logged = await db.foodEntries.where('foodId').equals(stored.id).toArray();
      const aboveRevision = Math.max(0, ...logged.map((e) => e.foodRevision ?? 0));
      const result = await recomputeRecipe(db, stored, { aboveRevision });
      if (!result.ok) {
        problems.push(`After a sync, ${result.problem}; it keeps its old ones. Correct the recipe or one of its foods.`);
        continue;
      }
      if (result.food !== stored) await db.foods.put(result.food);
    }
    return problems;
  });
}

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
import { SYNC_STATE_ID } from '../schema/sync.ts';
import { initialSyncState, markTransaction } from './capture.ts';
import { observeStamp } from './clock.ts';

/**
 * Recomputes the recipes whose values do not fit their foods, and queues them
 * for the server. Logged entries stay as they are (Q6). Returns a problem, in
 * plain words, for each recipe that cannot take its new values.
 */
export async function recomputeRecipes(db: PoeDb): Promise<string[]> {
  const tables = [db.foods, db.foodEntries, db.syncMeta, db.outbox, db.syncState];
  return db.transaction('rw', tables, async (tx) => {
    // Stamped here, not by the change capture.
    markTransaction(tx, 'sync');
    const problems: string[] = [];
    const state = (await db.syncState.get(SYNC_STATE_ID)) ?? initialSyncState(db.newDeviceId());
    let clock = state.clock;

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
      if (result.food === stored) continue;

      const key: ['foods', string] = ['foods', stored.id];
      const meta = await db.syncMeta.get(key);
      const queued = await db.outbox.get(key);
      const version = meta === undefined ? null : { updatedAt: meta.updatedAt, deviceId: meta.deviceId };
      // Just after the version it corrects, not the current time: this is not
      // the owner's edit, so an edit made since on another device still wins.
      const updatedAt = (version?.updatedAt ?? 0) + 1;
      clock = observeStamp(clock, updatedAt);
      await db.foods.put(result.food);
      await db.syncMeta.put({ table: 'foods', key: stored.id, updatedAt, deviceId: state.deviceId, deleted: false });
      await db.outbox.put({ table: 'foods', key: stored.id, updatedAt, base: queued === undefined ? version : queued.base });
    }

    if (clock !== state.clock) await db.syncState.put({ ...state, clock });
    return problems;
  });
}

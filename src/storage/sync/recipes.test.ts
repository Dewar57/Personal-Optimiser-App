import { describe, expect, it } from 'vitest';
import { fdcOats, labelMilk, milkEntry, porridge } from '../../test/foodFixtures.ts';
import { PoeDb } from '../db.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { type Food, type FoodEntry, FoodSchema } from '../schema/food.ts';
import { recomputeRecipes } from './recipes.ts';

const NOW = Date.parse('2026-12-21T12:00:00.000Z');
/** The porridge from the foods as they are in the fixtures. */
const KCAL = (379 * 0.8 + 47 * 2.5) / 3.6;

let n = 0;
/** A library as a pull leaves it: every version from another device, stamped 5000. */
async function pulled(foods: Food[], entries: FoodEntry[] = []) {
  const db = new PoeDb(`poe-recompute-${String(++n)}`, SCHEMA_STEPS, { nowMs: () => NOW, newDeviceId: () => 'dev-local' });
  await db.foods.bulkAdd(foods);
  await db.foodEntries.bulkAdd(entries);
  await db.syncMeta.toCollection().modify({ updatedAt: 5_000, deviceId: 'dev-remote' });
  await db.outbox.clear();
  return db;
}

const key = (id: string): ['foods', string] => ['foods', id];

describe('recomputeRecipes', () => {
  it('writes the values of the foods here, as a new revision', async () => {
    const db = await pulled([fdcOats, labelMilk, porridge]);
    expect(await recomputeRecipes(db)).toEqual([]);
    const recipe = await db.foods.get(porridge.id);
    expect(FoodSchema.safeParse(recipe).success).toBe(true);
    expect(recipe).toMatchObject({ name: porridge.name, revision: 2, updatedAt: '2026-12-21T12:00:00.000Z', recipe: { rawTotalG: 337.5, cookedYieldG: 360 } });
    expect(recipe?.nutrients.kcal).toBeCloseTo(KCAL, 5);
    // The milk's fibre is not known (Q26).
    expect(recipe?.nutrients.fibreG).toBeNull();
    expect(await db.foods.bulkGet([fdcOats.id, labelMilk.id])).toEqual([fdcOats, labelMilk]);
  });

  it('queues it just after the version it corrects, so any later edit wins', async () => {
    const db = await pulled([fdcOats, labelMilk, porridge]);
    await recomputeRecipes(db);
    expect(await db.syncMeta.get(key(porridge.id))).toEqual({ table: 'foods', key: porridge.id, updatedAt: 5_001, deviceId: 'dev-local', deleted: false });
    expect(await db.outbox.toArray()).toEqual([
      { table: 'foods', key: porridge.id, updatedAt: 5_001, base: { updatedAt: 5_000, deviceId: 'dev-remote' } },
    ]);
    // The next edit here is newer still.
    await db.foods.update(porridge.id, { favourite: true });
    expect((await db.syncMeta.get(key(porridge.id)))?.updatedAt).toBeGreaterThan(5_001);
  });

  it('keeps the base of a recipe still waiting to be sent', async () => {
    const db = await pulled([fdcOats, labelMilk]);
    await db.foods.add(porridge);
    const waiting = await db.outbox.get(key(porridge.id));
    expect(waiting?.base).toBeNull();
    await recomputeRecipes(db);
    expect(await db.outbox.toArray()).toEqual([{ ...waiting, updatedAt: (waiting?.updatedAt ?? 0) + 1 }]);
  });

  it('writes nothing the second time', async () => {
    const db = await pulled([fdcOats, labelMilk, porridge]);
    await recomputeRecipes(db);
    await db.outbox.clear();
    const all = async () => [await db.foods.toArray(), await db.syncMeta.toArray(), await db.syncState.toArray()];
    const before = await all();
    expect(await recomputeRecipes(db)).toEqual([]);
    expect(await all()).toEqual(before);
    expect(await db.outbox.count()).toBe(0);
  });

  it('leaves logged entries as they are (Q6), and gives a revision that none of them has', async () => {
    // Logged here from a version of the porridge that lost to another device's.
    const logged = { ...milkEntry, id: 'porridge-1', foodId: porridge.id, name: porridge.name, amount: 100, unit: 'g', source: 'recipe', foodRevision: 2 } as const;
    const db = await pulled([fdcOats, labelMilk, porridge], [logged]);
    await recomputeRecipes(db);
    expect(await db.foodEntries.toArray()).toEqual([logged]);
    expect((await db.foods.get(porridge.id))?.revision).toBe(3);
  });

  it('leaves a recipe with a missing ingredient as it is (Q20)', async () => {
    const db = await pulled([fdcOats, porridge]);
    expect(await recomputeRecipes(db)).toEqual([]);
    expect(await db.foods.get(porridge.id)).toEqual(porridge);
    expect(await db.outbox.count()).toBe(0);
  });

  it('names a recipe that cannot take its new values, keeps it, and still does the others', async () => {
    const dense: Food = { ...porridge, id: 'dense', name: 'Kondenzovaná', recipe: { ingredients: [{ foodId: labelMilk.id, amount: 1000, unit: 'ml' }], rawTotalG: 1030, cookedYieldG: 40 } };
    const db = await pulled([fdcOats, labelMilk, dense, porridge]);
    const problems = await recomputeRecipes(db);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^After a sync, the recipe Kondenzovaná cannot take these values \(nutrients.*\); it keeps its old ones\./);
    expect(await db.foods.get('dense')).toEqual(dense);
    expect((await db.foods.get(porridge.id))?.nutrients.kcal).toBeCloseTo(KCAL, 5);
  });
});

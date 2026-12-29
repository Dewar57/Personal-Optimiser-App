import { describe, expect, it } from 'vitest';
import { freshDb } from '../test/db.ts';
import { fdcOats, porridge } from '../test/foodFixtures.ts';
import { ndbFood } from '../test/nutriDatabazeFixture.ts';
import type { PoeDb } from './db.ts';
import { applyNdbImport } from './nutriDatabazeImport.ts';
import { createFoodRepo } from './repos/foodRepo.ts';
import type { Food, FoodEntry } from './schema/food.ts';

const NOTHING = { added: 0, updated: 0, unchanged: 0, kept: 0, recipes: 0, problems: [] };

const stamp = async (db: PoeDb, id: string) => (await db.syncMeta.get(['foods', id]))?.updatedAt;

/** A recipe of 100 g of each food. */
const recipeOf = (...ids: string[]): Food => ({
  ...porridge,
  id: 'mix',
  name: 'Směs',
  recipe: { ingredients: ids.map((foodId) => ({ foodId, amount: 100, unit: 'g' as const })), rawTotalG: ids.length * 100 },
});

describe('applyNdbImport', () => {
  it('adds foods as estimated NutriDatabáze foods, stamped 0 like seeds', async () => {
    const db = freshDb();
    await db.foods.add(fdcOats);
    expect(await applyNdbImport(db, [ndbFood('901'), ndbFood('902')], '1.0')).toEqual({ ...NOTHING, added: 2 });
    expect(await db.foods.get('ndb-901')).toMatchObject({
      source: 'ndb',
      quality: 'estimated',
      basis: '100g',
      sourceRef: { ndbCode: '901', ndbVersion: '1.0' },
      revision: 1,
    });
    expect(await stamp(db, 'ndb-901')).toBe(0);
    expect(await db.foods.get(fdcOats.id)).toEqual(fdcOats);
  });

  it('the same file again writes nothing', async () => {
    const db = freshDb();
    await applyNdbImport(db, [ndbFood('901')], '1.0');
    await db.outbox.clear();
    expect(await applyNdbImport(db, [ndbFood('901')], '1.0')).toEqual({ ...NOTHING, unchanged: 1 });
    expect(await db.outbox.count()).toBe(0);
  });

  it('a newer version updates the values, and keeps what the owner may have changed and past entries', async () => {
    const db = freshDb();
    await applyNdbImport(db, [ndbFood('901')], '1.0');
    const own = {
      name: 'Moje jméno',
      nameEn: 'Mine',
      note: 'z trhu',
      servings: [{ label: '1 kus', amount: 60, unit: 'g' as const }],
      favourite: true,
      archived: true,
    };
    await db.foods.update('ndb-901', own);
    const entry: FoodEntry = {
      id: 'e1', date: '2026-12-20', timeZone: 'Europe/Prague', time: null, meal: 'lunch', foodId: 'ndb-901', name: 'Potravina 901',
      amount: 100, unit: 'g', portion: 'weighed', nutrients: { kcal: 100, proteinG: 5, fatG: 4, carbsG: 10, fibreG: 2 },
      quality: 'estimated', source: 'ndb', foodRevision: 1, schemaVersion: 1,
    };
    await db.foodEntries.add(entry);

    const newer = { ...ndbFood('901', { kcal: 120, fibreG: null }), ediblePortion: 0.7 };
    expect(await applyNdbImport(db, [newer, ndbFood('903')], '2.0')).toEqual({ ...NOTHING, added: 1, updated: 1 });
    expect(await db.foods.get('ndb-901')).toMatchObject({
      ...own,
      nutrients: { kcal: 120, fibreG: null },
      ediblePortion: 0.7,
      sourceRef: { ndbCode: '901', ndbVersion: '2.0' },
      revision: 2,
    });
    expect(await db.foodEntries.get('e1')).toEqual(entry);
  });

  it('works out alcohol filled in from the energy again, and invents none (g-4)', async () => {
    const db = freshDb();
    const drink = (code: string, kcal = 86) => ndbFood(code, { kcal, proteinG: 1, fatG: 0, carbsG: 3, fibreG: 0 });
    const alcohol = async (id: string) => (await db.foods.get(id))?.nutrients.alcoholG;
    await applyNdbImport(db, [drink('901'), drink('902'), drink('903')], '1.0');
    await db.foods.update('ndb-901', { 'nutrients.alcoholG': 10 });
    await db.foods.update('ndb-902', { 'nutrients.alcoholG': null });
    const items = [drink('901'), drink('902'), drink('903')];
    expect(await applyNdbImport(db, items, '1.0')).toEqual({ ...NOTHING, unchanged: 3 });

    await applyNdbImport(db, [drink('901', 100), drink('902', 100), drink('903', 100)], '2.0');
    expect([await alcohol('ndb-901'), await alcohol('ndb-902'), await alcohol('ndb-903')]).toEqual([12, null, undefined]);
    // Without a gap there is nothing to work it out from.
    await applyNdbImport(db, [drink('901', 16)], '3.0');
    expect(await alcohol('ndb-901')).toBeNull();
  });

  it('leaves a food whose source was changed to label or own (Q46)', async () => {
    const db = freshDb();
    await applyNdbImport(db, [ndbFood('901')], '1.0');
    await db.foods.update('ndb-901', { source: 'own', quality: 'assumed' });
    const before = await db.foods.get('ndb-901');
    expect(await applyNdbImport(db, [ndbFood('901', { kcal: 120 })], '2.0')).toEqual({ ...NOTHING, kept: 1 });
    expect(await db.foods.get('ndb-901')).toEqual(before);
  });

  it('recomputes a recipe once from all its new values, stamped just after the version it corrects (Q49, Q62)', async () => {
    const db = freshDb();
    await applyNdbImport(db, [ndbFood('901'), ndbFood('902')], '1.0');
    await db.foods.add(recipeOf('ndb-901', 'ndb-902'));
    const before = (await stamp(db, 'mix')) ?? 0;
    const result = await applyNdbImport(db, [ndbFood('901', { kcal: 200 }), ndbFood('902', { kcal: 300 })], '2.0');
    expect(result).toEqual({ ...NOTHING, updated: 2, recipes: 1 });
    expect(await db.foods.get('mix')).toMatchObject({ nutrients: { kcal: 250 }, revision: 2 });
    expect(await stamp(db, 'mix')).toBe(before + 1);
    expect(await stamp(db, 'ndb-901')).toBe(1);
  });

  it('names a recipe that cannot take the new values, and still imports', async () => {
    const db = freshDb();
    await applyNdbImport(db, [ndbFood('901')], '1.0');
    const dried = recipeOf('ndb-901');
    await db.foods.add({ ...dried, recipe: { ingredients: [], rawTotalG: 100, ...dried.recipe, cookedYieldG: 20 } });
    const result = await applyNdbImport(db, [ndbFood('901', { kcal: 300 })], '2.0');
    expect(result).toMatchObject({ updated: 1, recipes: 0, problems: [expect.stringContaining('the recipe Směs cannot take these values')] });
    expect((await db.foods.get('mix'))?.nutrients.kcal).toBe(porridge.nutrients.kcal);
  });

  it('writes nothing when one food is not valid', async () => {
    const db = freshDb();
    await expect(applyNdbImport(db, [ndbFood('901'), ndbFood('902', { kcal: 5000 })], '1.0')).rejects.toThrow('Potravina 902');
    expect(await db.foods.count()).toBe(0);
  });

  it('brings back a deleted food that is in the file, as a real change', async () => {
    const db = freshDb();
    await applyNdbImport(db, [ndbFood('901')], '1.0');
    await createFoodRepo(db).delete('ndb-901');
    expect(await applyNdbImport(db, [ndbFood('901')], '1.0')).toEqual({ ...NOTHING, added: 1 });
    expect(await stamp(db, 'ndb-901')).toBeGreaterThan(0);
  });
});

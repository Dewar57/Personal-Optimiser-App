import { describe, expect, it } from 'vitest';
import { PoeDb } from '../db.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { freshDb } from '../../test/db.ts';
import { fdcOats, labelMilk, mateEntry, mateLeaf, milkEntry, porridge, quickAdd } from '../../test/foodFixtures.ts';
import type { DrinkDensity } from '../schema/food.ts';
import { ValidationError } from '../validation.ts';
import { createFoodDayRepo } from './foodDayRepo.ts';
import { createFoodEntryRepo } from './foodEntryRepo.ts';
import { createFoodRepo, type FoodContent, type RecipeContent } from './foodRepo.ts';

describe('foodEntryRepo', () => {
  it('saves, replaces and deletes entries, and queues each for sync', async () => {
    const db = freshDb();
    await db.foods.put(labelMilk);
    const repo = createFoodEntryRepo(db);
    await repo.put(milkEntry);
    await repo.put({ ...quickAdd, date: '2026-12-19' });
    await repo.put({ ...milkEntry, time: '08:00' });
    expect((await repo.all()).map((e) => [e.id, e.time])).toEqual([
      [quickAdd.id, null],
      [milkEntry.id, '08:00'],
    ]);
    await repo.delete(quickAdd.id);
    expect(await repo.all()).toEqual([{ ...milkEntry, time: '08:00' }]);
    expect(await db.outbox.where('table').equals('foodEntries').count()).toBe(2);
    expect((await db.syncMeta.get(['foodEntries', quickAdd.id]))?.deleted).toBe(true);
  });

  it('rejects an invalid entry and one of an unknown food, writing nothing', async () => {
    const db = freshDb();
    const repo = createFoodEntryRepo(db);
    await expect(repo.put({ ...quickAdd, quality: 'measured' })).rejects.toThrow(ValidationError);
    await expect(repo.put(milkEntry)).rejects.toThrow(/unknown food milk-1/);
    expect(await repo.all()).toEqual([]);
    expect(await db.outbox.count()).toBe(0);
  });

  it('keeps an entry editable when its food is gone (Q16), but not moved to another missing food', async () => {
    const db = freshDb();
    await db.foodEntries.put(milkEntry); // as a backup import leaves it
    const repo = createFoodEntryRepo(db);
    await repo.put({ ...milkEntry, meal: 'snacks' });
    expect((await repo.all())[0]?.meal).toBe('snacks');
    await expect(repo.put({ ...milkEntry, foodId: 'gone' })).rejects.toThrow(/unknown food gone/);
  });

  describe('copy', () => {
    const to = { date: '2026-12-21', timeZone: 'Europe/London' };
    const ids = () => {
      let n = 0;
      return () => `copy-${String((n += 1))}`;
    };

    it('makes new entries with the current values of the food (Q55), and queues them for sync', async () => {
      const db = freshDb();
      await db.foods.put({ ...labelMilk, name: 'Mléko', nutrients: { ...labelMilk.nutrients, kcal: 50 }, revision: 3 });
      await db.foodEntries.bulkPut([milkEntry, quickAdd]);
      await db.outbox.clear();
      await createFoodEntryRepo(db).copy([milkEntry, quickAdd], to, ids());
      expect(await db.foodEntries.where('date').equals(to.date).toArray()).toEqual([
        { ...milkEntry, ...to, id: 'copy-1', name: 'Mléko', nutrients: { ...milkEntry.nutrients, kcal: 125 }, foodRevision: 3 },
        { ...quickAdd, ...to, id: 'copy-2' },
      ]);
      expect(await db.foodEntries.get(milkEntry.id)).toEqual(milkEntry);
      expect(await db.outbox.count()).toBe(2);
    });

    it('keeps the logged values when the food is gone (Q55) or no longer gives the unit (Q65)', async () => {
      const db = freshDb();
      const repo = createFoodEntryRepo(db);
      await repo.copy([milkEntry], to, ids());
      expect(await repo.all()).toEqual([{ ...milkEntry, ...to, id: 'copy-1' }]);

      await db.foods.put({ ...fdcOats, id: labelMilk.id, revision: 3 }); // now per 100 g, no density
      await repo.copy([milkEntry], to, () => 'copy-2');
      expect(await db.foodEntries.get('copy-2')).toEqual({ ...milkEntry, ...to, id: 'copy-2' });
    });

    it('copies a gourd of mate with its length and the current caffeine of the leaf (D36)', async () => {
      const db = freshDb();
      await db.foods.put({ ...mateLeaf, caffeineMgPerG: 8, revision: 2 });
      await createFoodEntryRepo(db).copy([mateEntry], to, ids());
      expect(await db.foodEntries.toArray()).toEqual([
        { ...mateEntry, ...to, id: 'copy-1', nutrients: { ...mateEntry.nutrients, caffeineMg: 400 }, foodRevision: 2 },
      ]);
    });

    it('writes nothing when one copy would be invalid', async () => {
      const db = freshDb();
      await db.foods.put({ ...labelMilk, nutrients: { ...labelMilk.nutrients, caffeineMg: 900 }, revision: 3 });
      const repo = createFoodEntryRepo(db);
      await expect(repo.copy([quickAdd, milkEntry], to, ids())).rejects.toThrow(ValidationError);
      expect(await repo.all()).toEqual([]);
    });
  });
});

describe('foodDayRepo', () => {
  it('marks, re-marks and clears a day', async () => {
    const db = freshDb();
    const repo = createFoodDayRepo(db);
    await repo.setStatus('2026-12-19', 'incomplete');
    await repo.setStatus('2026-12-19', 'complete');
    expect(await repo.all()).toEqual([{ date: '2026-12-19', status: 'complete', schemaVersion: 1 }]);
    await repo.setStatus('2026-12-19', null);
    expect(await repo.all()).toEqual([]);
    expect((await db.syncMeta.get(['foodDays', '2026-12-19']))?.deleted).toBe(true);
    await expect(repo.setStatus('2026-02-30', 'complete')).rejects.toThrow(ValidationError);
  });
});

describe('foodRepo', () => {
  const bread: FoodContent = {
    id: 'bread-1',
    kind: 'food',
    name: 'Chléb',
    basis: '100g',
    nutrients: { kcal: 240, proteinG: 8, fatG: 1, carbsG: 48, fibreG: null },
    servings: [],
    source: 'label',
    quality: 'measured',
  };
  const NOW = Date.parse('2026-12-21T12:00:00.000Z');
  let n = 0;
  /** The library with milk (revision 2), and milk logged twice. */
  async function seeded(nowMs = NOW) {
    const db = new PoeDb(`poe-food-repo-${String(++n)}`, SCHEMA_STEPS, { nowMs: () => nowMs });
    await db.foods.bulkPut([fdcOats, labelMilk, porridge]);
    await db.foodEntries.bulkPut([milkEntry, { ...milkEntry, id: 'milk-2', amount: 100, portion: 'weighed', quality: 'measured' }, quickAdd]);
    return { db, repo: createFoodRepo(db) };
  }
  /** Milk as the editor saves it, with other nutrients. */
  const milk = (change: Partial<FoodContent> = {}): FoodContent => {
    const { id, kind, name, barcode, basis, densityGPerMl, densityQuality, servings, source, quality } = labelMilk;
    return {
      ...{ id, kind, name, basis, servings, source, quality, nutrients: labelMilk.nutrients },
      ...(barcode !== undefined && { barcode }),
      ...(densityGPerMl !== undefined && { densityGPerMl }),
      ...(densityQuality !== undefined && { densityQuality }),
      ...change,
    };
  };
  const richer = { ...labelMilk.nutrients, kcal: 60, fatG: 3 };

  it('adds a food at revision 1, once per id', async () => {
    const { db, repo } = await seeded();
    const options = { basedOn: null, updateEntries: false };
    const saved = await repo.save(bread, options);
    expect(saved).toEqual({
      ...bread,
      favourite: false,
      archived: false,
      revision: 1,
      createdAt: '2026-12-21T12:00:00.000Z',
      updatedAt: '2026-12-21T12:00:00.000Z',
      schemaVersion: 1,
    });
    // A double tap on Save.
    expect(await repo.save(bread, options)).toEqual(saved);
    expect(await repo.get(bread.id)).toEqual(saved);
    expect(await db.outbox.get(['foods', bread.id])).toBeDefined();
  });

  it('bumps the revision of a changed food only, and leaves past entries alone (Q6)', async () => {
    const { db, repo } = await seeded();
    const before = await db.foodEntries.toArray();
    expect(await repo.save(milk(), { basedOn: 2, updateEntries: false })).toEqual(labelMilk);
    const saved = await repo.save(milk({ nutrients: richer }), { basedOn: 2, updateEntries: false });
    expect(saved).toEqual({ ...labelMilk, nutrients: richer, revision: 3, updatedAt: '2026-12-21T12:00:00.000Z' });
    expect(await db.foodEntries.toArray()).toEqual(before);
  });

  it('updates past entries when asked: values, name, quality and source, but not the amount', async () => {
    const { db, repo } = await seeded();
    await repo.save(milk({ name: 'Mléko plnotučné', nutrients: richer, source: 'own', quality: 'assumed' }), {
      basedOn: 2,
      updateEntries: true,
    });
    expect(await db.foodEntries.get(milkEntry.id)).toEqual({
      ...milkEntry,
      name: 'Mléko plnotučné',
      nutrients: { kcal: 150, proteinG: 8.5, fatG: 7.5, carbsG: 12.25, fibreG: null },
      quality: 'assumed',
      source: 'own',
      foodRevision: 3,
    });
    expect(await db.foodEntries.get('milk-2')).toMatchObject({ amount: 100, portion: 'weighed', nutrients: { kcal: 60 }, foodRevision: 3 });
    expect(await db.foodEntries.get(quickAdd.id)).toEqual(quickAdd);
  });

  it('updates the caffeine of past gourds of mate from their grams, and keeps their length (D36)', async () => {
    const { db, repo } = await seeded();
    await db.foods.put(mateLeaf);
    await db.foodEntries.put(mateEntry);
    const { favourite, archived, revision, createdAt, updatedAt, schemaVersion, ...content } = mateLeaf;
    expect([favourite, archived, revision, schemaVersion, createdAt === updatedAt]).toEqual([false, false, 1, 1, true]);
    expect(await repo.save({ ...content, caffeineMgPerG: 10 }, { basedOn: 1, updateEntries: true })).toMatchObject({ caffeineMgPerG: 10, revision: 2 });
    expect(await db.foodEntries.get(mateEntry.id)).toEqual({ ...mateEntry, nutrients: { ...mateEntry.nutrients, caffeineMg: 500 }, foodRevision: 2 });
  });

  it('caps an updated entry at its portion, and can update after an earlier save without a new revision', async () => {
    const { db, repo } = await seeded();
    await repo.save(milk({ nutrients: richer }), { basedOn: 2, updateEntries: false });
    expect(await repo.save(milk({ nutrients: richer }), { basedOn: 3, updateEntries: true })).toMatchObject({ revision: 3 });
    const entries = await db.foodEntries.where('foodId').equals(labelMilk.id).toArray();
    expect(entries.map((e) => [e.portion, e.quality, e.nutrients.kcal, e.foodRevision]).sort()).toEqual([
      ['serving', 'estimated', 150, 3],
      ['weighed', 'measured', 60, 3],
    ]);
  });

  it('keeps entries in a unit the food can no longer give (Q14)', async () => {
    const { db, repo } = await seeded();
    const solid = milk({ basis: '100g', servings: [], densityGPerMl: null, densityQuality: undefined });
    const before = await db.foodEntries.toArray();
    await repo.save(solid, { basedOn: 2, updateEntries: true });
    expect(await db.foodEntries.toArray()).toEqual(before);
  });

  it('counts the quality of the density in an updated entry that is converted with it (Q60)', async () => {
    const { db, repo } = await seeded();
    // Logged in g, before the drink was changed to per 100 ml.
    await db.foodEntries.put({ ...milkEntry, id: 'grams', amount: 103, unit: 'g', portion: 'weighed' });
    await repo.save(milk({ densityQuality: 'assumed' }), { basedOn: 2, updateEntries: true });
    expect(await db.foodEntries.get('grams')).toMatchObject({ quality: 'assumed', foodRevision: 3 });
    expect(await db.foodEntries.get('milk-2')).toMatchObject({ unit: 'ml', quality: 'measured', foodRevision: 3 });
  });

  it('writes nothing when the food or one of its entries would be invalid', async () => {
    const { db, repo } = await seeded();
    await expect(
      repo.save(milk({ nutrients: { ...richer, sugarsG: 90 } }), { basedOn: 2, updateEntries: false }),
    ).rejects.toThrow(/sugars exceed carbohydrate/);
    // 250 ml of it would hold 2,500 mg caffeine: over the cap of an entry.
    await expect(
      repo.save(milk({ nutrients: { ...richer, caffeineMg: 1000 } }), { basedOn: 2, updateEntries: true }),
    ).rejects.toThrow(/the entry of 2026-12-20 cannot take these values \(nutrients.caffeineMg/);
    expect(await repo.get(labelMilk.id)).toEqual(labelMilk);
    expect(await db.foodEntries.get(milkEntry.id)).toEqual(milkEntry);
  });

  it('does not overwrite a food changed or deleted while it was being edited', async () => {
    const { db, repo } = await seeded();
    const options = { basedOn: 1, updateEntries: false };
    await expect(repo.save(milk({ nutrients: richer }), options)).rejects.toThrow(/changed while you were editing/);
    await expect(repo.save(bread, options)).rejects.toThrow(/deleted while you were editing/);
    expect(await db.foods.count()).toBe(3);
  });

  it('recomputes the recipes that use a changed food, and leaves entries of them alone (Q49)', async () => {
    const { db, repo } = await seeded();
    const logged = { ...milkEntry, id: 'porridge-1', foodId: porridge.id, name: porridge.name, amount: 100, unit: 'g', source: 'recipe', foodRevision: 1 } as const;
    await db.foodEntries.put(logged);
    await repo.save(milk({ nutrients: { ...richer, fibreG: 0 } }), { basedOn: 2, updateEntries: true });
    const recipe = await repo.get(porridge.id);
    expect(recipe).toMatchObject({ revision: 2, quality: 'estimated', updatedAt: '2026-12-21T12:00:00.000Z', recipe: { rawTotalG: 337.5, cookedYieldG: 360 } });
    expect(recipe?.nutrients.kcal).toBeCloseTo((379 * 0.8 + 60 * 2.5) / 3.6, 5);
    expect(recipe?.nutrients.fibreG).toBeCloseTo(8 / 3.6, 5);
    expect(await db.foodEntries.get(logged.id)).toEqual(logged);
    expect(await db.outbox.get(['foods', porridge.id])).toBeDefined();
    // Nothing that the recipe takes over changed: no new revision.
    await repo.save(milk({ name: 'Mléko', nutrients: { ...richer, fibreG: 0 } }), { basedOn: 3, updateEntries: false });
    expect((await repo.get(porridge.id))?.revision).toBe(2);
  });

  it('stamps a recomputed recipe just after the version it corrects, and the food with the current time (Q62)', async () => {
    const { db, repo } = await seeded();
    const stamp = async (id: string) => (await db.syncMeta.get(['foods', id]))?.updatedAt;
    await db.syncMeta.toCollection().modify({ updatedAt: 5_000 });
    await repo.save(milk({ nutrients: richer }), { basedOn: 2, updateEntries: false });
    expect(await stamp(porridge.id)).toBe(5_001);
    expect(await stamp(labelMilk.id)).toBeGreaterThanOrEqual(NOW);
    // Saving the recipe itself is the owner's edit.
    const opened = await repo.get(porridge.id);
    if (opened?.recipe === undefined) throw new Error('no porridge');
    const { id, servings, recipe } = opened;
    await repo.saveRecipe({ id, name: 'Kaše', servings, recipe }, { basedOn: opened, updateEntries: false, densities: new Map() });
    expect(await stamp(porridge.id)).toBeGreaterThan(NOW);
  });

  it('keeps a recipe that cannot be recomputed, and refuses values it cannot take', async () => {
    const { db, repo } = await seeded();
    // Milk per 100 g: its millilitres in the recipe mean nothing any more.
    await repo.save(milk({ basis: '100g', servings: [], densityGPerMl: null, densityQuality: undefined }), { basedOn: 2, updateEntries: false });
    expect(await repo.get(porridge.id)).toEqual(porridge);

    const dried: FoodContent = { ...bread, id: 'dried', nutrients: { ...bread.nutrients, kcal: 50, carbsG: 10 } };
    await repo.save(dried, { basedOn: null, updateEntries: false });
    await db.foods.put({ ...porridge, id: 'chips', name: 'Chipsy', recipe: { ingredients: [{ foodId: 'dried', amount: 1000, unit: 'g' }], rawTotalG: 1000, cookedYieldG: 200 } });
    await expect(
      repo.save({ ...dried, nutrients: { ...dried.nutrients, carbsG: 48 } }, { basedOn: 1, updateEntries: false }),
    ).rejects.toThrow(/the recipe Chipsy cannot take these values \(nutrients/);
    expect((await repo.get('dried'))?.nutrients.carbsG).toBe(10);
  });

  describe('saveRecipe', () => {
    const drink = { ...labelMilk, id: 'juice', name: 'Džus', barcode: undefined, densityGPerMl: null, densityQuality: undefined };
    const weighed = (densityGPerMl: number): DrinkDensity => ({ densityGPerMl, densityQuality: 'measured' });
    const g = (foodId: string, amount: number, unit: 'g' | 'ml' = 'g') => ({ foodId, amount, unit });
    const content = (recipe: RecipeContent['recipe']): RecipeContent => ({ id: 'soup', name: 'Polévka', servings: [], recipe });
    const fresh = { basedOn: null, updateEntries: false, densities: new Map<string, DrinkDensity>() };

    it('computes the values, the quality and the raw total, once per id', async () => {
      const { repo } = await seeded();
      const soup = content({ ingredients: [g(fdcOats.id, 100)], rawTotalG: null, cookedYieldG: 400 });
      const saved = await repo.saveRecipe(soup, fresh);
      expect(saved).toMatchObject({ kind: 'recipe', source: 'recipe', basis: '100g', quality: 'estimated', revision: 1, recipe: { rawTotalG: 100 } });
      // What the oats lack is not known, and an optional one is left out.
      expect(saved.nutrients).toEqual({ kcal: 94.75, proteinG: 3.3, fatG: 1.625, carbsG: 15, fibreG: 2.5, caffeineMg: 0 });
      expect(await repo.saveRecipe(soup, fresh)).toEqual(saved);
    });

    it('hides floating-point noise that would pass the bound of 902 kcal', async () => {
      const { db, repo } = await seeded();
      await db.foods.put({ ...fdcOats, id: 'lard', nutrients: { kcal: 902, proteinG: 0, fatG: 100, carbsG: 0, fibreG: 0 } });
      // Unrounded, this is 902.0000000000001.
      const saved = await repo.saveRecipe(content({ ingredients: [g('lard', 0.1), g('lard', 0.7)], rawTotalG: null }), fresh);
      expect(saved).toMatchObject({ nutrients: { kcal: 902, fatG: 100 }, recipe: { rawTotalG: 0.8 } });
    });

    it('stores a raw total only when it is known (Q27, Q52)', async () => {
      const { db, repo } = await seeded();
      await db.foods.put(drink);
      const ingredients = [g(fdcOats.id, 100), g('juice', 200, 'ml')];
      expect((await repo.saveRecipe(content({ ingredients, rawTotalG: null, cookedYieldG: 250 }), fresh)).recipe?.rawTotalG).toBeNull();
      expect((await repo.saveRecipe({ ...content({ ingredients, rawTotalG: 310 }), id: 'b' }, fresh)).recipe).toEqual({ ingredients, rawTotalG: 310 });
      await expect(repo.saveRecipe({ ...content({ ingredients, rawTotalG: null }), id: 'c' }, fresh)).rejects.toThrow(/unknownRawWeight juice/);
      expect(await repo.get('c')).toBeUndefined();
    });

    it('stores a typed density on the drink, and recomputes other recipes with it', async () => {
      const { db, repo } = await seeded();
      await db.foods.put(drink);
      const soup = content({ ingredients: [g('juice', 200, 'ml')], rawTotalG: 190 });
      await repo.saveRecipe(soup, fresh);
      const saved = await repo.saveRecipe({ ...soup, id: 'other' }, { ...fresh, densities: new Map([['juice', weighed(1.05)], [labelMilk.id, weighed(2)]]) });
      expect(saved.recipe?.rawTotalG).toBe(210);
      expect(await repo.get('juice')).toMatchObject({ densityGPerMl: 1.05, densityQuality: 'measured', revision: 3 });
      expect(await repo.get('soup')).toMatchObject({ revision: 2, recipe: { rawTotalG: 210 } });
      // A density the drink already has stays.
      expect(await repo.get(labelMilk.id)).toEqual(labelMilk);
    });

    it('stores a density typed while editing a recipe that uses the drink, as one new revision', async () => {
      const { db, repo } = await seeded();
      await db.foods.put(drink);
      const soup = content({ ingredients: [g('juice', 200, 'ml')], rawTotalG: 190 });
      const first = await repo.saveRecipe(soup, fresh);
      const saved = await repo.saveRecipe({ ...soup, name: 'Vývar' }, { ...fresh, basedOn: first, densities: new Map([['juice', weighed(1.05)]]) });
      expect(saved).toMatchObject({ name: 'Vývar', revision: 2, recipe: { rawTotalG: 210 } });
    });

    it('rolls a typed density back when the recipe is refused', async () => {
      const { db, repo } = await seeded();
      await db.foods.put(drink);
      await repo.saveRecipe(content({ ingredients: [g('juice', 200, 'ml')], rawTotalG: 190 }), fresh);
      const before = await db.foods.toArray();
      const densities = new Map([['juice', weighed(1.05)]]);
      // Refused after the density was written: 210 g of juice cannot cook down to 1 g.
      const refused = { ...content({ ingredients: [g('juice', 200, 'ml')], rawTotalG: null, cookedYieldG: 1 }), id: 'syrup' };
      await expect(repo.saveRecipe(refused, { ...fresh, densities })).rejects.toThrow(/kcal/);
      const nested = { ...refused, recipe: { ingredients: [g('juice', 200, 'ml'), g(porridge.id, 10)], rawTotalG: null } };
      await expect(repo.saveRecipe(nested, { ...fresh, densities })).rejects.toThrow(/is a recipe/);
      // Neither the drink nor the other recipe that uses it changed.
      expect(await db.foods.toArray()).toEqual(before);
      expect((await repo.get('juice'))?.densityGPerMl).toBeNull();
    });

    it('is assumed when one ingredient is (Q13)', async () => {
      const { repo } = await seeded();
      await repo.save({ ...bread, source: 'own', quality: 'assumed' }, { basedOn: null, updateEntries: false });
      const saved = await repo.saveRecipe(content({ ingredients: [g(fdcOats.id, 100), g(bread.id, 1)], rawTotalG: null }), fresh);
      expect(saved.quality).toBe('assumed');
    });

    it('is assumed when its weight rests on an estimated density, and so are the other recipes (Q60)', async () => {
      const { db, repo } = await seeded();
      await db.foods.put(drink);
      const soup = content({ ingredients: [g('juice', 200, 'ml')], rawTotalG: 190 });
      expect((await repo.saveRecipe(soup, fresh)).quality).toBe('estimated');
      const densities = new Map([['juice', { ...weighed(1.05), densityQuality: 'assumed' as const }]]);
      expect((await repo.saveRecipe({ ...soup, id: 'other' }, { ...fresh, densities })).quality).toBe('assumed');
      expect((await repo.get('soup'))?.quality).toBe('assumed');
    });

    it('does not refuse sugars or saturates that only label rounding puts above their total', async () => {
      const { repo } = await seeded();
      // Within the slack of a label; cooked down to a fifth, 1 g becomes 5 g.
      const nutrients = { ...bread.nutrients, kcal: 60, carbsG: 10, sugarsG: 11, fatG: 1, saturatedFatG: 2 };
      await repo.save({ ...bread, nutrients }, { basedOn: null, updateEntries: false });
      const jam = content({ ingredients: [g(bread.id, 1000)], rawTotalG: null, cookedYieldG: 200 });
      expect((await repo.saveRecipe(jam, fresh)).nutrients).toMatchObject({ carbsG: 50, sugarsG: 55, fatG: 5, saturatedFatG: 10 });
      // Nor does the recipe then block a change of the food.
      await repo.save({ ...bread, nutrients: { ...nutrients, kcal: 61 } }, { basedOn: 1, updateEntries: false });
      expect((await repo.get('soup'))?.nutrients.kcal).toBe(305);
    });

    it('refuses to overwrite a weighed raw total changed since the edit started', async () => {
      const { db, repo } = await seeded();
      await db.foods.put(drink);
      const soup = content({ ingredients: [g('juice', 200, 'ml')], rawTotalG: 190 });
      const opened = await repo.saveRecipe(soup, fresh);
      const theirs: typeof opened = { ...opened, revision: 2, recipe: { ingredients: soup.recipe.ingredients, rawTotalG: 230 } };
      await db.foods.put(theirs); // as sync brings it in
      const mine = { ...soup, name: 'Vývar' };
      await expect(repo.saveRecipe(mine, { ...fresh, basedOn: opened })).rejects.toThrow(/recipe was changed while you were editing it/);
      expect(await repo.get('soup')).toEqual(theirs);

      const reweighed = { ...soup, recipe: { ...soup.recipe, rawTotalG: 240 } };
      const saved = await repo.saveRecipe(reweighed, { ...fresh, basedOn: theirs });
      expect(saved).toMatchObject({ revision: 3, recipe: { rawTotalG: 240 } });
      // A double tap on Save.
      expect(await repo.saveRecipe(reweighed, { ...fresh, basedOn: theirs })).toEqual(saved);
    });

    it('goes on after the drink got a density meanwhile: the raw total is then computed', async () => {
      const { db, repo } = await seeded();
      await db.foods.put(drink);
      const soup = content({ ingredients: [g('juice', 200, 'ml')], rawTotalG: 190 });
      const opened = await repo.saveRecipe(soup, fresh);
      const { id, kind, name, basis, nutrients, servings, source, quality } = drink;
      await repo.save({ id, kind, name, basis, nutrients, servings, source, quality, ...weighed(1.05) }, { basedOn: 2, updateEntries: false });
      expect((await repo.get('soup'))?.recipe?.rawTotalG).toBe(210);
      expect(await repo.saveRecipe({ ...soup, name: 'Vývar' }, { ...fresh, basedOn: opened })).toMatchObject({ name: 'Vývar', recipe: { rawTotalG: 210 } });
    });

    it('refuses a raw total below the known ingredient weights (Q58)', async () => {
      const { db, repo } = await seeded();
      await db.foods.put(drink);
      const soup = content({ ingredients: [g(fdcOats.id, 100), g('juice', 200, 'ml')], rawTotalG: 90, cookedYieldG: 250 });
      await expect(repo.saveRecipe(soup, fresh)).rejects.toThrow(/rawTotalTooLow/);
      expect(await repo.get('soup')).toBeUndefined();
    });

    it('takes foods only, and only ones in the library (Q50)', async () => {
      const { repo } = await seeded();
      await expect(repo.saveRecipe(content({ ingredients: [g(porridge.id, 100)], rawTotalG: null }), fresh)).rejects.toThrow(/Ovesná kaše is a recipe/);
      await expect(repo.saveRecipe(content({ ingredients: [g('gone', 100)], rawTotalG: null }), fresh)).rejects.toThrow(/missingFood gone/);
    });

    it('goes on after an ingredient changed, but not after the recipe itself did', async () => {
      const { db, repo } = await seeded();
      const edited: RecipeContent = { id: porridge.id, name: 'Kaše', servings: porridge.servings, recipe: { ingredients: porridge.recipe?.ingredients ?? [], rawTotalG: null, cookedYieldG: 400 } };
      const options = { ...fresh, basedOn: porridge };
      await repo.save(milk({ nutrients: richer }), { basedOn: 2, updateEntries: false });
      expect(await repo.saveRecipe(edited, options)).toMatchObject({ name: 'Kaše', revision: 3 });
      await db.foods.put({ ...porridge, name: 'Jiná kaše' });
      await expect(repo.saveRecipe(edited, options)).rejects.toThrow(/recipe was changed while you were editing it/);
      await db.foods.delete(porridge.id);
      await expect(repo.saveRecipe(edited, options)).rejects.toThrow(/recipe was deleted while/);
    });

    it('updates past entries when asked (Q6)', async () => {
      const { db, repo } = await seeded();
      const entry = { ...milkEntry, id: 'soup-1', foodId: 'soup', name: 'x', amount: 200, unit: 'g', source: 'recipe', foodRevision: 1 } as const;
      await db.foodEntries.put(entry);
      const soup = content({ ingredients: [g(fdcOats.id, 100)], rawTotalG: null, cookedYieldG: 400 });
      await repo.saveRecipe(soup, { ...fresh, updateEntries: true });
      expect(await db.foodEntries.get('soup-1')).toMatchObject({ name: 'Polévka', amount: 200, nutrients: { kcal: 189.5 } });
    });
  });

  it('finds a food by its barcode, a UPC-A also as EAN-13; archived ones only when there is no other (Q77)', async () => {
    const db = freshDb();
    const repo = createFoodRepo(db);
    const barcode = labelMilk.barcode ?? '';
    const found = async (code = barcode) => (await repo.findByBarcode(code)).map((f) => f.id);
    expect(await found()).toEqual([]);
    const older = { ...labelMilk, id: 'milk-0', updatedAt: '2026-12-21T10:30:00.000Z' };
    const newer = { ...labelMilk, id: 'milk-2', updatedAt: '2026-12-21T12:00:00.000Z' };
    await db.foods.bulkPut([older, newer, labelMilk, { ...labelMilk, id: 'upc', barcode: '036000291452' }]);
    expect(await found()).toEqual(['milk-2', 'milk-1', 'milk-0']);
    await db.foods.bulkPut([{ ...newer, archived: true }, { ...labelMilk, archived: true }]);
    expect(await found()).toEqual(['milk-0']);
    await db.foods.put({ ...older, archived: true });
    expect(await found()).toEqual(['milk-2', 'milk-1', 'milk-0']);
    expect(await found('0036000291452')).toEqual(['upc']);
  });

  it('marks favourites and archived foods without a new revision', async () => {
    const { repo } = await seeded();
    await repo.setFavourite(fdcOats.id, true);
    await repo.setArchived(fdcOats.id, true);
    expect(await repo.get(fdcOats.id)).toEqual({ ...fdcOats, favourite: true, archived: true, updatedAt: '2026-12-21T12:00:00.000Z' });
    await expect(repo.setFavourite('gone', true)).rejects.toThrow(/no food gone/);
    // The clock was set back: still not updated before it was created.
    const early = await seeded(Date.parse('2026-01-01T00:00:00Z'));
    await early.repo.setFavourite(fdcOats.id, true);
    expect((await early.repo.get(fdcOats.id))?.updatedAt).toBe(fdcOats.createdAt);
  });

  it('deletes a food that nothing uses, and archives one that an entry or a recipe uses (Q47)', async () => {
    const { db, repo } = await seeded();
    const entries = await db.foodEntries.toArray();
    await repo.delete(labelMilk.id);
    await repo.delete(fdcOats.id); // only in the recipe
    expect(await repo.get(labelMilk.id)).toMatchObject({ archived: true, nutrients: labelMilk.nutrients, revision: labelMilk.revision });
    expect((await repo.get(fdcOats.id))?.archived).toBe(true);
    expect(await db.foodEntries.toArray()).toEqual(entries);
    expect(await repo.get(porridge.id)).toEqual(porridge);
    await repo.delete(porridge.id);
    await repo.delete(fdcOats.id);
    expect(await db.foods.toCollection().primaryKeys()).toEqual([labelMilk.id]);
    expect((await db.syncMeta.get(['foods', fdcOats.id]))?.deleted).toBe(true);
  });
});

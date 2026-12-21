import { describe, expect, it } from 'vitest';
import { PoeDb } from '../db.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { freshDb } from '../../test/db.ts';
import { fdcOats, labelMilk, milkEntry, porridge, quickAdd } from '../../test/foodFixtures.ts';
import { ValidationError } from '../validation.ts';
import { createFoodDayRepo } from './foodDayRepo.ts';
import { createFoodEntryRepo } from './foodEntryRepo.ts';
import { createFoodRepo, type FoodContent } from './foodRepo.ts';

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
    const { id, kind, name, barcode, basis, densityGPerMl, servings, source, quality } = labelMilk;
    return {
      ...{ id, kind, name, basis, servings, source, quality, nutrients: labelMilk.nutrients },
      ...(barcode !== undefined && { barcode }),
      ...(densityGPerMl !== undefined && { densityGPerMl }),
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
    const solid = milk({ basis: '100g', servings: [], densityGPerMl: null });
    const before = await db.foodEntries.toArray();
    await repo.save(solid, { basedOn: 2, updateEntries: true });
    expect(await db.foodEntries.toArray()).toEqual(before);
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

  it('deletes only a food that no entry and no recipe uses', async () => {
    const { db, repo } = await seeded();
    await expect(repo.delete(labelMilk.id)).rejects.toThrow(/used by 2 log entries and 1 recipe; archive it instead/);
    await expect(repo.delete(fdcOats.id)).rejects.toThrow(/used by 1 recipe/);
    await repo.delete(porridge.id);
    await repo.delete(fdcOats.id);
    expect(await db.foods.toCollection().primaryKeys()).toEqual([labelMilk.id]);
    expect((await db.syncMeta.get(['foods', fdcOats.id]))?.deleted).toBe(true);
  });
});

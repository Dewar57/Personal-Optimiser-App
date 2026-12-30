// Taking a delete back (design step 1, §6), in the repositories. Each table
// through its screen: `src/components/undo.test.tsx`; between two devices:
// `src/storage/sync/convergence.test.ts`.
import { describe, expect, it } from 'vitest';
import { freshDb } from '../test/db.ts';
import { fdcOats, labelMilk, milkEntry, porridge } from '../test/foodFixtures.ts';
import { createExerciseRepo } from './repos/exerciseRepo.ts';
import { createFoodEntryRepo } from './repos/foodEntryRepo.ts';
import { createFoodRepo } from './repos/foodRepo.ts';
import { createRoutineRepo } from './repos/routineRepo.ts';
import type { Food } from './schema/food.ts';
import type { Exercise } from './schema/strength.ts';
import type { Deleted } from './undo.ts';

const dip: Exercise = {
  id: 'dip',
  name: 'Dip',
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: [] },
  archived: false,
  origin: 'user',
  schemaVersion: 1,
};

function present<T extends object>(deleted: Deleted<T> | null): Deleted<T> {
  if (deleted === null) throw new Error('Nothing was deleted');
  return deleted;
}

describe('a delete that can be taken back', () => {
  it('gives back the record as stored, and queues the delete and the Undo for sync', async () => {
    const db = freshDb();
    const repo = createRoutineRepo(db);
    const routine = { id: 'r1', name: 'Push', archived: false, items: [], schemaVersion: 1 as const };
    await repo.put(routine);
    const deleted = present(await repo.delete('r1'));
    expect(deleted).toMatchObject({ record: routine, how: 'deleted' });
    const after = await db.syncMeta.get(['routines', 'r1']);
    expect(after?.deleted).toBe(true);
    expect(await deleted.undo()).toBe('restored');
    const undone = await db.syncMeta.get(['routines', 'r1']);
    expect(undone?.deleted).toBe(false);
    // Newer than the delete, so it wins on a device that has the delete already.
    expect(undone?.updatedAt).toBeGreaterThan(after?.updatedAt ?? Infinity);
    expect(await db.outbox.get(['routines', 'r1'])).toMatchObject({ updatedAt: undone?.updatedAt });
  });

  it('is null when there is nothing to delete, and then queues nothing', async () => {
    const db = freshDb();
    expect(await createRoutineRepo(db).delete('gone')).toBeNull();
    expect(await createFoodRepo(db).delete('gone')).toBeNull();
    expect(await db.outbox.count()).toBe(0);
  });

  it('writes nothing over a record that exists again, not even the same one', async () => {
    const db = freshDb();
    const repo = createExerciseRepo(db);
    await repo.put(dip);
    const deleted = present(await repo.delete(dip.id));
    await repo.put(dip);
    const before = await db.syncMeta.toArray();
    expect(await deleted.undo()).toBe('exists');
    expect(await db.syncMeta.toArray()).toEqual(before);
  });

  it('is checked like any other save: a name that is taken by now is refused', async () => {
    const db = freshDb();
    const repo = createExerciseRepo(db);
    await repo.put(dip);
    const deleted = present(await repo.delete(dip.id));
    await repo.put({ ...dip, id: 'other', name: 'dip' });
    await expect(deleted.undo()).rejects.toThrow(/"dip" already exists/);
    expect((await repo.all()).map((e) => e.id)).toEqual(['other']);
  });
});

describe('a food entry', () => {
  it('comes back when its food is gone, and leaves an archived food in the archive', async () => {
    const db = freshDb();
    const repo = createFoodEntryRepo(db);
    await db.foodEntries.put(milkEntry);
    expect(await present(await repo.delete(milkEntry.id)).undo()).toBe('restored');
    expect(await repo.all()).toEqual([milkEntry]);

    const archived: Food = { ...labelMilk, archived: true };
    await db.foods.put(archived);
    expect(await present(await repo.delete(milkEntry.id)).undo()).toBe('restored');
    expect(await db.foods.toArray()).toEqual([archived]);
  });
});

describe('a food', () => {
  it('comes back as it was, with its dates and revision', async () => {
    const db = freshDb();
    await db.foods.put(labelMilk);
    const deleted = present(await createFoodRepo(db).delete(labelMilk.id));
    expect(await db.foods.count()).toBe(0);
    expect(await deleted.undo()).toBe('restored');
    expect(await db.foods.toArray()).toEqual([labelMilk]);
  });

  it('in use goes to the archive and out of it again; a change made meanwhile stays', async () => {
    const db = freshDb();
    const repo = createFoodRepo(db);
    await db.foods.put(labelMilk);
    await db.foodEntries.put(milkEntry);
    const deleted = present(await repo.delete(labelMilk.id));
    expect(deleted.how).toBe('archived');
    await repo.setFavourite(labelMilk.id, false);
    expect(await deleted.undo()).toBe('restored');
    expect(await repo.get(labelMilk.id)).toMatchObject({ archived: false, favourite: false, revision: labelMilk.revision });
    // In the library again: a second Undo has nothing to do.
    expect(await deleted.undo()).toBe('exists');
  });

  it('that was in the archive already is not taken out of it', async () => {
    const db = freshDb();
    const archived: Food = { ...labelMilk, archived: true };
    await db.foods.put(archived);
    await db.foodEntries.put(milkEntry);
    expect(await createFoodRepo(db).delete(labelMilk.id)).toBeNull();
    expect(await db.foods.toArray()).toEqual([archived]);
  });

  it('archived here and deleted elsewhere meanwhile comes back whole', async () => {
    const db = freshDb();
    await db.foods.put(labelMilk);
    await db.foodEntries.put(milkEntry);
    const deleted = present(await createFoodRepo(db).delete(labelMilk.id));
    await db.foods.delete(labelMilk.id);
    expect(await deleted.undo()).toBe('restored');
    expect(await db.foods.toArray()).toEqual([labelMilk]);
  });

  it('a recipe comes back with the values its foods have by then', async () => {
    const db = freshDb();
    const repo = createFoodRepo(db);
    await db.foods.bulkPut([fdcOats, labelMilk]);
    const recipe = porridge.recipe;
    if (recipe === undefined) throw new Error('fixture');
    const saved = await repo.saveRecipe({ id: porridge.id, name: porridge.name, servings: [], recipe: { ...recipe, rawTotalG: null } }, { basedOn: null, updateEntries: false, densities: new Map() });
    expect(await present(await repo.delete(saved.id)).undo()).toBe('restored');
    expect(await repo.get(saved.id)).toEqual(saved);

    const deleted = present(await repo.delete(saved.id));
    await db.foods.put({ ...fdcOats, nutrients: { ...fdcOats.nutrients, kcal: 279 }, revision: 2 });
    expect(await deleted.undo()).toBe('restored');
    const back = await repo.get(saved.id);
    expect(back?.nutrients.kcal).toBeCloseTo((279 * 0.8 + 47 * 2.5) / 3.6, 5);
    expect(back?.revision).toBe(saved.revision + 1);
  });
});

describe('a logged entry that can be taken back (design step 2, §3)', () => {
  async function log() {
    const db = freshDb();
    await db.foods.put(labelMilk);
    return { db, logged: await createFoodEntryRepo(db).log(milkEntry) };
  }

  it('is saved like any other, and its Undo is a normal delete for sync', async () => {
    const { db, logged } = await log();
    expect(await db.foodEntries.toArray()).toEqual([milkEntry]);
    const before = await db.syncMeta.get(['foodEntries', milkEntry.id]);
    expect(before?.deleted).toBe(false);
    expect(await logged.undo()).toBe('removed');
    expect(await db.foodEntries.count()).toBe(0);
    const after = await db.syncMeta.get(['foodEntries', milkEntry.id]);
    expect(after?.deleted).toBe(true);
    expect(after?.updatedAt).toBeGreaterThan(before?.updatedAt ?? Infinity);
    expect(await logged.undo()).toBe('gone');
    expect(await db.syncMeta.get(['foodEntries', milkEntry.id])).toEqual(after);
  });

  it('stays when it was changed meanwhile, and nothing is queued', async () => {
    const { db, logged } = await log();
    const changed = { ...milkEntry, time: '08:00' };
    await db.foodEntries.put(changed);
    const before = await db.syncMeta.toArray();
    expect(await logged.undo()).toBe('changed');
    expect(await db.foodEntries.toArray()).toEqual([changed]);
    expect(await db.syncMeta.toArray()).toEqual(before);
  });

  it('takes a copied meal back in one step: what is as it was copied goes, a changed one stays (Q10)', async () => {
    const { db } = await log();
    let n = 0;
    const copied = await createFoodEntryRepo(db).copy([milkEntry, milkEntry, milkEntry], { date: '2026-12-21', timeZone: 'Europe/Prague' }, () => `copy-${String((n += 1))}`);
    expect(await db.foodEntries.count()).toBe(4);
    const changed = { ...milkEntry, id: 'copy-2', date: '2026-12-21', amount: 200 };
    await db.foodEntries.put(changed);
    await db.foodEntries.delete('copy-3');
    expect(await copied.undo()).toEqual(['removed', 'changed', 'gone']);
    expect(await db.foodEntries.toArray()).toEqual([changed, milkEntry]);
    expect((await db.syncMeta.get(['foodEntries', 'copy-1']))?.deleted).toBe(true);
    expect((await db.syncMeta.get(['foodEntries', 'copy-2']))?.deleted).toBe(false);
  });

  it('takes nothing back when one delete of a copied meal fails', async () => {
    const { db } = await log();
    let n = 0;
    const copied = await createFoodEntryRepo(db).copy([milkEntry, milkEntry], { date: '2026-12-21', timeZone: 'Europe/Prague' }, () => `copy-${String((n += 1))}`);
    db.foodEntries.hook('deleting', (key) => {
      if (key === 'copy-2') throw new Error('disk full');
    });
    await expect(copied.undo()).rejects.toThrow(/disk full/);
    expect(await db.foodEntries.count()).toBe(3);
    expect((await db.syncMeta.get(['foodEntries', 'copy-1']))?.deleted).toBe(false);
  });

  it('is refused when its food is not in the library', async () => {
    const db = freshDb();
    await expect(createFoodEntryRepo(db).log(milkEntry)).rejects.toThrow(/unknown food/);
  });
});

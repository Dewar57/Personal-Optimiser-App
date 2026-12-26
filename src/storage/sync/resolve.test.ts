import { describe, expect, it } from 'vitest';
import { PoeDb } from '../db.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { createDayLogRepo } from '../repos/dayLogRepo.ts';
import { createExerciseRepo } from '../repos/exerciseRepo.ts';
import { fdcOats, labelMilk, milkEntry, porridge } from '../../test/foodFixtures.ts';
import { focusPill, focusTaken } from '../../test/logRefitFixtures.ts';
import type { DayLog } from '../schema/dayLog.ts';
import type { Exercise, Workout } from '../schema/strength.ts';
import type { SyncConflict } from '../schema/sync.ts';
import { applyRemote, type RemoteRecord } from './apply.ts';
import { dismissConflict, keepVersion } from './resolve.ts';

let n = 0;
function testDb() {
  const clock = { now: 4_000 };
  const db = new PoeDb(`poe-resolve-${String(++n)}`, SCHEMA_STEPS, { nowMs: () => clock.now, newDeviceId: () => 'dev-local' });
  let id = 0;
  return { db, clock, ctx: { newId: () => `c${String(++id)}` } };
}

const day = (date: string, kg: number): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: kg, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: false,
  schemaVersion: 1,
});

const exercise = (id: string, name: string): Exercise => ({
  id,
  name,
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: [] },
  archived: false,
  origin: 'user',
  schemaVersion: 1,
});

const workout = (id: string, exerciseId: string): Workout => ({
  id,
  date: '2026-12-19',
  timeZone: 'Europe/Prague',
  source: 'manual',
  entries: [{ exerciseId, supersetGroup: null, sets: [{ type: 'working', loadKg: 50, reps: 8, effort: null }] }],
  schemaVersion: 1,
});

const remote = (table: string, key: string, data: unknown, updatedAt: number): RemoteRecord => ({
  table,
  key,
  data,
  updatedAt,
  deviceId: 'dev-remote',
  deleted: data === null,
  base: null,
});

/** A pending local version that loses to a newer remote one. */
async function lostDay(db: PoeDb, ctx: { newId: () => string }): Promise<SyncConflict> {
  await createDayLogRepo(db).put(day('2026-12-19', 80));
  await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 9_000)], ctx);
  const [c] = await db.syncConflicts.toArray();
  if (c === undefined) throw new Error('no conflict');
  return c;
}

describe('keepVersion', () => {
  it('keeping the set-aside version writes it back as a new local edit, to be pushed', async () => {
    const { db, ctx, clock } = testDb();
    const c = await lostDay(db, ctx);
    clock.now = 10_000;
    expect(await keepVersion(db, c.id, 'local')).toEqual({ ok: true });
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(80);
    const meta = await db.syncMeta.get(['dayLogs', '2026-12-19']);
    expect(meta).toMatchObject({ updatedAt: 10_000, deviceId: 'dev-local' });
    // Made on top of the version it replaces, so no new conflict elsewhere.
    expect(await db.outbox.toArray()).toEqual([
      { table: 'dayLogs', key: '2026-12-19', updatedAt: 10_000, base: { updatedAt: 9_000, deviceId: 'dev-remote' } },
    ]);
    expect((await db.syncConflicts.get(c.id))?.resolvedAt).toBe(10_000);
  });

  it('keeping the version sync kept only closes the conflict', async () => {
    const { db, ctx } = testDb();
    const c = await lostDay(db, ctx);
    const before = await db.syncMeta.toArray();
    expect(await keepVersion(db, c.id, 'remote')).toEqual({ ok: true });
    expect(await db.syncMeta.toArray()).toEqual(before);
    expect(await db.outbox.count()).toBe(0);
    expect((await db.syncConflicts.get(c.id))?.resolvedAt).not.toBeNull();
  });

  it('keeping a deletion deletes; an exercise in use is never deleted', async () => {
    const { db, ctx } = testDb();
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    await createDayLogRepo(db).delete('2026-12-19');
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 9_000)], ctx);
    const [c] = await db.syncConflicts.toArray();
    expect(c?.local).toBeNull();
    expect(await keepVersion(db, c?.id ?? '', 'local')).toEqual({ ok: true });
    expect(await db.dayLogs.get('2026-12-19')).toBeUndefined();

    await createExerciseRepo(db).put(exercise('e1', 'Fly'));
    await db.workouts.put(workout('w1', 'e1'));
    await db.syncConflicts.put({
      id: 'x',
      table: 'exercises',
      key: 'e1',
      local: null,
      remote: exercise('e1', 'Fly'),
      kept: 'remote',
      reason: 'concurrentEdit',
      detectedAt: 1,
      resolvedAt: null,
    });
    const refused = await keepVersion(db, 'x', 'local');
    expect(refused.ok).toBe(false);
    expect(await db.exercises.get('e1')).toBeDefined();
    expect((await db.syncConflicts.get('x'))?.resolvedAt).toBeNull();
  });

  it('refuses a version whose name is now taken, or whose exercises are gone', async () => {
    const { db } = testDb();
    await createExerciseRepo(db).put(exercise('e1', 'Fly'));
    await createExerciseRepo(db).put(exercise('e2', 'Press'));
    const base = { kept: 'remote', reason: 'concurrentEdit', detectedAt: 1, resolvedAt: null } as const;
    await db.syncConflicts.bulkPut([
      { id: 'a', table: 'exercises', key: 'e2', local: exercise('e2', 'fly'), remote: exercise('e2', 'Press'), ...base },
      { id: 'b', table: 'workouts', key: 'w1', local: workout('w1', 'gone'), remote: null, ...base },
    ]);
    expect(await keepVersion(db, 'a', 'local')).toEqual({ ok: false, message: 'Another exercise is already called "Fly". Rename one of them first.' });
    expect(await keepVersion(db, 'b', 'local')).toEqual({ ok: false, message: 'This version uses exercises no longer here (gone).' });
    expect(await db.workouts.count()).toBe(0);
  });
});

describe('keepVersion: foods', () => {
  const base = { kept: 'remote', reason: 'concurrentEdit', detectedAt: 1, resolvedAt: null } as const;

  it('a food used by entries or recipes is never deleted; an unused one is', async () => {
    const { db } = testDb();
    await db.foods.bulkAdd([fdcOats, labelMilk, porridge]);
    await db.foodEntries.add(milkEntry);
    await db.syncConflicts.bulkPut([
      { id: 'entry', table: 'foods', key: labelMilk.id, local: null, remote: labelMilk, ...base },
      { id: 'recipe', table: 'foods', key: fdcOats.id, local: null, remote: fdcOats, ...base },
      { id: 'unused', table: 'foods', key: porridge.id, local: null, remote: porridge, ...base },
    ]);
    const refused = { ok: false, message: 'This food is used by log entries or recipes here, so it cannot be deleted. Archive it instead.' };
    expect(await keepVersion(db, 'entry', 'local')).toEqual(refused);
    expect(await keepVersion(db, 'recipe', 'local')).toEqual(refused);
    expect(await keepVersion(db, 'unused', 'local')).toEqual({ ok: true });
    expect(await db.foods.orderBy('id').primaryKeys()).toEqual([fdcOats.id, labelMilk.id]);
    // With the recipe gone, its ingredient is free.
    expect(await keepVersion(db, 'recipe', 'local')).toEqual({ ok: true });
  });

  it('an entry or recipe whose food is gone can be kept: it has its own nutrients (Q16, Q20)', async () => {
    const { db } = testDb();
    await db.syncConflicts.bulkPut([
      { id: 'a', table: 'foodEntries', key: milkEntry.id, local: milkEntry, remote: null, ...base },
      { id: 'b', table: 'foods', key: porridge.id, local: porridge, remote: null, ...base },
    ]);
    expect(await keepVersion(db, 'a', 'local')).toEqual({ ok: true });
    expect(await keepVersion(db, 'b', 'local')).toEqual({ ok: true });
    expect(await db.foodEntries.toArray()).toEqual([milkEntry]);
    expect(await db.foods.toArray()).toEqual([porridge]);
  });
});

describe('keepVersion: supplements (M3g)', () => {
  const base = { kept: 'remote', reason: 'concurrentEdit', detectedAt: 1, resolvedAt: null } as const;

  it('one with entries is never deleted; an unused one is', async () => {
    const { db } = testDb();
    await db.supplements.add(focusPill);
    await db.supplementEntries.add(focusTaken);
    await db.syncConflicts.put({ id: 'a', table: 'supplements', key: focusPill.id, local: null, remote: focusPill, ...base });
    expect(await keepVersion(db, 'a', 'local')).toEqual({
      ok: false,
      message: 'This supplement is used by log entries here, so it cannot be deleted. Archive it instead.',
    });
    await db.supplementEntries.clear();
    expect(await keepVersion(db, 'a', 'local')).toEqual({ ok: true });
    expect(await db.supplements.count()).toBe(0);
  });

  it('an entry whose supplement is gone can be kept: it has its own dose', async () => {
    const { db } = testDb();
    await db.syncConflicts.put({ id: 'a', table: 'supplementEntries', key: focusTaken.id, local: focusTaken, remote: null, ...base });
    expect(await keepVersion(db, 'a', 'local')).toEqual({ ok: true });
    expect(await db.supplementEntries.toArray()).toEqual([focusTaken]);
  });
});

describe('keepVersion: a food used by a recipe (M3d Q49)', () => {
  const conflict = { table: 'foods', key: labelMilk.id, kept: 'remote', reason: 'concurrentEdit', detectedAt: 1, resolvedAt: null } as const;

  it('recomputes the recipe from the version kept', async () => {
    const { db, clock } = testDb();
    await db.foods.bulkAdd([fdcOats, labelMilk, porridge]);
    clock.now = 9_000;
    const local = { ...labelMilk, nutrients: { ...labelMilk.nutrients, kcal: 60 } };
    await db.syncConflicts.put({ id: 'a', local, remote: labelMilk, ...conflict });
    expect(await keepVersion(db, 'a', 'local')).toEqual({ ok: true });
    const recipe = await db.foods.get(porridge.id);
    expect(recipe?.revision).toBe(2);
    expect(recipe?.nutrients.kcal).toBeCloseTo((379 * 0.8 + 60 * 2.5) / 3.6, 5);
    // The milk is the owner's choice; the recipe only follows it (Q62).
    expect((await db.syncMeta.get(['foods', labelMilk.id]))?.updatedAt).toBe(9_000);
    expect((await db.syncMeta.get(['foods', porridge.id]))?.updatedAt).toBe(4_001);
  });

  it('refuses a version that the recipe cannot take, writing nothing', async () => {
    const { db } = testDb();
    const dense = { ...porridge, recipe: { ingredients: [{ foodId: labelMilk.id, amount: 1000, unit: 'ml' as const }], rawTotalG: 1030, cookedYieldG: 100 } };
    await db.foods.bulkAdd([labelMilk, dense]);
    const local = { ...labelMilk, nutrients: { ...labelMilk.nutrients, kcal: 95 } };
    await db.syncConflicts.put({ id: 'a', local, remote: labelMilk, ...conflict });
    expect(await keepVersion(db, 'a', 'local')).toMatchObject({ ok: false, message: expect.stringContaining('the recipe Ovesná kaše cannot take') as string });
    expect(await db.foods.get(labelMilk.id)).toEqual(labelMilk);
  });
});

describe('keepVersion: a recipe', () => {
  const conflict = { table: 'foods', key: porridge.id, kept: 'remote', reason: 'concurrentEdit', detectedAt: 1, resolvedAt: null } as const;
  const kcal = (milkKcal: number, cookedG: number) => (379 * 0.8 + milkKcal * 2.5) / (cookedG / 100);
  /** The milk was corrected after both versions were made. */
  const milk = { ...labelMilk, nutrients: { ...labelMilk.nutrients, kcal: 60 }, revision: 3 };
  const local = { ...porridge, recipe: { ingredients: porridge.recipe?.ingredients ?? [], rawTotalG: 337, cookedYieldG: 400 } };

  it('recomputes the version set aside from its foods, as a new revision', async () => {
    const { db, clock } = testDb();
    clock.now = Date.parse('2026-12-21T12:00:00.000Z');
    const remote = { ...porridge, revision: 4 };
    await db.foods.bulkAdd([fdcOats, milk, remote]);
    await db.syncConflicts.put({ id: 'a', local, remote, ...conflict });
    expect(await keepVersion(db, 'a', 'local')).toEqual({ ok: true });
    const kept = await db.foods.get(porridge.id);
    expect(kept).toMatchObject({ revision: 5, updatedAt: '2026-12-21T12:00:00.000Z', recipe: { rawTotalG: 337.5, cookedYieldG: 400 } });
    expect(kept?.nutrients.kcal).toBeCloseTo(kcal(60, 400), 5);
  });

  it('recomputes the version in use too, and leaves one that is up to date alone', async () => {
    const { db, clock } = testDb();
    await db.foods.bulkAdd([fdcOats, milk, porridge]);
    clock.now = 9_000;
    await db.syncConflicts.bulkPut([
      { id: 'a', local, remote: porridge, ...conflict },
      { id: 'b', local, remote: null, ...conflict },
    ]);
    expect(await keepVersion(db, 'a', 'remote')).toEqual({ ok: true });
    const kept = await db.foods.get(porridge.id);
    expect(kept?.revision).toBe(2);
    expect(kept?.nutrients.kcal).toBeCloseTo(kcal(60, 360), 5);
    // Only its values changed, so that is no edit (Q62).
    expect((await db.syncMeta.get(['foods', porridge.id]))?.updatedAt).toBe(4_001);

    await db.syncConflicts.update('b', { remote: kept });
    expect(await keepVersion(db, 'b', 'remote')).toEqual({ ok: true });
    expect(await db.foods.get(porridge.id)).toEqual(kept);
  });

  it('refuses a version that cannot take the values of its foods; the one in use can always stay', async () => {
    const { db } = testDb();
    const dense = { ...local, recipe: { ...local.recipe, cookedYieldG: 10 } };
    await db.foods.bulkAdd([fdcOats, milk, porridge]);
    await db.syncConflicts.put({ id: 'a', local: dense, remote: porridge, ...conflict });
    expect(await keepVersion(db, 'a', 'local')).toMatchObject({ ok: false, message: expect.stringContaining('the recipe Ovesná kaše cannot take') as string });
    expect(await db.foods.get(porridge.id)).toEqual(porridge);

    await db.foods.put(dense);
    await db.syncConflicts.put({ id: 'b', local: dense, remote: porridge, ...conflict, kept: 'local' });
    expect(await keepVersion(db, 'b', 'local')).toEqual({ ok: true });
    expect(await db.foods.get(porridge.id)).toEqual(dense);
  });
});

describe('dismissConflict', () => {
  it('closes it and changes no data', async () => {
    const { db, ctx } = testDb();
    const c = await lostDay(db, ctx);
    await dismissConflict(db, c.id);
    expect((await db.syncConflicts.get(c.id))?.resolvedAt).not.toBeNull();
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(81);
  });
});

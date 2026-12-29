// The generic drinks and yerba mate on two devices (M3g commit 9, D36): the
// same seeds on both, an edit and a delete win over them, and a device still on
// the app before Dexie v14 loses nothing.
import { describe, expect, it } from 'vitest';
import { FakePocketBase } from '../../test/fakePocketBase.ts';
import { mateEntry, mateLeaf } from '../../test/foodFixtures.ts';
import { exportBackup, parseBackup, restoreBackup } from '../backup.ts';
import { PoeDb } from '../db.ts';
import { createFoodRepo } from '../repos/foodRepo.ts';
import type { Food } from '../schema/food.ts';
import { DRINKS, seedDrinks } from '../seed/drinks.ts';
import { signIn, syncNow, type SyncDeps } from './engine.ts';

const T0 = Date.UTC(2026, 11, 29, 7, 0, 0);
const COLA = 'drink-cola';
const BEER = 'drink-beer-12';
const MATE = 'drink-yerba-mate-stems';
const clock = { now: T0 };
let dbCount = 0;
let conflictIds = 0;

const open = (deviceId: string) =>
  new PoeDb(`poe-drinks-${String(++dbCount)}`, undefined, { nowMs: () => (clock.now += 1_000), newDeviceId: () => deviceId });

function server() {
  const pb = new FakePocketBase();
  pb.addUser('kuba@example.com', 'correct horse');
  const deps: SyncDeps = { fetchFn: (input, init) => pb.fetch(input, init), sleep: () => Promise.resolve(), newId: () => `c${String(++conflictIds)}` };
  return {
    login: (db: PoeDb) => signIn(db, deps, { serverUrl: pb.baseUrl, email: 'kuba@example.com', password: 'correct horse' }),
    sync: async (...dbs: PoeDb[]) => {
      for (const db of dbs) expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', problems: [] });
    },
  };
}
const foodsOf = (db: PoeDb): Promise<Food[]> => db.foods.orderBy('id').toArray();
const conflictCount = async (...dbs: PoeDb[]) => (await Promise.all(dbs.map((db) => db.syncConflicts.count()))).reduce((a, b) => a + b, 0);

/** Two signed-in devices that each added the drinks before their first sync. */
async function twoDevices() {
  const s = server();
  const [a, b] = [open('dev-a'), open('dev-b')];
  for (const db of [a, b]) {
    await seedDrinks(db);
    await s.login(db);
  }
  return { ...s, a, b };
}

describe('the generic drinks on two devices', () => {
  it('are the same foods on both, without a conflict', async () => {
    const { a, b, sync } = await twoDevices();
    await sync(a, b, a);
    for (const db of [a, b]) {
      expect(await foodsOf(db)).toEqual([...DRINKS].sort((x, y) => (x.id < y.id ? -1 : 1)));
      expect(await seedDrinks(db)).toBe(0);
    }
    expect(await conflictCount(a, b)).toBe(0);
  });

  it.each(['the device with the edit first', 'the other device first'])('an edit wins over the seed (%s)', async (order) => {
    const { a, b, sync } = await twoDevices();
    await createFoodRepo(a).setFavourite(BEER, true);
    await a.foods.update(MATE, { caffeineMgPerG: 11.5 });
    await sync(...(order === 'the other device first' ? [b, a, b] : [a, b, a]));
    for (const db of [a, b]) {
      expect((await db.foods.get(BEER))?.favourite).toBe(true);
      expect((await db.foods.get(MATE))?.caffeineMgPerG).toBe(11.5);
      expect(await db.foods.count()).toBe(15);
    }
    expect(await conflictCount(a, b)).toBe(0);
  });

  it.each(['the device with the delete first', 'the other device first'])('a deleted drink stays deleted on both (%s)', async (order) => {
    const { a, b, sync } = await twoDevices();
    await createFoodRepo(a).delete(COLA);
    await sync(...(order === 'the other device first' ? [b, a, b] : [a, b, a]));
    for (const db of [a, b]) {
      expect(await seedDrinks(db)).toBe(0);
      expect(await db.foods.get(COLA)).toBeUndefined();
      expect(await db.foods.count()).toBe(14);
    }
    expect(await conflictCount(a, b)).toBe(0);
  });

  it('a new device does not bring back a deleted drink, whether it adds the drinks before its first sync or after', async () => {
    const { a, b, sync, login } = await twoDevices();
    await createFoodRepo(a).delete(COLA);
    await sync(a, b, a);
    for (const seedsFirst of [true, false]) {
      const c = open('dev-c');
      if (seedsFirst) await seedDrinks(c);
      await login(c);
      await sync(c, a, c);
      expect(await seedDrinks(c)).toBe(0);
      expect(await foodsOf(c)).toEqual(await foodsOf(a));
      expect(await c.foods.get(COLA)).toBeUndefined();
      expect(await conflictCount(a, c)).toBe(0);
    }
  });

  it('a restore of a backup without the drinks removes none, on either device', async () => {
    const { a, b, sync } = await twoDevices();
    const before = open('dev-old');
    const text = await exportBackup(before, new Date(T0));
    await createFoodRepo(b).delete(COLA);
    await sync(a, b, a);
    await restoreBackup(a, parseBackup(text));
    await sync(a, b, a);
    for (const db of [a, b]) {
      expect(await seedDrinks(db)).toBe(0);
      expect(await db.foods.count()).toBe(14);
    }
  });

  it('carries the caffeine per gram of leaf and the length of a session', async () => {
    const { a, b, sync } = await twoDevices();
    await a.foods.add(mateLeaf);
    await a.foodEntries.add(mateEntry);
    await sync(a, b);
    expect(await b.foods.get(mateLeaf.id)).toEqual(mateLeaf);
    expect(await b.foodEntries.get(mateEntry.id)).toEqual(mateEntry);
  });
});

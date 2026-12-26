// The USDA starter foods on two devices (M3d commit 11b): restoring an older
// backup (Q79), and the change to Dexie v11 (Q80, Q81), which must neither
// lose an edit nor cause a conflict.
import { describe, expect, it } from 'vitest';
import starter from '../../data/fdc-starter.json';
import { FakePocketBase } from '../../test/fakePocketBase.ts';
import { PANTRY_IDS, starterV10 } from '../../test/starterV10.ts';
import { exportBackup, parseBackup, restoreBackup } from '../backup.ts';
import { PoeDb } from '../db.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { createFoodRepo } from '../repos/foodRepo.ts';
import type { Food } from '../schema/food.ts';
import { seedStarterFoods, starterFoods, type FdcStarter } from '../seed/foods.ts';
import { signIn, syncNow, type SyncDeps } from './engine.ts';
import { markTransaction } from './capture.ts';

/** The app at schema 10, with the tables added since, which today's sync code reads. */
const V10_STEPS = [
  ...SCHEMA_STEPS.filter((s) => s.version < 10),
  { version: 10, stores: Object.assign({}, ...SCHEMA_STEPS.filter((s) => s.version > 10).map((s) => s.stores)) as Record<string, string | null> },
];
const T0 = Date.UTC(2026, 11, 22, 7, 0, 0);
const COCOA = 'fdc-169593';
const SUGAR = 'fdc-169656';
const PEPPER = 'fdc-170931';
const SALT = 'fdc-173468';
/** The foods of commit 11, as this app has them. */
const first326: FdcStarter = { ...starter, foods: starter.foods.filter((f) => !PANTRY_IDS.has(f.fdcId)) };
const load = (set: FdcStarter) => () => Promise.resolve(set);

let dbCount = 0;
let conflictIds = 0;
const clock = { now: T0 };

const open = (name: string, deviceId: string, steps = SCHEMA_STEPS) =>
  new PoeDb(name, steps, { nowMs: () => (clock.now += 1_000), newDeviceId: () => deviceId });

function server() {
  const pb = new FakePocketBase();
  const userId = pb.addUser('kuba@example.com', 'correct horse');
  const deps: SyncDeps = { fetchFn: (input, init) => pb.fetch(input, init), sleep: () => Promise.resolve(), newId: () => `c${String(++conflictIds)}` };
  return {
    pb,
    userId,
    signIn: (db: PoeDb) => signIn(db, deps, { serverUrl: pb.baseUrl, email: 'kuba@example.com', password: 'correct horse' }),
    sync: async (...dbs: PoeDb[]) => {
      for (const db of dbs) expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', problems: [] });
    },
  };
}
const newName = () => `poe-starter-${String(++dbCount)}`;
const foodsOf = (db: PoeDb): Promise<Food[]> => db.foods.orderBy('id').toArray();
const conflictCount = async (...dbs: PoeDb[]) => (await Promise.all(dbs.map((db) => db.syncConflicts.count()))).reduce((a, b) => a + b, 0);

/** Two signed-in devices that both hold `set`. */
async function twoDevices(set: FdcStarter) {
  const s = server();
  const [a, b] = [open(newName(), 'dev-a'), open(newName(), 'dev-b')];
  for (const db of [a, b]) {
    await seedStarterFoods(db, load(set));
    await s.signIn(db);
  }
  await s.sync(a, b, a);
  return { ...s, a, b };
}

describe('restoring a backup with part of the starter set (Q79)', () => {
  it('leaves all 352 on both devices, whichever order they sync and seed in', async () => {
    const { a, b, sync } = await twoDevices(first326);
    const text = await exportBackup(a, new Date(T0));
    await seedStarterFoods(a);
    await seedStarterFoods(b);
    // B uses one of the new foods and marks another.
    await createFoodRepo(b).setFavourite(SALT, true);
    await sync(a, b, a);
    await restoreBackup(a, parseBackup(text));
    // The sync runs before the Food tab opens again.
    await sync(a, b);
    for (const db of [b, a]) expect(await seedStarterFoods(db)).toBe(0);
    await sync(b, a, b);
    for (const db of [a, b]) expect(await db.foods.count()).toBe(352);
    expect((await a.foods.get(SALT))?.favourite).toBe(true);
    expect(await foodsOf(b)).toEqual(await foodsOf(a));
    expect(await conflictCount(a, b)).toBe(0);
  });

  it('a food deleted by the owner stays deleted on both', async () => {
    const { a, b, sync } = await twoDevices(first326);
    const text = await exportBackup(a, new Date(T0));
    await seedStarterFoods(a);
    await sync(a, b, a);
    await createFoodRepo(b).delete(COCOA);
    await sync(b, a);
    await restoreBackup(a, parseBackup(text));
    for (let i = 0; i < 2; i += 1) {
      await sync(a, b);
      for (const db of [a, b]) await seedStarterFoods(db);
    }
    for (const db of [a, b]) {
      expect(await db.foods.count()).toBe(351);
      expect(await db.foods.get(COCOA)).toBeUndefined();
    }
  });
});

describe('the change to v11 (Q80, Q81)', () => {
  const g = (foodId: string, amount: number) => ({ foodId, amount, unit: 'g' as const });
  const saveCake = async (db: PoeDb, name = 'Kakaová směs') =>
    createFoodRepo(db).saveRecipe(
      { id: 'cake', name, servings: [], recipe: { ingredients: [g(COCOA, 50), g(SUGAR, 50)], rawTotalG: null } },
      { basedOn: (await db.foods.get('cake')) ?? null, updateEntries: false, densities: new Map() },
    );

  /** Two devices and a server as the app at schema 10 left them, in sync. */
  async function before() {
    const s = server();
    const names = [newName(), newName()];
    const oldDbs = names.map((name, i) => open(name, `dev-${'ab'.charAt(i)}`, V10_STEPS));
    const [oldA, oldB] = oldDbs as [PoeDb, PoeDb];
    for (const db of oldDbs) {
      await seedStarterFoods(db);
      await s.signIn(db);
    }
    await saveCake(oldA);
    await s.sync(oldA, oldB, oldA);
    // This app writes no old records, so put them in place of the new ones, in
    // the databases and on the server, with their stamps as they are.
    const cake = await oldA.foods.get('cake');
    if (cake === undefined) throw new Error('no cake');
    const { caffeineMg, ...nutrients } = cake.nutrients;
    expect(caffeineMg).toBe(115);
    const old = new Map<string, Food>([...starterFoods(starterV10), { ...cake, nutrients }].map((f) => [f.id, f]));
    for (const db of oldDbs) {
      await db.transaction('rw', db.foods, async (tx) => {
        markTransaction(tx, 'sync');
        await db.foods.bulkPut([...old.values()]);
      });
    }
    const rows = s.pb.backup();
    for (const row of rows) row.data = old.get(row.key);
    s.pb.restore(rows);
    const upgrade = (db: PoeDb): PoeDb => {
      db.close();
      return open(db.name, db === oldA ? 'dev-a' : 'dev-b');
    };
    return { ...s, oldA, oldB, upgrade };
  }

  it('sends nothing, and both devices end up with the same foods', async () => {
    const { oldA, oldB, upgrade, sync, pb, userId } = await before();
    const sent = structuredClone(pb.rowsOf(userId));
    const [a, b] = [upgrade(oldA), upgrade(oldB)];
    await sync(a, b, a, b);
    expect(pb.rowsOf(userId)).toEqual(sent);
    expect((await a.foods.get('cake'))?.nutrients.caffeineMg).toBe(115);
    expect((await foodsOf(a)).filter((f) => f.source === 'fdc')).toHaveLength(starter.foods.length);
    expect(await foodsOf(b)).toEqual(await foodsOf(a));
    expect(await conflictCount(a, b)).toBe(0);
  });

  it.each(['A first', 'B first'])('keeps edits not sent yet, without a conflict (%s)', async (order) => {
    const { oldA, oldB, upgrade, sync } = await before();
    await createFoodRepo(oldA).setFavourite(COCOA, true);
    await oldA.foods.update(PEPPER, { name: 'Pepř z mlýnku' });
    await createFoodRepo(oldB).setFavourite(SUGAR, true);
    await saveCake(oldB, 'Kakao s cukrem');
    // One device updates and syncs before the other opens the new app.
    const first = upgrade(order === 'A first' ? oldA : oldB);
    await sync(first);
    const second = upgrade(order === 'A first' ? oldB : oldA);
    await sync(second, first, second, first);
    for (const db of [first, second]) {
      expect(await db.foods.get(COCOA)).toMatchObject({ favourite: true });
      expect(await db.foods.get(PEPPER)).toMatchObject({ name: 'Pepř z mlýnku', nutrients: { caffeineMg: 0 } });
      expect(await db.foods.get(SUGAR)).toMatchObject({ name: 'Cukr moučkový (moučka)', favourite: true, nutrients: { caffeineMg: 0 } });
      expect(await db.foods.get('cake')).toMatchObject({ name: 'Kakao s cukrem', nutrients: { caffeineMg: 115 } });
      expect(await db.outbox.count()).toBe(0);
    }
    expect(await foodsOf(second)).toEqual(await foodsOf(first));
    expect(await conflictCount(first, second)).toBe(0);
  });

  it('a new device gets the old copies from the server as new ones', async () => {
    const { oldA, upgrade, sync, signIn: login } = await before();
    const a = upgrade(oldA);
    await sync(a);
    for (const seedsFirst of [true, false]) {
      const c = open(newName(), 'dev-c');
      if (seedsFirst) await seedStarterFoods(c);
      await login(c);
      await sync(c, a, c);
      expect(await seedStarterFoods(c)).toBe(0);
      expect(await foodsOf(c)).toEqual(await foodsOf(a));
      expect(await conflictCount(a, c)).toBe(0);
    }
  });
});

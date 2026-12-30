// Two-device simulation (M3s plan §8): two databases on fake-indexeddb and
// the in-memory fake of the server. Both devices edit while offline, then
// sync in every order, including one device's whole sync between the
// other's pull and push. Afterwards both hold the same records and stamps
// as the server, and the losing versions are in the conflict lists.
import { describe, expect, it } from 'vitest';
import { fdcOats, incompleteDay, labelMilk, milkEntry, porridge, quickAdd } from '../../test/foodFixtures.ts';
import { focusPill, focusSkipped, focusTaken, maintain, tapeDay } from '../../test/logRefitFixtures.ts';
import { ndbFood } from '../../test/nutriDatabazeFixture.ts';
import { FakePocketBase } from '../../test/fakePocketBase.ts';
import { PoeDb } from '../db.ts';
import { applyNdbImport } from '../nutriDatabazeImport.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { createDayLogRepo } from '../repos/dayLogRepo.ts';
import { createExerciseRepo } from '../repos/exerciseRepo.ts';
import { createFoodRepo, type FoodContent } from '../repos/foodRepo.ts';
import { createSupplementEntryRepo } from '../repos/supplementEntryRepo.ts';
import { createSettingsRepo } from '../repos/settingsRepo.ts';
import { createWorkoutRepo } from '../repos/workoutRepo.ts';
import type { DayLog } from '../schema/dayLog.ts';
import { DEFAULT_FOOD_SETTINGS, type Food, type Recipe } from '../schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../schema/settings.ts';
import type { Exercise, Workout } from '../schema/strength.ts';
import { SYNCED_TABLES, type SyncConflict } from '../schema/sync.ts';
import { seedExercisesIfEmpty } from '../seed/exercises.ts';
import { markTransaction } from './capture.ts';
import { resendAll, signIn, syncNow, type SyncDeps, type SyncOutcome } from './engine.ts';
import { syncedTable } from './records.ts';
import { keepVersion } from './resolve.ts';

const EMAIL = 'kuba@example.com';
const PASSWORD = 'correct horse';
const T0 = Date.UTC(2026, 11, 19, 7, 0, 0);
const MINUTE = 60_000;

interface Device {
  name: 'A' | 'B';
  db: PoeDb;
  clock: { now: number };
  net: { offline: boolean };
  /** Runs once, just before this device's first write request to the server. */
  hooks: { beforeWrite: (() => Promise<void>) | null };
  deps: SyncDeps;
}

interface World {
  pb: FakePocketBase;
  userId: string;
  a: Device;
  b: Device;
}

let dbCount = 0;

function world(skewBMs = 0): World {
  const pb = new FakePocketBase();
  const userId = pb.addUser(EMAIL, PASSWORD);
  let conflictIds = 0;
  const device = (name: 'A' | 'B', deviceId: string, startMs: number): Device => {
    const clock = { now: startMs };
    const net = { offline: false };
    const hooks: Device['hooks'] = { beforeWrite: null };
    const db = new PoeDb(`poe-converge-${String(++dbCount)}`, SCHEMA_STEPS, { nowMs: () => clock.now, newDeviceId: () => deviceId });
    const deps: SyncDeps = {
      fetchFn: async (input, init) => {
        if (net.offline) throw new TypeError('Load failed');
        const path = new URL(input instanceof Request ? input.url : String(input)).pathname;
        const write = init?.method !== undefined && init.method !== 'GET' && !path.startsWith('/api/collections/users/');
        const hook = hooks.beforeWrite;
        if (write && hook !== null) {
          hooks.beforeWrite = null;
          await hook();
        }
        return pb.fetch(input, init);
      },
      sleep: () => Promise.resolve(),
      newId: () => `conflict-${String(++conflictIds)}`,
    };
    return { name, db, clock, net, hooks, deps };
  };
  return { pb, userId, a: device('A', 'dev-a', T0), b: device('B', 'dev-b', T0 + skewBMs) };
}

/** Sets a device's wall clock to T0 + ms (plus its skew). */
function at(d: Device, ms: number, skewMs = 0): void {
  d.clock.now = T0 + ms + skewMs;
}

async function sync(d: Device): Promise<SyncOutcome> {
  const outcome = await syncNow(d.db, d.deps);
  if (d.net.offline) expect(outcome.status).toBe('offline');
  else expect(outcome).toMatchObject({ status: 'ok', problems: [] });
  return outcome;
}

/** `inner` syncs whole between `outer`'s pull and its first push request. */
async function syncDuring(outer: Device, inner: Device): Promise<void> {
  const inside = { ran: false };
  outer.hooks.beforeWrite = async () => {
    inside.ran = true;
    await sync(inner);
  };
  await sync(outer);
  outer.hooks.beforeWrite = null;
  // Nothing to push: the inner sync simply follows.
  if (!inside.ran) await sync(inner);
}

const ORDERS = ['A then B', 'B then A', 'B during A', 'A during B'] as const;
type Order = (typeof ORDERS)[number];

async function firstContact({ a, b }: World, order: Order): Promise<void> {
  if (order === 'A then B') {
    await sync(a);
    await sync(b);
  } else if (order === 'B then A') {
    await sync(b);
    await sync(a);
  } else if (order === 'B during A') {
    await syncDuring(a, b);
  } else {
    await syncDuring(b, a);
  }
}

/** Syncs A, B, A, B, … until a round changes nothing. */
async function settle({ a, b }: World): Promise<void> {
  for (let round = 0; round < 6; round += 1) {
    const results = [await sync(a), await sync(b)];
    const quiet = results.every((r) => r.status === 'ok' && r.pulled === 0 && r.pushed === 0);
    if (quiet && (await a.db.outbox.count()) === 0 && (await b.db.outbox.count()) === 0) return;
  }
  throw new Error('no convergence after 6 rounds');
}

async function snapshot(db: PoeDb) {
  const tables: Record<string, object[]> = {};
  for (const table of SYNCED_TABLES) tables[table] = await syncedTable(db, table).toArray();
  const meta = (await db.syncMeta.toArray()).map(({ table, key, updatedAt, deviceId, deleted }) => ({ table, key, updatedAt, deviceId, deleted }));
  return { tables, meta };
}

async function expectConverged(w: World): Promise<void> {
  const [sa, sb] = [await snapshot(w.a.db), await snapshot(w.b.db)];
  expect(sb).toEqual(sa);
  expect(await w.a.db.outbox.count()).toBe(0);
  expect(await w.b.db.outbox.count()).toBe(0);
  // The server holds the same versions.
  const rows = w.pb.rowsOf(w.userId);
  expect(rows).toHaveLength(sa.meta.length);
  for (const row of rows) {
    const meta = sa.meta.find((m) => m.table === row.tbl && m.key === row.key);
    expect(meta).toEqual({ table: row.tbl, key: row.key, updatedAt: row.updatedAt, deviceId: row.deviceId, deleted: row.deleted });
    expect((await syncedTable(w.a.db, meta?.table ?? 'dayLogs').get(row.key)) ?? null).toEqual(row.deleted ? null : row.data);
  }
}

async function allConflicts({ a, b }: World): Promise<SyncConflict[]> {
  return [...(await a.db.syncConflicts.toArray()), ...(await b.db.syncConflicts.toArray())];
}

/** The version a conflict kept, and the one it set aside. */
const sides = (c: SyncConflict) =>
  c.kept === 'local' ? { kept: c.local, lost: c.remote } : { kept: c.remote, lost: c.local };

// ---- records --------------------------------------------------------------

const day = (date: string, patch: Partial<DayLog> = {}): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: null, source: 'missing' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: false,
  schemaVersion: 1,
  ...patch,
});

const weighed = (kg: number): Partial<DayLog> => ({ weightKg: { value: kg, quality: 'measured', source: 'manual' } });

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

/** Seeds a starter food as M3d commit 11 will: the same on every device, stamped 0. */
async function seedFood(db: PoeDb): Promise<void> {
  await db.transaction('rw', db.foods, async (tx) => {
    markTransaction(tx, 'seed');
    await db.foods.add(fdcOats);
  });
}

/** A drink without a density, so its weight in a recipe is not known. */
const juice: Food = { ...labelMilk, id: 'juice-1', name: 'Džus', barcode: undefined, densityGPerMl: null, densityQuality: undefined };

/** The porridge made with it instead of the milk. */
const withJuice: Recipe['ingredients'] = [
  { foodId: fdcOats.id, amount: 80, unit: 'g' },
  { foodId: juice.id, amount: 250, unit: 'ml' },
];

/** Changes a food as the food editor does, which recomputes the recipes here. */
async function editFood(d: Device, id: string, change: Partial<FoodContent>): Promise<void> {
  const food = await d.db.foods.get(id);
  if (food === undefined) throw new Error(`no food ${id}`);
  const { kind, name, barcode, basis, nutrients, densityGPerMl, densityQuality, servings, source, quality, sourceRef } = food;
  const content = { id, kind, name, barcode, basis, nutrients, densityGPerMl, densityQuality, servings, source, quality, sourceRef, ...change };
  await createFoodRepo(d.db).save(content, { basedOn: food.revision, updateEntries: false });
}

const milkKcal = (kcal: number): Partial<FoodContent> => ({ nutrients: { ...labelMilk.nutrients, kcal } });
const oatsKcal = (kcal: number): Partial<FoodContent> => ({ nutrients: { ...fdcOats.nutrients, kcal } });

/** Saves the porridge (80 g oats, 250 ml milk, 360 g cooked) as the recipe editor does. */
async function savePorridge(d: Device, { name = 'Ovesná kaše', ...recipe }: { name?: string } & Partial<Recipe> = {}): Promise<void> {
  const basedOn = (await d.db.foods.get(porridge.id)) ?? null;
  const ingredients = porridge.recipe?.ingredients ?? [];
  await createFoodRepo(d.db).saveRecipe(
    { id: porridge.id, name, servings: [], recipe: { ingredients, rawTotalG: null, cookedYieldG: 360, ...recipe } },
    { basedOn, updateEntries: false, densities: new Map() },
  );
}

const porridgeKcal = (oats: number, milk: number, cookedG = 360): number => (oats * 0.8 + milk * 2.5) / (cookedG / 100);

/** Both devices hold the porridge with these kcal per 100 g. */
async function expectPorridge({ a, b }: World, kcal: number): Promise<void> {
  for (const { db } of [a, b]) expect((await db.foods.get(porridge.id))?.nutrients.kcal).toBeCloseTo(kcal, 5);
}

/** The porridge edited on B stays in use on both devices, and only the recomputed version is a conflict (Q62). */
async function expectEditKept(w: World, conflicts: SyncConflict[], kcal: number): Promise<void> {
  expect(conflicts.map((c) => [c.key, (sides(c).lost as Food | null)?.name])).toEqual([[porridge.id, 'Ovesná kaše']]);
  for (const { db } of [w.a, w.b]) {
    expect(await db.foods.get(porridge.id)).toMatchObject({ name: 'Kaše', recipe: { cookedYieldG: 400 } });
  }
  await expectPorridge(w, kcal);
}

// ---- scenarios ------------------------------------------------------------

interface Scenario {
  name: string;
  /** Device B's clock is this far off (ms). */
  skewBMs?: number;
  /** On A before both sign in; reaches B in the first sync. */
  shared?: (w: World) => Promise<void>;
  /** Both devices edit; offline unless `beforeSignIn`. */
  edits: (w: World) => Promise<void>;
  /** The edits are data from before sync (stamp 0) on both devices. */
  beforeSignIn?: boolean;
  check: (w: World, conflicts: SyncConflict[]) => Promise<void>;
}

const SCENARIOS: Scenario[] = [
  {
    name: 'different records on each device',
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await createDayLogRepo(a.db).put(day('2026-12-18', weighed(80)));
      await createSettingsRepo(a.db).saveEnergy({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -300 });
      at(b, 2 * MINUTE);
      await createDayLogRepo(b.db).put(day('2026-12-19', weighed(81)));
      await createExerciseRepo(b.db).put(exercise('b-row', 'Seal row'));
      await createWorkoutRepo(b.db).put(workout('b-w1', 'b-row'));
    },
    check: async ({ a }, conflicts) => {
      expect(conflicts).toEqual([]);
      expect((await a.db.dayLogs.toArray()).map((d) => d.date)).toEqual(['2026-12-18', '2026-12-19']);
      expect((await a.db.workouts.get('b-w1'))?.entries[0]?.exerciseId).toBe('b-row');
      expect((await createSettingsRepo(a.db).getEnergy()).goalOffsetKcal).toBe(-300);
    },
  },
  {
    name: 'the same day on both: weight on one, caffeine on the other',
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await createDayLogRepo(a.db).put(day('2026-12-19', weighed(80)));
      at(b, 2 * MINUTE);
      await createDayLogRepo(b.db).put(day('2026-12-19', { caffeine: [{ time: '08:30', mg: 120 }] }));
    },
    check: async ({ a }, conflicts) => {
      // The later write wins everywhere; the other is kept once, as a conflict.
      expect((await a.db.dayLogs.get('2026-12-19'))?.caffeine).toEqual([{ time: '08:30', mg: 120 }]);
      expect(conflicts).toHaveLength(1);
      expect(conflicts[0]).toMatchObject({ table: 'dayLogs', key: '2026-12-19', reason: 'concurrentEdit', resolvedAt: null });
      expect(conflicts[0] && sides(conflicts[0]).lost).toEqual(day('2026-12-19', weighed(80)));
    },
  },
  {
    name: 'a delete on one device, a later edit on the other',
    shared: async ({ a }) => {
      await createDayLogRepo(a.db).put(day('2026-12-18', weighed(80)));
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await createDayLogRepo(a.db).delete('2026-12-18');
      at(b, 2 * MINUTE);
      await createDayLogRepo(b.db).put(day('2026-12-18', weighed(79)));
    },
    check: async ({ a }, conflicts) => {
      expect((await a.db.dayLogs.get('2026-12-18'))?.weightKg.value).toBe(79);
      expect(conflicts.map((c) => sides(c).lost)).toEqual([null]);
    },
  },
  {
    name: 'an edit on one device, a later delete on the other',
    shared: async ({ a }) => {
      await createDayLogRepo(a.db).put(day('2026-12-18', weighed(80)));
    },
    edits: async ({ a, b }) => {
      at(b, 1 * MINUTE);
      await createDayLogRepo(b.db).put(day('2026-12-18', weighed(79)));
      at(a, 2 * MINUTE);
      await createDayLogRepo(a.db).delete('2026-12-18');
    },
    check: async ({ a }, conflicts) => {
      expect(await a.db.dayLogs.get('2026-12-18')).toBeUndefined();
      expect(conflicts.map((c) => sides(c).lost)).toEqual([day('2026-12-18', weighed(79))]);
    },
  },
  {
    name: 'a delete taken back on one device, a new day on the other',
    shared: async ({ a }) => {
      await createDayLogRepo(a.db).put(day('2026-12-18', weighed(80)));
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      const deleted = await createDayLogRepo(a.db).delete('2026-12-18');
      expect(await deleted?.undo()).toBe('restored');
      at(b, 2 * MINUTE);
      await createDayLogRepo(b.db).put(day('2026-12-19', weighed(81)));
    },
    check: async ({ a }, conflicts) => {
      expect(conflicts).toEqual([]);
      expect(await a.db.dayLogs.toArray()).toEqual([day('2026-12-18', weighed(80)), day('2026-12-19', weighed(81))]);
    },
  },
  {
    name: 'a device with its clock 10 minutes behind',
    skewBMs: -10 * MINUTE,
    shared: async ({ a }) => {
      await createDayLogRepo(a.db).put(day('2026-12-18', weighed(80)));
    },
    edits: async ({ a, b }) => {
      // B edits after A by the wall clock, but its clock is behind: A's
      // stamp is greater, so A's version wins (plan §11), and B's is kept.
      at(a, 1 * MINUTE);
      await createDayLogRepo(a.db).put(day('2026-12-18', weighed(81)));
      at(b, 2 * MINUTE, -10 * MINUTE);
      await createDayLogRepo(b.db).put(day('2026-12-18', weighed(82)));
      // A day B edits after seeing A's version still wins: its clock follows A's.
      await createDayLogRepo(b.db).put(day('2026-12-17', weighed(83)));
    },
    check: async ({ a }, conflicts) => {
      expect((await a.db.dayLogs.get('2026-12-18'))?.weightKg.value).toBe(81);
      expect(conflicts.map((c) => sides(c).lost)).toEqual([day('2026-12-18', weighed(82))]);
      expect((await a.db.dayLogs.get('2026-12-17'))?.weightKg.value).toBe(83);
    },
  },
  {
    name: 'the same exercise name created on both devices',
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await createExerciseRepo(a.db).put(exercise('a-fly', 'Svend press'));
      await createWorkoutRepo(a.db).put(workout('a-w1', 'a-fly'));
      at(b, 2 * MINUTE);
      await createExerciseRepo(b.db).put(exercise('b-fly', 'Svend press'));
    },
    check: async ({ a }, conflicts) => {
      // Both kept; one renamed; names stay unique.
      const names = (await a.db.exercises.bulkGet(['a-fly', 'b-fly'])).map((e) => e?.name).sort();
      expect(names).toEqual(['Svend press', 'Svend press (2)']);
      expect(conflicts.map((c) => c.reason)).toEqual(['nameClash']);
      expect((await a.db.workouts.get('a-w1'))?.entries[0]?.exerciseId).toBe('a-fly');
    },
  },
  {
    name: 'an exercise deleted on one device and used on the other',
    shared: async ({ a }) => {
      await createExerciseRepo(a.db).put(exercise('x-press', 'Landmine press'));
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await createExerciseRepo(a.db).delete('x-press');
      at(b, 2 * MINUTE);
      await createWorkoutRepo(b.db).put(workout('b-w1', 'x-press'));
    },
    check: async ({ a }, conflicts) => {
      // "In use → archive only" holds across devices.
      expect((await a.db.exercises.get('x-press'))?.archived).toBe(true);
      expect(await a.db.workouts.get('b-w1')).toBeDefined();
      expect(conflicts.map((c) => [c.reason, c.kept])).toEqual([['referencedDelete', 'local']]);
    },
  },
  {
    name: 'foods, entries, a day status and food settings on different devices',
    shared: async ({ a }) => {
      await a.db.foods.add(labelMilk);
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await a.db.foods.add(porridge);
      await a.db.foodEntries.add(milkEntry);
      await a.db.settings.put(DEFAULT_FOOD_SETTINGS);
      at(b, 2 * MINUTE);
      await b.db.foodEntries.add(quickAdd);
      await b.db.foodDays.put(incompleteDay);
    },
    check: async ({ a }, conflicts) => {
      expect(conflicts).toEqual([]);
      expect(await a.db.foods.orderBy('id').toArray()).toEqual([labelMilk, porridge]);
      expect(await a.db.foodEntries.orderBy('id').toArray()).toEqual([milkEntry, quickAdd]);
      expect(await a.db.foodDays.toArray()).toEqual([incompleteDay]);
      expect(await a.db.settings.get('food')).toEqual(DEFAULT_FOOD_SETTINGS);
    },
  },
  {
    name: 'a food deleted on one device and logged on the other',
    shared: async ({ a }) => {
      await a.db.foods.add(labelMilk);
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await a.db.foods.delete(labelMilk.id);
      at(b, 2 * MINUTE);
      await b.db.foodEntries.add(milkEntry);
    },
    check: async ({ a }, conflicts) => {
      expect(await a.db.foods.get(labelMilk.id)).toEqual({ ...labelMilk, archived: true });
      expect(await a.db.foodEntries.toArray()).toEqual([milkEntry]);
      expect(conflicts.map((c) => [c.table, c.reason, c.kept])).toEqual([['foods', 'referencedDelete', 'local']]);
    },
  },
  {
    name: 'the same barcode added on both devices (Q22)',
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await a.db.foods.add(labelMilk);
      await a.db.foodEntries.add(milkEntry);
      at(b, 2 * MINUTE);
      await b.db.foods.add({ ...labelMilk, id: 'milk-2' });
      await b.db.foodEntries.add({ ...milkEntry, id: 'entry-milk-2', foodId: 'milk-2' });
    },
    check: async ({ a }, conflicts) => {
      expect(conflicts).toEqual([]);
      expect(await a.db.foods.where('barcode').equals(labelMilk.barcode ?? '').primaryKeys()).toEqual(['milk-1', 'milk-2']);
      expect((await a.db.foodEntries.orderBy('id').toArray()).map((e) => e.foodId)).toEqual(['milk-1', 'milk-2']);
    },
  },
  {
    name: 'a recipe made on one device, after a food of it was corrected on the other (Q57)',
    shared: async ({ a }) => {
      await a.db.foods.bulkAdd([fdcOats, labelMilk]);
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await editFood(a, labelMilk.id, milkKcal(60));
      at(b, 2 * MINUTE);
      await savePorridge(b);
    },
    check: async (w, conflicts) => {
      expect(conflicts).toEqual([]);
      await expectPorridge(w, porridgeKcal(379, 60));
    },
  },
  {
    name: 'a recipe made on one device, before a food of it was corrected on the other (Q57)',
    shared: async ({ a }) => {
      await a.db.foods.bulkAdd([fdcOats, labelMilk]);
    },
    edits: async ({ a, b }) => {
      at(b, 1 * MINUTE);
      await savePorridge(b);
      at(a, 2 * MINUTE);
      await editFood(a, labelMilk.id, milkKcal(60));
    },
    check: async (w, conflicts) => {
      expect(conflicts).toEqual([]);
      await expectPorridge(w, porridgeKcal(379, 60));
    },
  },
  {
    name: 'two foods of one recipe corrected on two devices (Q57)',
    shared: async (w) => {
      await w.a.db.foods.bulkAdd([fdcOats, labelMilk]);
      await savePorridge(w.a);
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await editFood(a, labelMilk.id, milkKcal(60));
      at(b, 2 * MINUTE);
      await editFood(b, fdcOats.id, oatsKcal(350));
    },
    check: async (w, conflicts) => {
      // Nobody edited the recipe, so its two versions are no conflict.
      expect(conflicts).toEqual([]);
      await expectPorridge(w, porridgeKcal(350, 60));
    },
  },
  {
    name: 'a density typed on one device, another food of the recipe corrected on the other (Q57, Q59)',
    shared: async ({ a }) => {
      await a.db.foods.bulkAdd([fdcOats, juice]);
      await savePorridge(a, { ingredients: withJuice, rawTotalG: 340 });
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await editFood(a, juice.id, { densityGPerMl: 1.04, densityQuality: 'measured' });
      at(b, 2 * MINUTE);
      await editFood(b, fdcOats.id, oatsKcal(350));
    },
    check: async (w, conflicts) => {
      expect(conflicts).toEqual([]);
      await expectPorridge(w, porridgeKcal(350, 47));
      expect((await w.a.db.foods.get(porridge.id))?.recipe?.rawTotalG).toBe(340);
    },
  },
  {
    name: 'the same food of a recipe corrected on both devices',
    shared: async (w) => {
      await w.a.db.foods.bulkAdd([fdcOats, labelMilk]);
      await savePorridge(w.a);
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await editFood(a, labelMilk.id, milkKcal(60));
      at(b, 2 * MINUTE);
      await editFood(b, labelMilk.id, milkKcal(50));
    },
    check: async (w, conflicts) => {
      // One conflict, about the milk; the recipe follows the version kept.
      expect(conflicts.map((c) => [c.key, c.reason])).toEqual([[labelMilk.id, 'concurrentEdit']]);
      await expectPorridge(w, porridgeKcal(379, 50));
    },
  },
  {
    name: 'a recipe edited on one device, a food of it corrected on the other',
    shared: async (w) => {
      await w.a.db.foods.bulkAdd([fdcOats, labelMilk]);
      await savePorridge(w.a);
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await editFood(a, labelMilk.id, milkKcal(60));
      at(b, 2 * MINUTE);
      await savePorridge(b, { name: 'Kaše', cookedYieldG: 400 });
    },
    check: async (w, conflicts) => {
      // The recipe was edited for real, so the other version is still kept.
      expect(conflicts.map((c) => [c.key, (sides(c).lost as Food | null)?.name])).toEqual([[porridge.id, 'Ovesná kaše']]);
      expect((await w.a.db.foods.get(porridge.id))?.name).toBe('Kaše');
      await expectPorridge(w, porridgeKcal(379, 60, 400));
    },
  },
  {
    name: 'a recipe edited on one device, a food of it corrected later on the other (Q62)',
    shared: async (w) => {
      await w.a.db.foods.bulkAdd([fdcOats, labelMilk]);
      await savePorridge(w.a);
    },
    edits: async ({ a, b }) => {
      at(b, 1 * MINUTE);
      await savePorridge(b, { name: 'Kaše', cookedYieldG: 400 });
      at(a, 2 * MINUTE);
      await editFood(a, labelMilk.id, milkKcal(60));
      // Corrected twice: still no edit of the recipe.
      at(a, 3 * MINUTE);
      await editFood(a, labelMilk.id, milkKcal(65));
    },
    check: (w, conflicts) => expectEditKept(w, conflicts, porridgeKcal(379, 65, 400)),
  },
  {
    name: 'a recipe edited on one device, a density of its drink typed later on the other (Q62)',
    shared: async ({ a }) => {
      await a.db.foods.bulkAdd([fdcOats, juice]);
      await savePorridge(a, { ingredients: withJuice, rawTotalG: 345 });
    },
    edits: async ({ a, b }) => {
      at(b, 1 * MINUTE);
      await savePorridge(b, { name: 'Kaše', ingredients: withJuice, rawTotalG: 345, cookedYieldG: 400 });
      at(a, 2 * MINUTE);
      // Typed in the editor of another recipe that uses the drink.
      await createFoodRepo(a.db).saveRecipe(
        { id: 'jelly', name: 'Želé', servings: [], recipe: { ingredients: withJuice.slice(1), rawTotalG: null } },
        { basedOn: null, updateEntries: false, densities: new Map([[juice.id, { densityGPerMl: 1.04, densityQuality: 'measured' }]]) },
      );
    },
    check: async (w, conflicts) => {
      await expectEditKept(w, conflicts, porridgeKcal(379, 47, 400));
      // Weighed as 345 g; the density gives 340 g (Q59).
      for (const { db } of [w.a, w.b]) expect((await db.foods.get(porridge.id))?.recipe?.rawTotalG).toBe(340);
      expect((await w.b.db.foods.get('jelly'))?.recipe?.rawTotalG).toBe(260);
    },
  },
  {
    name: 'a recipe edited on one device, a version of its food kept later from the conflict list on the other (Q62)',
    shared: async (w) => {
      await w.a.db.foods.bulkAdd([fdcOats, labelMilk]);
      await savePorridge(w.a);
    },
    edits: async ({ a, b }) => {
      at(b, 1 * MINUTE);
      await savePorridge(b, { name: 'Kaše', cookedYieldG: 400 });
      at(a, 2 * MINUTE);
      const local = { ...labelMilk, nutrients: { ...labelMilk.nutrients, kcal: 60 } };
      await a.db.syncConflicts.put({
        id: 'milk', table: 'foods', key: labelMilk.id, local, remote: labelMilk, kept: 'remote', reason: 'concurrentEdit', detectedAt: 1, resolvedAt: null,
      });
      expect(await keepVersion(a.db, 'milk', 'local')).toEqual({ ok: true });
    },
    check: (w, conflicts) => expectEditKept(w, conflicts.filter((c) => c.id !== 'milk'), porridgeKcal(379, 60, 400)),
  },
  {
    name: 'a recipe deleted on one device, a food of it corrected later on the other (Q62)',
    shared: async (w) => {
      await w.a.db.foods.bulkAdd([fdcOats, labelMilk]);
      await savePorridge(w.a);
    },
    edits: async ({ a, b }) => {
      at(b, 1 * MINUTE);
      await createFoodRepo(b.db).delete(porridge.id);
      at(a, 2 * MINUTE);
      await editFood(a, labelMilk.id, milkKcal(60));
    },
    check: async ({ a, b }, conflicts) => {
      // Deleting is the owner's edit too; the recomputed version can be kept from the list.
      for (const { db } of [a, b]) expect(await db.foods.get(porridge.id)).toBeUndefined();
      expect(conflicts.map((c) => [c.key, sides(c).kept])).toEqual([[porridge.id, null]]);
    },
  },
  {
    name: 'a starter food seeded on both devices, edited on one (first sync)',
    beforeSignIn: true,
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await seedFood(a.db);
      at(b, 2 * MINUTE);
      await seedFood(b.db);
      await b.db.foods.update(fdcOats.id, { favourite: true });
    },
    check: async ({ a }, conflicts) => {
      expect(conflicts).toEqual([]);
      expect(await a.db.foods.toArray()).toEqual([{ ...fdcOats, favourite: true } satisfies Food]);
    },
  },
  {
    name: 'the same NutriDatabáze export imported on both devices (first sync)',
    beforeSignIn: true,
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await applyNdbImport(a.db, [ndbFood('901'), ndbFood('902')], '1.0');
      at(b, 2 * MINUTE);
      await applyNdbImport(b.db, [ndbFood('901'), ndbFood('902')], '1.0');
    },
    check: async ({ a }, conflicts) => {
      expect(conflicts).toEqual([]);
      expect(await a.db.foods.count()).toBe(2);
    },
  },
  {
    name: 'a newer NutriDatabáze export on one device, a food made a label food on the other (Q46)',
    shared: async ({ a }) => {
      await applyNdbImport(a.db, [ndbFood('901'), ndbFood('902')], '1.0');
    },
    edits: async ({ a, b }) => {
      at(b, 1 * MINUTE);
      await editFood(b, 'ndb-901', { source: 'label', quality: 'measured' });
      // Later, yet the edit wins: an import is no edit of the owner's.
      at(a, 2 * MINUTE);
      await applyNdbImport(a.db, [ndbFood('901', { kcal: 150 }), ndbFood('902', { kcal: 150 })], '2.0');
    },
    check: async ({ a }, conflicts) => {
      expect((await a.db.foods.toArray()).map((f) => [f.id, f.source, f.nutrients.kcal])).toEqual([
        ['ndb-901', 'label', 100],
        ['ndb-902', 'ndb', 150],
      ]);
      expect(conflicts.map((c) => [c.key, (sides(c).lost as Food).nutrients.kcal])).toEqual([['ndb-901', 150]]);
    },
  },
  {
    name: 'goals changed on both devices for one day, measurements and supplements on one',
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await a.db.energyGoals.put(maintain);
      await a.db.bodyMeasurements.put(tapeDay);
      at(b, 2 * MINUTE);
      await b.db.energyGoals.put({ ...maintain, goalOffsetKcal: 250 });
      await b.db.supplements.put(focusPill);
      await b.db.supplementEntries.put(focusSkipped);
    },
    check: async ({ a }, conflicts) => {
      expect((await a.db.energyGoals.toArray()).map((goal) => goal.goalOffsetKcal)).toEqual([250]);
      expect(conflicts.map((c) => [c.table, sides(c).lost])).toEqual([['energyGoals', maintain]]);
      expect(await a.db.bodyMeasurements.toArray()).toEqual([tapeDay]);
      expect(await a.db.supplementEntries.toArray()).toEqual([focusSkipped]);
    },
  },
  {
    name: 'a supplement deleted on one device and logged on the other: archived, the entry stays',
    shared: async ({ a }) => {
      await a.db.supplements.put(focusPill);
    },
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await a.db.supplements.delete(focusPill.id);
      at(b, 2 * MINUTE);
      await b.db.supplementEntries.put(focusTaken);
    },
    check: async ({ a }) => {
      expect(await a.db.supplementEntries.toArray()).toEqual([focusTaken]);
      expect(await a.db.supplements.toArray()).toEqual([{ ...focusPill, archived: true }]);
    },
  },
  {
    name: '"Take daily" on both devices: one entry, the later one',
    shared: async ({ a }) => {
      await a.db.supplements.put(focusPill);
    },
    edits: async ({ a, b }) => {
      const day = { date: focusTaken.date, timeZone: focusTaken.timeZone };
      at(a, 1 * MINUTE);
      await createSupplementEntryRepo(a.db).takeDaily({ ...day, time: '07:00' });
      at(b, 2 * MINUTE);
      await createSupplementEntryRepo(b.db).takeDaily({ ...day, time: focusTaken.time });
    },
    check: async ({ a }, conflicts) => {
      expect(await a.db.supplementEntries.toArray()).toEqual([focusTaken]);
      expect(conflicts.map((c) => [c.table, sides(c).lost])).toEqual([['supplementEntries', { ...focusTaken, time: '07:00' }]]);
    },
  },
  {
    name: 'records logged on both devices before signing in (first sync)',
    beforeSignIn: true,
    edits: async ({ a, b }) => {
      at(a, 1 * MINUTE);
      await createDayLogRepo(a.db).putMany([day('2026-12-17', weighed(80)), day('2026-12-18', weighed(80))]);
      at(b, 2 * MINUTE);
      await createDayLogRepo(b.db).putMany([day('2026-12-18', weighed(81)), day('2026-12-19', weighed(81))]);
    },
    check: async ({ a }, conflicts) => {
      // Captured since the update, so stamped: the later write wins.
      expect((await a.db.dayLogs.toArray()).map((d) => d.weightKg.value)).toEqual([80, 81, 81]);
      expect(conflicts.map((c) => [c.key, sides(c).lost])).toEqual([['2026-12-18', day('2026-12-18', weighed(80))]]);
    },
  },
  {
    name: 'records from before the sync update on both devices (first sync)',
    beforeSignIn: true,
    edits: async ({ a, b }) => {
      await createDayLogRepo(a.db).putMany([day('2026-12-17', weighed(80)), day('2026-12-18', weighed(80))]);
      await createDayLogRepo(b.db).putMany([day('2026-12-18', weighed(81)), day('2026-12-19', weighed(81))]);
      // As if written by the app before schema v4: no stamps at all.
      for (const d of [a, b]) {
        await d.db.syncMeta.clear();
        await d.db.outbox.clear();
      }
    },
    check: async ({ a }, conflicts) => {
      // Seeds merge silently; the one day on both: the first pushed stays, the other is kept.
      expect((await a.db.dayLogs.toArray()).map((d) => d.date)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19']);
      expect(conflicts).toHaveLength(1);
      const [c] = conflicts;
      expect(c).toMatchObject({ table: 'dayLogs', key: '2026-12-18', kept: 'remote', reason: 'concurrentEdit' });
      const versions = [c?.local, c?.remote].map((v) => (v as DayLog | null)?.weightKg.value).sort();
      expect(versions).toEqual([80, 81]);
      expect(await a.db.dayLogs.get('2026-12-18')).toEqual(c?.remote);
    },
  },
];

async function run(scenario: Scenario, order: Order): Promise<World> {
  const w = world(scenario.skewBMs);
  const { a, b } = w;
  await seedExercisesIfEmpty(a.db);
  await seedExercisesIfEmpty(b.db);
  const login = { serverUrl: w.pb.baseUrl, email: EMAIL, password: PASSWORD };
  if (scenario.beforeSignIn === true) {
    await scenario.edits(w);
    expect(await signIn(a.db, a.deps, login)).toMatchObject({ ok: true });
    expect(await signIn(b.db, b.deps, login)).toMatchObject({ ok: true });
  } else {
    await scenario.shared?.(w);
    expect(await signIn(a.db, a.deps, login)).toMatchObject({ ok: true });
    expect(await signIn(b.db, b.deps, login)).toMatchObject({ ok: true });
    await sync(a);
    await sync(b);
    await expectConverged(w);
    expect(await allConflicts(w)).toEqual([]);
    // Offline edits; a sync attempt fails and keeps them queued.
    a.net.offline = true;
    b.net.offline = true;
    await scenario.edits(w);
    const queued = [await a.db.outbox.count(), await b.db.outbox.count()];
    await sync(a);
    await sync(b);
    expect([await a.db.outbox.count(), await b.db.outbox.count()]).toEqual(queued);
    a.net.offline = false;
    b.net.offline = false;
  }
  at(a, 10 * MINUTE);
  at(b, 10 * MINUTE, scenario.skewBMs);
  await firstContact(w, order);
  await settle(w);
  await expectConverged(w);
  return w;
}

describe('two devices converge', () => {
  for (const scenario of SCENARIOS) {
    describe(scenario.name, () => {
      it.each(ORDERS)('%s', async (order) => {
        const w = await run(scenario, order);
        await scenario.check(w, await allConflicts(w));
      });
    });
  }
});

describe('recipes recomputed after a pull (Q57)', () => {
  /** Both devices signed in, with the oats and the milk. */
  async function shared(): Promise<World> {
    const w = world();
    const login = { serverUrl: w.pb.baseUrl, email: EMAIL, password: PASSWORD };
    await w.a.db.foods.bulkAdd([fdcOats, labelMilk]);
    await signIn(w.a.db, w.a.deps, login);
    await signIn(w.b.db, w.b.deps, login);
    await settle(w);
    return w;
  }

  it('sends the recomputed recipe once, and then nothing more', async () => {
    const w = await shared();
    const { a, b } = w;
    at(a, 1 * MINUTE);
    await editFood(a, labelMilk.id, milkKcal(60));
    at(b, 2 * MINUTE);
    await savePorridge(b);
    // B sends the recipe with the old milk; A corrects it and sends it back.
    expect(await sync(b)).toMatchObject({ pushed: 1 });
    expect(await sync(a)).toMatchObject({ pulled: 1, pushed: 2, conflicts: 0 });
    expect(await sync(b)).toMatchObject({ pulled: 2, pushed: 0, conflicts: 0 });
    await expectConverged(w);
    const before = [await snapshot(a.db), w.pb.rowsOf(w.userId)];
    for (let hour = 1; hour <= 5; hour += 1) {
      for (const d of [a, b]) {
        at(d, hour * 60 * MINUTE);
        expect(await sync(d)).toMatchObject({ pulled: 0, pushed: 0, conflicts: 0 });
      }
    }
    expect([await snapshot(a.db), w.pb.rowsOf(w.userId)]).toEqual(before);
  });

  it('sends a recipe edit corrected with the food of the other device once, and then nothing more (Q62)', async () => {
    const w = await shared();
    const { a, b } = w;
    await savePorridge(a);
    await settle(w);
    at(b, 1 * MINUTE);
    await savePorridge(b, { name: 'Kaše' });
    at(a, 2 * MINUTE);
    await editFood(a, labelMilk.id, milkKcal(60));
    // A sends the milk and its recipe; B keeps its edit, corrects it and sends it.
    expect(await sync(a)).toMatchObject({ pulled: 0, pushed: 2, conflicts: 0 });
    expect(await sync(b)).toMatchObject({ pulled: 1, pushed: 1, conflicts: 1 });
    expect(await sync(a)).toMatchObject({ pulled: 1, pushed: 0, conflicts: 0 });
    await expectConverged(w);
    const before = [await snapshot(a.db), w.pb.rowsOf(w.userId)];
    for (let hour = 1; hour <= 5; hour += 1) {
      for (const d of [a, b]) {
        at(d, hour * 60 * MINUTE);
        expect(await sync(d)).toMatchObject({ pulled: 0, pushed: 0, conflicts: 0 });
      }
    }
    expect([await snapshot(a.db), w.pb.rowsOf(w.userId)]).toEqual(before);
  });

  it('an edit of the recipe wins over an earlier version recomputed later on the other device', async () => {
    const w = await shared();
    const { a, b } = w;
    at(a, 1 * MINUTE);
    await editFood(a, labelMilk.id, milkKcal(60));
    at(b, 2 * MINUTE);
    await savePorridge(b);
    await sync(b);
    at(b, 3 * MINUTE);
    await savePorridge(b, { name: 'Kaše', cookedYieldG: 400 });
    // Only now does A see the first version, and correct it.
    at(a, 10 * MINUTE);
    await sync(a);
    await settle(w);
    await expectConverged(w);
    expect(await a.db.foods.get(porridge.id)).toMatchObject({ name: 'Kaše', recipe: { cookedYieldG: 400 } });
    await expectPorridge(w, porridgeKcal(379, 60, 400));
  });

  it('a sync cut off between two pages is made up for by the next one', async () => {
    const w = await shared();
    const { a, b } = w;
    at(b, 1 * MINUTE);
    await savePorridge(b);
    at(a, 2 * MINUTE);
    await editFood(a, labelMilk.id, milkKcal(60));
    await createDayLogRepo(a.db).put(day('2026-12-19', weighed(80)));
    await sync(a);
    b.deps.pageSize = 1;
    // The connection goes once the milk is here.
    const cutOff = (): void => {
      b.net.offline = true;
      b.db.foods.hook('updating').unsubscribe(cutOff);
    };
    b.db.foods.hook('updating', cutOff);
    expect((await syncNow(b.db, b.deps)).status).toBe('offline');
    expect((await b.db.foods.get(labelMilk.id))?.nutrients.kcal).toBe(60);
    expect((await b.db.foods.get(porridge.id))?.nutrients.kcal).toBeCloseTo(porridgeKcal(379, 47), 5);
    b.net.offline = false;
    await settle(w);
    await expectConverged(w);
    await expectPorridge(w, porridgeKcal(379, 60));
    expect(await allConflicts(w)).toEqual([]);
  });
});

describe('Undo after the delete was synced', () => {
  async function deletedOnBoth() {
    const w = world();
    const { a, b, pb } = w;
    const login = { serverUrl: pb.baseUrl, email: EMAIL, password: PASSWORD };
    await createDayLogRepo(a.db).put(day('2026-12-18', weighed(80)));
    await signIn(a.db, a.deps, login);
    await signIn(b.db, b.deps, login);
    await settle(w);
    at(a, 1 * MINUTE);
    const deleted = await createDayLogRepo(a.db).delete('2026-12-18');
    if (deleted === null) throw new Error('Nothing was deleted');
    await settle(w);
    expect(await b.db.dayLogs.count()).toBe(0);
    return { w, deleted };
  }

  it('brings the record back on every device, without a conflict', async () => {
    const { w, deleted } = await deletedOnBoth();
    expect(await deleted.undo()).toBe('restored');
    await settle(w);
    await expectConverged(w);
    expect(await w.b.db.dayLogs.toArray()).toEqual([day('2026-12-18', weighed(80))]);
    expect(await allConflicts(w)).toEqual([]);
  });

  it('leaves alone what another device logged for that day meanwhile', async () => {
    const { w, deleted } = await deletedOnBoth();
    at(w.b, 2 * MINUTE);
    await createDayLogRepo(w.b.db).put(day('2026-12-18', weighed(79)));
    await settle(w);
    expect(await deleted.undo()).toBe('exists');
    await settle(w);
    await expectConverged(w);
    expect(await w.a.db.dayLogs.toArray()).toEqual([day('2026-12-18', weighed(79))]);
  });
});

describe('after the server is restored from a backup', () => {
  it('"send everything again" on each device brings the server up to date, without conflicts', async () => {
    const w = world();
    const { a, b, pb } = w;
    const login = { serverUrl: pb.baseUrl, email: EMAIL, password: PASSWORD };
    await createDayLogRepo(a.db).put(day('2026-12-18', weighed(80)));
    await signIn(a.db, a.deps, login);
    await signIn(b.db, b.deps, login);
    await settle(w);
    const nightly = pb.backup();
    // After the backup: an edit on A, a new day on B, a delete on A; both devices see them.
    at(a, 1 * MINUTE);
    await createDayLogRepo(a.db).put(day('2026-12-18', weighed(79)));
    at(b, 2 * MINUTE);
    await createDayLogRepo(b.db).put(day('2026-12-19', weighed(81)));
    await settle(w);
    at(a, 3 * MINUTE);
    await createDayLogRepo(a.db).delete('2026-12-19');
    await sync(a);
    // The card fails; the server comes back from last night's backup.
    pb.restore(nightly);
    await settle(w);
    expect(pb.rowsOf(w.userId).map((r) => r.key)).toEqual(['2026-12-18']);
    expect(pb.rowsOf(w.userId)[0]?.data).toEqual(day('2026-12-18', weighed(80)));

    await resendAll(a.db);
    await resendAll(b.db);
    await settle(w);
    await expectConverged(w);
    expect((await a.db.dayLogs.toArray()).map((d) => [d.date, d.weightKg.value])).toEqual([['2026-12-18', 79]]);
    expect(await allConflicts(w)).toEqual([]);
  });
});

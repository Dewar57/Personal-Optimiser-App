// Two-device simulation (M3s plan §8): two databases on fake-indexeddb and
// the in-memory fake of the server. Both devices edit while offline, then
// sync in every order, including one device's whole sync between the
// other's pull and push. Afterwards both hold the same records and stamps
// as the server, and the losing versions are in the conflict lists.
import { describe, expect, it } from 'vitest';
import { fdcOats, incompleteDay, labelMilk, milkEntry, porridge, quickAdd } from '../../test/foodFixtures.ts';
import { FakePocketBase } from '../../test/fakePocketBase.ts';
import { PoeDb } from '../db.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { createDayLogRepo } from '../repos/dayLogRepo.ts';
import { createExerciseRepo } from '../repos/exerciseRepo.ts';
import { createSettingsRepo } from '../repos/settingsRepo.ts';
import { createWorkoutRepo } from '../repos/workoutRepo.ts';
import type { DayLog } from '../schema/dayLog.ts';
import { DEFAULT_FOOD_SETTINGS, type Food } from '../schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../schema/settings.ts';
import type { Exercise, Workout } from '../schema/strength.ts';
import { SYNCED_TABLES, type SyncConflict } from '../schema/sync.ts';
import { seedExercisesIfEmpty } from '../seed/exercises.ts';
import { markTransaction } from './capture.ts';
import { resendAll, signIn, syncNow, type SyncDeps, type SyncOutcome } from './engine.ts';
import { syncedTable } from './records.ts';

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

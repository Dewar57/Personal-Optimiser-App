import { Dexie } from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { PoeDb } from '../db.ts';
import { createDayLogRepo } from '../repos/dayLogRepo.ts';
import { createDraftRepo } from '../repos/draftRepo.ts';
import { createExerciseRepo } from '../repos/exerciseRepo.ts';
import { createRoutineRepo } from '../repos/routineRepo.ts';
import { createSettingsRepo } from '../repos/settingsRepo.ts';
import { createWorkoutRepo } from '../repos/workoutRepo.ts';
import type { DayLog } from '../schema/dayLog.ts';
import { DEFAULT_ENERGY_SETTINGS, type EnergySettings } from '../schema/settings.ts';
import type { Exercise, Routine, Workout, WorkoutDraft } from '../schema/strength.ts';
import type { RemoteRecord, SyncedTable } from '../schema/sync.ts';
import { SEED_EXERCISES, seedExercisesIfEmpty } from '../seed/exercises.ts';
import { applyRemotePage } from './apply.ts';
import { markSyncEngineTransaction } from './capture.ts';
import { prepareFirstSync } from './firstSync.ts';

// Device ids, ordered: LOW < OWN < HIGH (the tie-break order of plan §8).
const LOW = '00000000-0000-4000-8000-00000000000a';
const OWN = '0b9c3f6e-5a1d-4c2b-9e8f-7a6b5c4d3e2f';
const HIGH = 'f0000000-0000-4000-8000-00000000000f';
const T0 = 1_766_000_000_000;

const opened: PoeDb[] = [];
afterEach(async () => {
  for (const db of opened.splice(0)) {
    db.close();
    await Dexie.delete(db.name);
  }
});

let n = 0;
/** A device whose wall clock reads T0, T0 + 1, … (or `wall.at`, once set). */
function device(deviceId = OWN) {
  let clock = T0;
  const wall: { at: number | null } = { at: null };
  const db = new PoeDb(`poe-apply-${++n}`, undefined, { now: () => wall.at ?? clock++, newDeviceId: () => deviceId });
  opened.push(db);
  let ids = 0;
  const newId = () => `00000000-0000-4000-8000-${String(++ids).padStart(12, '0')}`;
  const apply = (page: readonly unknown[]) => applyRemotePage(db, page, { newId });
  return { db, wall, apply };
}

const put = (table: string, key: string, data: unknown, updatedAt: number, deviceId = HIGH): RemoteRecord => ({
  table,
  key,
  data,
  updatedAt,
  deviceId,
  deleted: false,
});
const del = (table: string, key: string, updatedAt: number, deviceId = HIGH): RemoteRecord => ({
  table,
  key,
  data: null,
  updatedAt,
  deviceId,
  deleted: true,
});

const day = (date: string, extra: Partial<DayLog> = {}): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  intakeKcal: { value: 2100, quality: 'estimated', source: 'manual' },
  isTrainingDay: false,
  schemaVersion: 1,
  ...extra,
});
const withWeight = (date: string, weightKg: number) =>
  day(date, { weightKg: { value: weightKg, quality: 'measured', source: 'manual' } });
const withCaffeine = (date: string) => day(date, { caffeine: [{ time: '08:00', mg: 120 }] });

const exercise = (id: string, name: string, extra: Partial<Exercise> = {}): Exercise => ({
  id,
  name,
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: [] },
  archived: false,
  origin: 'user',
  schemaVersion: 1,
  ...extra,
});

const workout = (id: string, exerciseId: string): Workout => ({
  id,
  date: '2026-12-18',
  timeZone: 'Europe/Prague',
  source: 'manual',
  entries: [{ exerciseId, sets: [{ type: 'working', loadKg: 60, reps: 8, effort: null }] }],
  schemaVersion: 1,
});

const routine = (id: string, exerciseId: string): Routine => ({
  id,
  name: 'Push',
  archived: false,
  items: [{ exerciseId, sets: 3, repsMin: 8, repsMax: 12, targetRir: 2, restSec: null }],
  schemaVersion: 1,
});

const draftWith = (exerciseId: string): WorkoutDraft => ({
  id: 'active',
  date: '2026-12-18',
  timeZone: 'Europe/Prague',
  startTime: '17:00',
  source: 'manual',
  routineId: null,
  entries: [{ exerciseId, sets: [{ type: 'working', loadKg: 40, reps: 10, effort: null, done: true }] }],
  rest: null,
  schemaVersion: 1,
});

const U1 = '1a1a1a1a-0000-4000-8000-000000000001';
const U2 = '2b2b2b2b-0000-4000-8000-000000000002';

/** As if pushed and accepted: the outbox row goes, the meta stays. */
async function pushed(db: PoeDb, table: SyncedTable, key: string): Promise<void> {
  await db.outbox.delete([table, key]);
}

/** Writes as data from before schema v4: no meta, no outbox row. */
async function writePreV4(db: PoeDb, write: () => Promise<unknown>): Promise<void> {
  await db.transaction('rw', [db.dayLogs, db.settings, db.exercises, db.workouts, db.routines], async (tx) => {
    markSyncEngineTransaction(tx);
    await write();
  });
}

const metaOf = (db: PoeDb, table: SyncedTable, key: string) => db.syncMeta.get([table, key]);
const outboxOf = (db: PoeDb, table: SyncedTable, key: string) => db.outbox.get([table, key]);

describe('apply: records not pending locally', () => {
  it('writes a record it has never seen, with its meta, and captures nothing', async () => {
    const { db, apply } = device();
    const result = await apply([put('dayLogs', '2026-12-18', day('2026-12-18'), T0 + 5)]);
    expect(result).toEqual({ applied: 1, conflicts: [], skipped: [] });
    expect(await db.dayLogs.get('2026-12-18')).toEqual(day('2026-12-18'));
    expect(await metaOf(db, 'dayLogs', '2026-12-18')).toEqual({
      table: 'dayLogs',
      key: '2026-12-18',
      updatedAt: T0 + 5,
      deviceId: HIGH,
      deleted: false,
    });
    expect(await db.outbox.count()).toBe(0);
  });

  it('newer remote wins over a synced local record without a conflict', async () => {
    const { db, apply } = device();
    await createDayLogRepo(db).put(withWeight('2026-12-18', 80));
    await pushed(db, 'dayLogs', '2026-12-18');
    const result = await apply([put('dayLogs', '2026-12-18', withWeight('2026-12-18', 79), T0 + 100)]);
    expect(result.applied).toBe(1);
    expect((await db.dayLogs.get('2026-12-18'))?.weightKg.value).toBe(79);
    expect((await metaOf(db, 'dayLogs', '2026-12-18'))?.updatedAt).toBe(T0 + 100);
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('ignores an older or equal remote version: stale data and its own echo', async () => {
    const { db, wall, apply } = device();
    wall.at = T0 + 50;
    await createDayLogRepo(db).put(withWeight('2026-12-18', 80));
    await pushed(db, 'dayLogs', '2026-12-18');
    const result = await apply([
      put('dayLogs', '2026-12-18', withWeight('2026-12-18', 70), T0 + 10),
      put('dayLogs', '2026-12-18', withWeight('2026-12-18', 80), T0 + 50, OWN),
    ]);
    expect(result.applied).toBe(0);
    expect((await db.dayLogs.get('2026-12-18'))?.weightKg.value).toBe(80);
    expect(await metaOf(db, 'dayLogs', '2026-12-18')).toMatchObject({ updatedAt: T0 + 50, deviceId: OWN });
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('breaks a tie on updatedAt by device id', async () => {
    const { db, wall, apply } = device();
    wall.at = T0;
    await createDayLogRepo(db).putMany([withWeight('2026-12-17', 80), withWeight('2026-12-18', 80)]);
    await db.outbox.clear();
    await apply([
      put('dayLogs', '2026-12-17', withWeight('2026-12-17', 70), T0, LOW),
      put('dayLogs', '2026-12-18', withWeight('2026-12-18', 70), T0, HIGH),
    ]);
    expect((await db.dayLogs.get('2026-12-17'))?.weightKg.value).toBe(80);
    expect((await db.dayLogs.get('2026-12-18'))?.weightKg.value).toBe(70);
    expect((await metaOf(db, 'dayLogs', '2026-12-18'))?.deviceId).toBe(HIGH);
  });

  it('applies tombstones, and keeps one for a record it never had', async () => {
    const { db, apply } = device();
    await createDayLogRepo(db).put(day('2026-12-18'));
    await pushed(db, 'dayLogs', '2026-12-18');
    const result = await apply([del('dayLogs', '2026-12-18', T0 + 10), del('workouts', 'w9', T0 + 11)]);
    expect(result.applied).toBe(2);
    expect(await db.dayLogs.get('2026-12-18')).toBeUndefined();
    expect(await metaOf(db, 'dayLogs', '2026-12-18')).toMatchObject({ deleted: true, updatedAt: T0 + 10 });
    expect(await metaOf(db, 'workouts', 'w9')).toMatchObject({ deleted: true, updatedAt: T0 + 11 });
    expect(await db.outbox.count()).toBe(0);
  });

  it('is idempotent: the pull overlap re-delivers a page and nothing changes', async () => {
    const { db, apply } = device();
    await createDayLogRepo(db).put(withWeight('2026-12-18', 80));
    const page = [
      put('dayLogs', '2026-12-18', withWeight('2026-12-18', 79), T0 + 100),
      put('exercises', U1, exercise(U1, 'Cable fly'), T0 + 101),
      del('dayLogs', '2026-12-17', T0 + 102),
    ];
    const first = await apply(page);
    expect(first.conflicts).toHaveLength(1); // the pending local weight lost
    const snapshot = {
      days: await db.dayLogs.toArray(),
      exercises: await db.exercises.toArray(),
      meta: await db.syncMeta.toArray(),
      outbox: await db.outbox.toArray(),
    };
    const again = await apply(page);
    expect(again).toEqual({ applied: 0, conflicts: [], skipped: [] });
    expect({
      days: await db.dayLogs.toArray(),
      exercises: await db.exercises.toArray(),
      meta: await db.syncMeta.toArray(),
      outbox: await db.outbox.toArray(),
    }).toEqual(snapshot);
    expect(await db.syncConflicts.count()).toBe(1);
  });
});

describe('apply: pending local changes and conflicts', () => {
  it('a newer remote beats a pending local edit: remote written, local kept as a conflict, outbox row dropped', async () => {
    const { db, apply } = device();
    await createDayLogRepo(db).put(withCaffeine('2026-12-18'));
    const result = await apply([put('dayLogs', '2026-12-18', withWeight('2026-12-18', 79), T0 + 100)]);
    expect(result.applied).toBe(1);
    expect(await db.dayLogs.get('2026-12-18')).toEqual(withWeight('2026-12-18', 79));
    expect(await outboxOf(db, 'dayLogs', '2026-12-18')).toBeUndefined();
    expect(result.conflicts).toEqual([
      {
        id: '00000000-0000-4000-8000-000000000001',
        table: 'dayLogs',
        key: '2026-12-18',
        local: withCaffeine('2026-12-18'),
        remote: withWeight('2026-12-18', 79),
        resolvedAt: null,
        reason: 'concurrentEdit',
      },
    ]);
    expect(await db.syncConflicts.toArray()).toEqual(result.conflicts);
  });

  it('a pending local edit beats an older unseen remote: local stays for push, remote kept as a conflict', async () => {
    // Plan §4: weight logged on the phone, caffeine on the desktop, same day, before either synced.
    const { db, wall, apply } = device();
    wall.at = T0 + 100;
    await createDayLogRepo(db).put(withCaffeine('2026-12-18'));
    const phone = put('dayLogs', '2026-12-18', withWeight('2026-12-18', 79), T0 + 5);
    const result = await apply([phone]);
    expect(result.applied).toBe(0);
    expect(await db.dayLogs.get('2026-12-18')).toEqual(withCaffeine('2026-12-18'));
    expect(result.conflicts).toMatchObject([
      { key: '2026-12-18', local: withCaffeine('2026-12-18'), remote: withWeight('2026-12-18', 79), reason: 'concurrentEdit' },
    ]);
    // Still pending, now against the version it has seen; the overlap re-delivery adds nothing.
    expect(await outboxOf(db, 'dayLogs', '2026-12-18')).toEqual({
      table: 'dayLogs',
      key: '2026-12-18',
      updatedAt: T0 + 100,
      base: { updatedAt: T0 + 5, deviceId: HIGH },
    });
    expect((await apply([phone])).conflicts).toEqual([]);
    expect(await db.syncConflicts.count()).toBe(1);
  });

  it('a local edit made after a pull is no conflict with the version it replaced', async () => {
    const { db, wall, apply } = device();
    const remote = put('dayLogs', '2026-12-18', withWeight('2026-12-18', 79), T0 + 5);
    await apply([remote]);
    wall.at = T0 + 1; // behind the remote clock: the hybrid clock still stamps above it
    await createDayLogRepo(db).put(withWeight('2026-12-18', 78));
    expect(await outboxOf(db, 'dayLogs', '2026-12-18')).toEqual({
      table: 'dayLogs',
      key: '2026-12-18',
      updatedAt: T0 + 6,
      base: { updatedAt: T0 + 5, deviceId: HIGH },
    });
    const again = await apply([remote]);
    expect(again.conflicts).toEqual([]);
    expect((await db.dayLogs.get('2026-12-18'))?.weightKg.value).toBe(78);
    expect(await outboxOf(db, 'dayLogs', '2026-12-18')).toBeDefined();
  });

  it('its own earlier version coming back is no conflict', async () => {
    const { db, apply } = device();
    const repo = createDayLogRepo(db);
    await repo.put(withWeight('2026-12-18', 80)); // T0, pushed while the next edit was made
    await repo.put(withWeight('2026-12-18', 79)); // T0 + 1, still pending
    const result = await apply([put('dayLogs', '2026-12-18', withWeight('2026-12-18', 80), T0, OWN)]);
    expect(result.conflicts).toEqual([]);
    expect((await db.dayLogs.get('2026-12-18'))?.weightKg.value).toBe(79);
    expect((await outboxOf(db, 'dayLogs', '2026-12-18'))?.updatedAt).toBe(T0 + 1);
  });

  it('identical data never conflicts: the server version is adopted and nothing is left to push', async () => {
    const { db, wall, apply } = device();
    wall.at = T0 + 50;
    await createDayLogRepo(db).putMany([day('2026-12-17'), day('2026-12-18')]);
    // Key order differs from the local copy; the data is the same.
    const reordered = Object.fromEntries(Object.entries(day('2026-12-18')).reverse());
    const result = await apply([
      put('dayLogs', '2026-12-17', day('2026-12-17'), T0 + 10),
      put('dayLogs', '2026-12-18', reordered, T0 + 90),
    ]);
    expect(result).toEqual({ applied: 0, conflicts: [], skipped: [] });
    expect(await db.outbox.count()).toBe(0);
    expect((await metaOf(db, 'dayLogs', '2026-12-17'))?.updatedAt).toBe(T0 + 10);
    expect((await metaOf(db, 'dayLogs', '2026-12-18'))?.updatedAt).toBe(T0 + 90);
  });

  it('a delete on both sides is identical too', async () => {
    const { db, apply } = device();
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-18'));
    await pushed(db, 'dayLogs', '2026-12-18');
    await repo.delete('2026-12-18');
    const result = await apply([del('dayLogs', '2026-12-18', T0 + 100)]);
    expect(result.conflicts).toEqual([]);
    expect(await db.outbox.count()).toBe(0);
  });

  it('a remote delete beats an older pending edit; the edit is kept as a conflict', async () => {
    const { db, apply } = device();
    await createDayLogRepo(db).put(day('2026-12-18'));
    const result = await apply([del('dayLogs', '2026-12-18', T0 + 100)]);
    expect(await db.dayLogs.get('2026-12-18')).toBeUndefined();
    expect(result.conflicts).toMatchObject([{ local: day('2026-12-18'), remote: null, reason: 'concurrentEdit' }]);
  });

  it('a pending local delete beats an older unseen remote edit; the edit is kept as a conflict', async () => {
    const { db, wall, apply } = device();
    await apply([put('dayLogs', '2026-12-18', day('2026-12-18'), T0 + 10, LOW)]);
    wall.at = T0 + 100;
    await createDayLogRepo(db).delete('2026-12-18');
    const edit = put('dayLogs', '2026-12-18', withWeight('2026-12-18', 79), T0 + 50, HIGH);
    const result = await apply([edit]);
    expect(await db.dayLogs.get('2026-12-18')).toBeUndefined();
    expect(result.conflicts).toMatchObject([{ local: null, remote: withWeight('2026-12-18', 79) }]);
    // A remote version older than one the server already took from this device is stale, not a conflict.
    await pushed(db, 'dayLogs', '2026-12-18');
    await createDayLogRepo(db).put(day('2026-12-18'));
    expect((await apply([edit])).conflicts).toEqual([]);
  });
});

describe('apply: records from before the first sync (clock 0)', () => {
  it('two clock-0 records: the server copy stays whatever the device ids, the local one goes to conflicts', async () => {
    for (const remoteDevice of [LOW, HIGH]) {
      const { db, apply } = device();
      const mine: EnergySettings = { ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -300 };
      await writePreV4(db, () => db.settings.put(mine));
      expect(await prepareFirstSync(db)).toBe(1);
      const server: EnergySettings = { ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: 250 };
      const result = await apply([put('settings', 'energy', server, 0, remoteDevice)]);
      expect(await createSettingsRepo(db).getEnergy()).toEqual(server);
      expect(await metaOf(db, 'settings', 'energy')).toMatchObject({ updatedAt: 0, deviceId: remoteDevice });
      expect(await outboxOf(db, 'settings', 'energy')).toBeUndefined();
      expect(result.conflicts).toMatchObject([{ key: 'energy', local: mine, remote: server, reason: 'concurrentEdit' }]);
    }
  });

  it('any real edit beats a clock-0 record', async () => {
    const { db, apply } = device();
    await writePreV4(db, () => db.dayLogs.put(withWeight('2026-12-18', 80)));
    await prepareFirstSync(db);
    const result = await apply([put('dayLogs', '2026-12-18', withWeight('2026-12-18', 79), 1, LOW)]);
    expect((await db.dayLogs.get('2026-12-18'))?.weightKg.value).toBe(79);
    expect(result.conflicts).toHaveLength(1);
  });

  it('a record without meta (not yet prepared) loses to any remote version and is kept as a conflict', async () => {
    const { db, apply } = device();
    await writePreV4(db, () => db.dayLogs.bulkPut([withWeight('2026-12-17', 80), withWeight('2026-12-18', 80)]));
    const result = await apply([
      put('dayLogs', '2026-12-17', withWeight('2026-12-17', 80), 0, LOW),
      put('dayLogs', '2026-12-18', withWeight('2026-12-18', 79), 0, LOW),
    ]);
    expect((await db.dayLogs.get('2026-12-18'))?.weightKg.value).toBe(79);
    expect(result.conflicts).toMatchObject([{ key: '2026-12-18', local: withWeight('2026-12-18', 80) }]);
    expect(await metaOf(db, 'dayLogs', '2026-12-17')).toMatchObject({ updatedAt: 0, deviceId: LOW });
    expect(await db.outbox.count()).toBe(0);
  });
});

describe('apply: seeded exercises', () => {
  const remoteSeeds = (updatedAt: number, deviceId: string) =>
    SEED_EXERCISES.map((e) => put('exercises', e.id, e, updatedAt, deviceId));

  it('two devices’ seeds merge without conflicts, at clock 0 or at a wall-clock time', async () => {
    for (const updatedAt of [0, T0 + 500]) {
      const { db, apply } = device();
      await seedExercisesIfEmpty(db);
      const result = await apply(remoteSeeds(updatedAt, LOW));
      expect(result).toEqual({ applied: 0, conflicts: [], skipped: [] });
      expect(await db.outbox.count()).toBe(0);
      expect(new Set((await db.syncMeta.toArray()).map((m) => `${m.updatedAt}/${m.deviceId}`))).toEqual(
        new Set([`${updatedAt}/${LOW}`]),
      );
    }
  });

  it('a seed edited elsewhere replaces the untouched local seed without a conflict', async () => {
    const { db, apply } = device();
    await seedExercisesIfEmpty(db);
    const [first, second] = SEED_EXERCISES;
    if (first === undefined || second === undefined) throw new Error('no seeds');
    const result = await apply([
      put('exercises', first.id, { ...first, archived: true }, T0 + 5),
      put('exercises', second.id, { ...second, restSec: 90 }, 0, LOW), // edited before the other device's first sync
      del('exercises', 'seed-hammer-curl', T0 + 6),
    ]);
    expect(result.conflicts).toEqual([]);
    expect((await db.exercises.get(first.id))?.archived).toBe(true);
    expect((await db.exercises.get(second.id))?.restSec).toBe(90);
    expect(await db.exercises.get('seed-hammer-curl')).toBeUndefined();
  });

  it('a seed edited on this device that loses is kept as a conflict', async () => {
    const { db, apply } = device();
    await seedExercisesIfEmpty(db);
    const first = SEED_EXERCISES[0];
    if (first === undefined) throw new Error('no seeds');
    await createExerciseRepo(db).setArchived(first.id, true);
    const result = await apply([put('exercises', first.id, { ...first, restSec: 60 }, T0 + 100)]);
    expect(result.conflicts).toMatchObject([{ key: first.id, local: { ...first, archived: true }, reason: 'concurrentEdit' }]);
  });
});

describe('apply: validation', () => {
  it('skips and reports invalid records; the rest of the page applies', async () => {
    const { db, apply } = device();
    const result = await apply([
      put('dayLogs', '2026-12-18', withWeight('2026-12-18', 3000), T0 + 1),
      put('dayLogs', '2026-12-19', day('2026-12-20'), T0 + 2),
      put('foodLogs', 'f1', { id: 'f1' }, T0 + 9),
      { ...put('dayLogs', '2026-12-21', day('2026-12-21'), T0 + 4), deviceId: 'not-a-device' },
      'garbage',
      put('dayLogs', '2026-12-22', day('2026-12-22'), T0 + 3),
    ]);
    expect(result.applied).toBe(1);
    expect(result.skipped.map((s) => `${s.table}/${s.key}`)).toEqual([
      'dayLogs/2026-12-18',
      'dayLogs/2026-12-19',
      'foodLogs/f1',
      'dayLogs/2026-12-21',
      '?/?',
    ]);
    expect(result.skipped[1]?.message).toBe('record key 2026-12-20 does not match 2026-12-19');
    expect(result.skipped[2]?.message).toContain('unknown table');
    expect((await db.dayLogs.toArray()).map((d) => d.date)).toEqual(['2026-12-22']);
    expect(await db.syncMeta.count()).toBe(1);
  });
});

describe('apply: hybrid clock', () => {
  it('raises the clock to every remote clock in the page, skipped records included', async () => {
    const { db, wall, apply } = device();
    await apply([put('dayLogs', '2026-12-18', day('2026-12-18'), T0 + 60_000), put('foodLogs', 'f1', {}, T0 + 90_000)]);
    expect((await db.syncState.get('sync'))?.clock).toBe(T0 + 90_000);
    wall.at = T0 + 10; // this device runs behind
    await createDayLogRepo(db).put(withWeight('2026-12-18', 79));
    expect((await metaOf(db, 'dayLogs', '2026-12-18'))?.updatedAt).toBe(T0 + 90_001);
  });

  it('creates the sync state on a device that has none', async () => {
    const { db, apply } = device();
    await apply([put('dayLogs', '2026-12-18', day('2026-12-18'), T0 + 5)]);
    expect(await db.syncState.get('sync')).toMatchObject({ deviceId: OWN, clock: T0 + 5, pullCursor: null });
  });
});

describe('apply: referenced delete', () => {
  const setups: [string, (db: PoeDb) => Promise<unknown>][] = [
    ['a workout', (db) => createWorkoutRepo(db).put(workout('w1', U1))],
    ['a routine', (db) => createRoutineRepo(db).put(routine('r1', U1))],
    ['the workout in progress', (db) => createDraftRepo(db).save(draftWith(U1))],
  ];

  for (const [user, setup] of setups) {
    it(`archives an exercise used by ${user} instead of deleting it, and queues the archive for push`, async () => {
      const { db, apply } = device();
      await createExerciseRepo(db).put(exercise(U1, 'Cable fly'));
      await setup(db);
      await db.outbox.clear();
      const result = await apply([del('exercises', U1, T0 + 100)]);
      expect(result.applied).toBe(0);
      expect(await db.exercises.get(U1)).toEqual(exercise(U1, 'Cable fly', { archived: true }));
      const meta = await metaOf(db, 'exercises', U1);
      expect(meta).toMatchObject({ deviceId: OWN, deleted: false });
      expect(meta?.updatedAt).toBeGreaterThan(T0 + 100);
      expect(await outboxOf(db, 'exercises', U1)).toEqual({
        table: 'exercises',
        key: U1,
        updatedAt: meta?.updatedAt,
        base: { updatedAt: T0 + 100, deviceId: HIGH },
      });
      expect(result.conflicts).toMatchObject([
        { key: U1, local: exercise(U1, 'Cable fly'), remote: null, reason: 'referencedDelete' },
      ]);
    });
  }

  it('deletes in reverse table order: a workout deleted with its exercise goes first', async () => {
    const { db, apply } = device();
    await createExerciseRepo(db).put(exercise(U1, 'Cable fly'));
    await createWorkoutRepo(db).put(workout('w1', U1));
    await db.outbox.clear();
    const result = await apply([del('exercises', U1, T0 + 100), del('workouts', 'w1', T0 + 99)]);
    expect(result).toEqual({ applied: 2, conflicts: [], skipped: [] });
    expect(await db.exercises.count()).toBe(0);
    expect(await db.workouts.count()).toBe(0);
  });

  it('puts before deletes: a workout arriving with the exercise’s delete keeps the exercise', async () => {
    const { db, apply } = device();
    await createExerciseRepo(db).put(exercise(U1, 'Cable fly'));
    await db.outbox.clear();
    const result = await apply([del('exercises', U1, T0 + 100), put('workouts', 'w2', workout('w2', U1), T0 + 101, LOW)]);
    expect((await db.exercises.get(U1))?.archived).toBe(true);
    expect(await db.workouts.get('w2')).toEqual(workout('w2', U1));
    expect(result.conflicts.map((c) => c.reason)).toEqual(['referencedDelete']);
  });
});

describe('apply: exercise name clash', () => {
  it('renames an incoming exercise written later and queues the rename for push', async () => {
    const { db, apply } = device();
    await createExerciseRepo(db).put(exercise(U1, 'Cable fly'));
    await pushed(db, 'exercises', U1);
    const incoming = exercise(U2, 'cable fly ');
    const result = await apply([put('exercises', U2, incoming, T0 + 100)]);
    expect(await db.exercises.get(U1)).toEqual(exercise(U1, 'Cable fly'));
    expect((await db.exercises.get(U2))?.name).toBe('cable fly (2)');
    const meta = await metaOf(db, 'exercises', U2);
    expect(meta).toMatchObject({ deviceId: OWN });
    expect(await outboxOf(db, 'exercises', U2)).toEqual({
      table: 'exercises',
      key: U2,
      updatedAt: meta?.updatedAt,
      base: { updatedAt: T0 + 100, deviceId: HIGH },
    });
    expect(await outboxOf(db, 'exercises', U1)).toBeUndefined();
    expect(result.conflicts).toMatchObject([
      { key: U2, local: exercise(U1, 'Cable fly'), remote: { name: 'cable fly' }, reason: 'nameClash' },
    ]);
  });

  it('renames the local exercise when it is the later write', async () => {
    const { db, wall, apply } = device();
    wall.at = T0 + 200;
    await createExerciseRepo(db).put(exercise(U1, 'Cable fly'));
    await pushed(db, 'exercises', U1);
    const result = await apply([put('exercises', U2, exercise(U2, 'Cable fly'), T0 + 100)]);
    expect((await db.exercises.get(U1))?.name).toBe('Cable fly (2)');
    expect(await db.exercises.get(U2)).toEqual(exercise(U2, 'Cable fly'));
    expect(await metaOf(db, 'exercises', U2)).toMatchObject({ updatedAt: T0 + 100, deviceId: HIGH });
    expect(await outboxOf(db, 'exercises', U1)).toMatchObject({ base: { updatedAt: T0 + 200, deviceId: OWN } });
    expect(await outboxOf(db, 'exercises', U2)).toBeUndefined();
    expect(result.conflicts.map((c) => c.reason)).toEqual(['nameClash']);
  });

  it('takes the next free number and keeps the name within 80 characters', async () => {
    const { db, apply } = device();
    const long = 'L'.repeat(80);
    const repo = createExerciseRepo(db);
    await repo.put(exercise(U1, 'Cable fly'));
    await repo.put(exercise('e3', 'Cable fly (2)'));
    await repo.put(exercise('e4', long));
    await apply([
      put('exercises', U2, exercise(U2, 'Cable fly'), T0 + 100),
      put('exercises', 'e5', exercise('e5', long), T0 + 101),
    ]);
    expect((await db.exercises.get(U2))?.name).toBe('Cable fly (3)');
    expect((await db.exercises.get('e5'))?.name).toBe(`${'L'.repeat(76)} (2)`);
  });

  it('both devices rename the same exercise, so their names converge', async () => {
    const A = OWN;
    const B = HIGH;
    const a = device(A);
    const b = device(B);
    a.wall.at = T0;
    b.wall.at = T0 + 50;
    await createExerciseRepo(a.db).put(exercise(U1, 'Cable fly'));
    await createExerciseRepo(b.db).put(exercise(U2, 'Cable fly'));
    /** The pending version of a record, as the server would hand it to the other device. */
    const sent = async (db: PoeDb, key: string): Promise<RemoteRecord> => {
      const meta = await metaOf(db, 'exercises', key);
      if (meta === undefined) throw new Error(`no meta for ${key}`);
      return put('exercises', key, await db.exercises.get(key), meta.updatedAt, meta.deviceId);
    };
    // Each device sees the other's exercise before seeing its rename.
    const toA = await sent(b.db, U2);
    const toB = await sent(a.db, U1);
    await a.apply([toA]);
    await b.apply([toB]);
    // Then each sees the other's rename.
    const renameFromA = await sent(a.db, U2);
    const renameFromB = await sent(b.db, U2);
    await a.apply([renameFromB]);
    await b.apply([renameFromA]);
    const names = async (db: PoeDb) => (await db.exercises.toArray()).map((e) => [e.id, e.name]);
    expect(await names(a.db)).toEqual([
      [U1, 'Cable fly'],
      [U2, 'Cable fly (2)'],
    ]);
    expect(await names(b.db)).toEqual(await names(a.db));
    expect(await a.db.syncConflicts.count()).toBe(1);
    expect(await b.db.syncConflicts.count()).toBe(1);
  });
});

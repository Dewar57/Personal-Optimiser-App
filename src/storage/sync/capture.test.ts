import { Dexie, liveQuery } from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { exportBackup, parseBackup, restoreBackup } from '../backup.ts';
import { PoeDb } from '../db.ts';
import { applyHevyImport } from '../hevyImport.ts';
import { applyImport, planImport } from '../importPlan.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { createDayLogRepo } from '../repos/dayLogRepo.ts';
import { createDraftRepo } from '../repos/draftRepo.ts';
import { createExerciseRepo } from '../repos/exerciseRepo.ts';
import { createRoutineRepo } from '../repos/routineRepo.ts';
import { createSettingsRepo } from '../repos/settingsRepo.ts';
import { createWorkoutRepo } from '../repos/workoutRepo.ts';
import type { DayLog } from '../schema/dayLog.ts';
import { DEFAULT_ENERGY_SETTINGS, DEFAULT_STRENGTH_SETTINGS } from '../schema/settings.ts';
import type { Exercise, Routine, Workout, WorkoutDraft } from '../schema/strength.ts';
import { SEED_EXERCISES, seedExercisesIfEmpty } from '../seed/exercises.ts';
import { markSyncEngineTransaction } from './capture.ts';

const DEVICE = '0b9c3f6e-5a1d-4c2b-9e8f-7a6b5c4d3e2f';
const T0 = 1_766_000_000_000;

const opened: PoeDb[] = [];
afterEach(async () => {
  for (const db of opened.splice(0)) {
    db.close();
    await Dexie.delete(db.name);
  }
});

let n = 0;
/**
 * A fresh database whose wall clock reads T0, T0 + 1, … (or `wall.at`, once
 * set) and whose device ids are counted.
 */
function captureDb(steps = SCHEMA_STEPS) {
  let clock = T0;
  const made = { deviceIds: 0 };
  const wall: { at: number | null } = { at: null };
  const db = new PoeDb(`poe-capture-${++n}`, steps, {
    now: () => wall.at ?? clock++,
    newDeviceId: () => {
      made.deviceIds += 1;
      return DEVICE;
    },
  });
  opened.push(db);
  return { db, made, wall };
}

const day = (date: string, weightKg = 80): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: weightKg, quality: 'measured', source: 'manual' },
  intakeKcal: { value: 2100, quality: 'estimated', source: 'manual' },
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

const draft: WorkoutDraft = {
  id: 'active',
  date: '2026-12-18',
  timeZone: 'Europe/Prague',
  startTime: '17:00',
  source: 'manual',
  routineId: null,
  entries: [{ exerciseId: 'a', sets: [{ type: 'working', loadKg: 40, reps: 10, effort: null, done: true }] }],
  rest: null,
  schemaVersion: 1,
};

/** Captured state as `table/key` → deleted, for compact assertions. */
async function captured(db: PoeDb): Promise<Record<string, boolean>> {
  const metas = await db.syncMeta.toArray();
  return Object.fromEntries(metas.map((m) => [`${m.table}/${m.key}`, m.deleted]));
}

async function outboxKeys(db: PoeDb): Promise<string[]> {
  return (await db.outbox.toArray()).map((o) => `${o.table}/${o.key}`).sort();
}

async function expectNothingCaptured(db: PoeDb): Promise<void> {
  expect(await db.syncMeta.count()).toBe(0);
  expect(await db.outbox.count()).toBe(0);
}

describe('change capture: meta, outbox and device id', () => {
  it('writes meta and an outbox row with the clock and device id, in the same transaction', async () => {
    const { db, made } = captureDb();
    await createDayLogRepo(db).put(day('2026-12-18'));
    expect(await db.syncMeta.toArray()).toEqual([
      { table: 'dayLogs', key: '2026-12-18', updatedAt: T0, deviceId: DEVICE, deleted: false },
    ]);
    expect(await db.outbox.toArray()).toEqual([{ table: 'dayLogs', key: '2026-12-18', updatedAt: T0, base: null }]);
    expect(made.deviceIds).toBe(1);
  });

  it('creates the sync state lazily, once, with everything but the device id and clock empty', async () => {
    const { db, made } = captureDb();
    expect(await db.syncState.count()).toBe(0);
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-18'));
    await repo.put(day('2026-12-19'));
    await repo.put(day('2026-12-18', 79));
    expect(made.deviceIds).toBe(1);
    expect(await db.syncState.toArray()).toEqual([
      {
        id: 'sync',
        serverUrl: null,
        deviceId: DEVICE,
        token: null,
        pullCursor: null,
        lastSyncAt: null,
        lastError: null,
        clock: T0 + 2,
      },
    ]);
  });

  it('keeps one outbox row per record, with the newest clock', async () => {
    const { db } = captureDb();
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-18'));
    await repo.put(day('2026-12-18', 79));
    expect(await db.outbox.toArray()).toEqual([{ table: 'dayLogs', key: '2026-12-18', updatedAt: T0 + 1, base: null }]);
    expect((await db.syncMeta.get(['dayLogs', '2026-12-18']))?.updatedAt).toBe(T0 + 1);
  });

  it('tombstones a delete and leaves nothing for a delete of a missing record', async () => {
    const { db } = captureDb();
    const repo = createDayLogRepo(db);
    await repo.delete('2026-12-17');
    await expectNothingCaptured(db);
    await repo.put(day('2026-12-18'));
    await repo.delete('2026-12-18');
    expect(await db.syncMeta.toArray()).toEqual([
      { table: 'dayLogs', key: '2026-12-18', updatedAt: T0 + 1, deviceId: DEVICE, deleted: true },
    ]);
    expect(await db.outbox.toArray()).toEqual([{ table: 'dayLogs', key: '2026-12-18', updatedAt: T0 + 1, base: null }]);
  });

  it('captures nothing when the transaction aborts', async () => {
    const { db } = captureDb();
    await expect(
      db.transaction('rw', db.dayLogs, async () => {
        await db.dayLogs.put(day('2026-12-18'));
        throw new Error('abort');
      }),
    ).rejects.toThrow('abort');
    await expectNothingCaptured(db);
    expect(await db.syncState.count()).toBe(0);
  });

  it('captures only the operations of a bulk write that succeed', async () => {
    const { db } = captureDb();
    await db.exercises.add(exercise('a', 'A'));
    await db.transaction('rw', db.exercises, async () => {
      // Without a transaction-wide catch, Dexie lets the successful ops of a bulk write stand.
      await db.exercises.bulkAdd([exercise('a', 'A again'), exercise('b', 'B')]).catch(() => undefined);
    });
    expect(await outboxKeys(db)).toEqual(['exercises/a', 'exercises/b']);
    expect((await db.outbox.get(['exercises', 'b']))?.updatedAt).toBe(T0 + 1);
    expect((await db.outbox.get(['exercises', 'a']))?.updatedAt).toBe(T0);
  });

  it('lets live queries see the side tables change', async () => {
    const { db } = captureDb();
    const counts: number[] = [];
    const subscription = liveQuery(() => db.outbox.count()).subscribe((c) => counts.push(c));
    await expect.poll(() => counts).toEqual([0]);
    await createDayLogRepo(db).put(day('2026-12-18'));
    await expect.poll(() => counts).toEqual([0, 1]);
    subscription.unsubscribe();
  });
});

describe('change capture: hybrid clock and outbox base (commit 5)', () => {
  it('stores the clock in the sync state and stays monotonic when the wall clock steps back', async () => {
    const { db, wall } = captureDb();
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-18'));
    wall.at = T0 - 3_600_000; // the device clock is set back an hour
    await repo.put(day('2026-12-19'));
    await repo.put(day('2026-12-20'));
    expect((await db.syncMeta.toArray()).map((m) => [m.key, m.updatedAt])).toEqual([
      ['2026-12-18', T0],
      ['2026-12-19', T0 + 1],
      ['2026-12-20', T0 + 2],
    ]);
    expect((await db.syncState.get('sync'))?.clock).toBe(T0 + 2);
  });

  it('stamps above a remote clock already seen, so a device that runs behind wins over it', async () => {
    const { db, wall } = captureDb();
    const remote = T0 + 10 * 60_000;
    await createDayLogRepo(db).put(day('2026-12-17'));
    await db.syncState.update('sync', { clock: remote }); // as apply leaves it after a pull
    wall.at = T0 + 5;
    await createDayLogRepo(db).put(day('2026-12-18'));
    expect((await db.syncMeta.get(['dayLogs', '2026-12-18']))?.updatedAt).toBe(remote + 1);
  });

  it('gives parallel writes of one transaction rising clocks and one device id', async () => {
    const { db, made, wall } = captureDb();
    wall.at = T0; // a frozen wall clock: only the hybrid clock separates the writes
    await db.transaction('rw', [db.dayLogs, db.exercises], async () => {
      await Promise.all([db.dayLogs.put(day('2026-12-18')), db.exercises.put(exercise('a', 'A')), db.dayLogs.put(day('2026-12-19'))]);
    });
    const stamps = (await db.syncMeta.toArray()).map((m) => m.updatedAt).sort((x, y) => x - y);
    expect(new Set(stamps).size).toBe(3);
    expect(stamps[0]).toBe(T0);
    expect((await db.syncState.get('sync'))?.clock).toBe(stamps[2]);
    expect(made.deviceIds).toBe(1);
  });

  it('records the server version a change replaced, and keeps it through later edits', async () => {
    const { db } = captureDb();
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-18'));
    expect((await db.outbox.get(['dayLogs', '2026-12-18']))?.base).toBeNull();
    // As if pushed: the row leaves the outbox, the meta stays (the server's version).
    await db.outbox.clear();
    await repo.put(day('2026-12-18', 79));
    await repo.put(day('2026-12-18', 78));
    await repo.delete('2026-12-18');
    expect(await db.outbox.toArray()).toEqual([
      { table: 'dayLogs', key: '2026-12-18', updatedAt: T0 + 3, base: { updatedAt: T0, deviceId: DEVICE } },
    ]);
  });

  it('reads an outbox row captured before commit 5, without a base, as base null', async () => {
    const { db } = captureDb();
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-18'));
    await db.outbox.put({ table: 'dayLogs', key: '2026-12-18', updatedAt: T0 });
    await repo.put(day('2026-12-18', 79));
    expect(await db.outbox.get(['dayLogs', '2026-12-18'])).toEqual({
      table: 'dayLogs',
      key: '2026-12-18',
      updatedAt: T0 + 1,
      base: null,
    });
  });
});

describe('change capture: every write path (plan §8)', () => {
  it('day log repo: put, putMany and delete', async () => {
    const { db } = captureDb();
    const repo = createDayLogRepo(db);
    await repo.putMany([day('2026-12-16'), day('2026-12-17')]);
    await repo.put(day('2026-12-18'));
    await repo.delete('2026-12-16');
    expect(await captured(db)).toEqual({
      'dayLogs/2026-12-16': true,
      'dayLogs/2026-12-17': false,
      'dayLogs/2026-12-18': false,
    });
  });

  it('settings repo: energy and strength', async () => {
    const { db } = captureDb();
    const repo = createSettingsRepo(db);
    await repo.saveEnergy(DEFAULT_ENERGY_SETTINGS);
    await repo.saveStrength(DEFAULT_STRENGTH_SETTINGS);
    expect(await captured(db)).toEqual({ 'settings/energy': false, 'settings/strength': false });
  });

  it('exercise repo: put, setArchived (update()) and delete', async () => {
    const { db } = captureDb();
    const repo = createExerciseRepo(db);
    await repo.put(exercise('a', 'A'));
    await repo.put(exercise('b', 'B'));
    await db.outbox.clear();
    await repo.setArchived('a', true);
    expect(await outboxKeys(db)).toEqual(['exercises/a']);
    await repo.delete('b');
    expect(await captured(db)).toEqual({ 'exercises/a': false, 'exercises/b': true });
  });

  it('workout and routine repos: put and delete', async () => {
    const { db } = captureDb();
    await createExerciseRepo(db).put(exercise('a', 'A'));
    const workouts = createWorkoutRepo(db);
    const routines = createRoutineRepo(db);
    await workouts.put(workout('w1', 'a'));
    await workouts.put(workout('w2', 'a'));
    await routines.put(routine('r1', 'a'));
    await routines.put(routine('r2', 'a'));
    await workouts.delete('w2');
    await routines.delete('r2');
    expect(await captured(db)).toEqual({
      'exercises/a': false,
      'workouts/w1': false,
      'workouts/w2': true,
      'routines/r1': false,
      'routines/r2': true,
    });
  });

  it('modify() on a collection and upsert()', async () => {
    const { db } = captureDb();
    await createExerciseRepo(db).put(exercise('a', 'A'));
    await db.outbox.clear();
    await db.exercises.where('name').equals('A').modify({ archived: true });
    await db.settings.upsert('energy', { ...DEFAULT_ENERGY_SETTINGS });
    expect(await outboxKeys(db)).toEqual(['exercises/a', 'settings/energy']);
  });

  it('Hevy import: exercises, workouts and the hevyNames settings record', async () => {
    const { db } = captureDb();
    await applyHevyImport(db, {
      workouts: [workout('w1', 'h1')],
      newExercises: [exercise('h1', 'Hevy press')],
      alreadyImported: 0,
      mapping: { 'Hevy press': 'h1' },
      issues: [],
      importedSets: 1,
    });
    expect(await captured(db)).toEqual({
      'exercises/h1': false,
      'workouts/w1': false,
      'settings/hevyNames': false,
    });
  });

  it('Trenda import in replace mode: clear() tombstones the days that go', async () => {
    const { db } = captureDb();
    const repo = createDayLogRepo(db);
    await repo.putMany([day('2026-12-16'), day('2026-12-17')]);
    const plan = planImport(await repo.all(), [day('2026-12-17', 79), day('2026-12-18')]);
    await applyImport(db, plan, 'replace-all');
    expect(await captured(db)).toEqual({
      'dayLogs/2026-12-16': true,
      'dayLogs/2026-12-17': false,
      'dayLogs/2026-12-18': false,
    });
  });

  it('Trenda import that keeps existing days', async () => {
    const { db } = captureDb();
    await applyImport(db, planImport([], [day('2026-12-18')]), 'keep-existing');
    expect(await captured(db)).toEqual({ 'dayLogs/2026-12-18': false });
  });

  it('backup restore: replaced records stay, others are tombstoned, drafts are not captured', async () => {
    const source = captureDb().db;
    await createDayLogRepo(source).put(day('2026-12-18'));
    await createExerciseRepo(source).put(exercise('a', 'A'));
    const backup = parseBackup(await exportBackup(source, new Date('2026-12-20T08:00:00Z')));

    const { db, made } = captureDb();
    await createDayLogRepo(db).put(day('2026-12-17'));
    await createExerciseRepo(db).put(exercise('a', 'A'));
    await createExerciseRepo(db).put(exercise('b', 'B'));
    await createDraftRepo(db).save(draft);
    await restoreBackup(db, backup);
    expect(await captured(db)).toEqual({
      'dayLogs/2026-12-17': true,
      'dayLogs/2026-12-18': false,
      'exercises/a': false,
      'exercises/b': true,
    });
    expect(made.deviceIds).toBe(1);
    expect(new Set((await db.syncMeta.toArray()).map((m) => m.deviceId))).toEqual(new Set([DEVICE]));
  });

  it('backup restore on a new device makes one device id for its parallel writes', async () => {
    const source = captureDb().db;
    await createDayLogRepo(source).put(day('2026-12-18'));
    const backup = parseBackup(await exportBackup(source, new Date('2026-12-20T08:00:00Z')));
    const { db, made } = captureDb();
    await restoreBackup(db, backup);
    expect(made.deviceIds).toBe(1);
    expect(await captured(db)).toEqual({ 'dayLogs/2026-12-18': false });
  });

  it('seeding the exercise library, at clock 0 (baseline data)', async () => {
    const { db } = captureDb();
    await createDayLogRepo(db).put(day('2026-12-18'));
    await seedExercisesIfEmpty(db);
    expect(await outboxKeys(db)).toEqual(
      ['dayLogs/2026-12-18', ...SEED_EXERCISES.map((e) => `exercises/${e.id}`)].sort(),
    );
    const seedMetas = (await db.syncMeta.toArray()).filter((m) => m.table === 'exercises');
    expect(new Set(seedMetas.map((m) => m.updatedAt))).toEqual(new Set([0]));
    expect(new Set(seedMetas.map((m) => m.deviceId))).toEqual(new Set([DEVICE]));
    // The clock is not moved by baseline writes; the next real write is stamped as before.
    expect((await db.syncState.get('sync'))?.clock).toBe(T0);
    await createExerciseRepo(db).setArchived(SEED_EXERCISES[0]?.id ?? '', true);
    expect((await db.outbox.get(['exercises', SEED_EXERCISES[0]?.id ?? '']))?.updatedAt).toBe(T0 + 1);
  });

  it('draft save and discard are not captured; draft finish captures the workout only', async () => {
    const { db } = captureDb();
    await db.exercises.add(exercise('a', 'A'));
    await db.outbox.clear();
    await db.syncMeta.clear();
    const repo = createDraftRepo(db);
    await repo.save(draft);
    await repo.discard();
    await expectNothingCaptured(db);
    await repo.save(draft);
    await repo.finish('w1', '18:00');
    expect(await captured(db)).toEqual({ 'workouts/w1': false });
  });
});

describe('change capture: writes that are not captured', () => {
  it('writes in a transaction marked as the sync engine’s', async () => {
    const { db } = captureDb();
    await db.transaction('rw', [db.dayLogs, db.exercises], async (tx) => {
      markSyncEngineTransaction(tx);
      await db.dayLogs.put(day('2026-12-18'));
      await db.exercises.put(exercise('a', 'A'));
      await db.dayLogs.delete('2026-12-18');
    });
    await expectNothingCaptured(db);
    expect(await db.syncState.count()).toBe(0);
    // The mark belongs to that transaction only.
    await db.dayLogs.put(day('2026-12-19'));
    expect(await outboxKeys(db)).toEqual(['dayLogs/2026-12-19']);
  });

  it('writes made by a schema upgrade (v1 → current, legacy strength split)', async () => {
    const name = `poe-capture-${++n}`;
    const old = new PoeDb(name, SCHEMA_STEPS.filter((s) => s.version === 1));
    await old.open();
    await old.table('dayLogs').add({
      ...day('2026-01-05'),
      strength: [{ exercise: 'Squat', sets: [{ loadKg: 100, reps: 5, rir: 2 }] }],
    });
    old.close();
    const db = new PoeDb(name);
    opened.push(db);
    await db.open();
    expect(await db.workouts.count()).toBe(1);
    expect(await db.exercises.count()).toBe(1);
    await expectNothingCaptured(db);
    expect(await db.syncState.count()).toBe(0);
  });

  it('a database at an older schema without sync tables writes as before', async () => {
    const { db } = captureDb(SCHEMA_STEPS.filter((s) => s.version < 4));
    await db.table('dayLogs').put(day('2026-12-18'));
    expect(await db.table('dayLogs').count()).toBe(1);
  });

  it('writes to drafts, the one unsynced domain table', async () => {
    const { db } = captureDb();
    await db.drafts.put(draft);
    await db.drafts.clear();
    await expectNothingCaptured(db);
  });
});

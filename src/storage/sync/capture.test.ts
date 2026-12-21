import { describe, expect, it } from 'vitest';
import { SAMPLE } from '../../adapters/hevy-csv/fixture.test-data.ts';
import { planHevyImport, suggestChoices } from '../../adapters/hevy-csv/map.ts';
import { parseHevyCsv } from '../../adapters/hevy-csv/parse.ts';
import { createBackup, restoreBackup } from '../backup.ts';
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
import { DEFAULT_ENERGY_SETTINGS } from '../schema/settings.ts';
import type { Exercise, Workout, WorkoutDraft } from '../schema/strength.ts';
import { SEED_EXERCISES, seedExercisesIfEmpty } from '../seed/exercises.ts';
import { fdcOats, incompleteDay, labelMilk, milkEntry, quickAdd } from '../../test/foodFixtures.ts';
import { markTransaction, writeAs } from './capture.ts';
import { nextStamp } from './clock.ts';

let n = 0;
/** A database with a controllable wall clock and a fixed device id. */
function testDb(start = 1_000) {
  const clock = { now: start };
  const db = new PoeDb(`poe-capture-${++n}`, SCHEMA_STEPS, { nowMs: () => clock.now, newDeviceId: () => 'device-a' });
  return { db, clock };
}

const day = (date: string, weightKg = 80): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: weightKg, quality: 'measured', source: 'manual' },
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

async function metaOf(db: PoeDb) {
  return (await db.syncMeta.toArray()).map((m) => `${m.table}/${m.key}@${String(m.updatedAt)}${m.deleted ? ' deleted' : ''}`);
}
async function outboxOf(db: PoeDb) {
  return (await db.outbox.toArray()).map((o) => `${o.table}/${o.key}@${String(o.updatedAt)}`);
}

describe('hybrid clock: nextStamp', () => {
  it('uses wall time when it is ahead of the clock', () => {
    expect(nextStamp(100, 5_000)).toBe(5_000);
  });
  it('stays past the clock when wall time is behind (monotonic)', () => {
    expect(nextStamp(5_000, 4_000)).toBe(5_001);
    expect(nextStamp(5_000, 5_000)).toBe(5_001);
  });
  it('drops fractions of a millisecond', () => {
    expect(nextStamp(0, 1234.9)).toBe(1234);
  });
});

describe('change capture', () => {
  it('a repo put writes meta, an outbox row and the device state', async () => {
    const { db } = testDb(2_000);
    await createDayLogRepo(db).put(day('2026-12-19'));
    expect(await db.syncMeta.toArray()).toEqual([
      { table: 'dayLogs', key: '2026-12-19', updatedAt: 2_000, deviceId: 'device-a', deleted: false },
    ]);
    expect(await outboxOf(db)).toEqual(['dayLogs/2026-12-19@2000']);
    const state = await db.syncState.get('sync');
    expect([state?.deviceId, state?.clock, state?.token]).toEqual(['device-a', 2_000, null]);
  });

  it('keeps one outbox row per record, with the newest stamp', async () => {
    const { db, clock } = testDb(2_000);
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-19'));
    clock.now = 3_000;
    await repo.put(day('2026-12-19', 79.8));
    expect(await outboxOf(db)).toEqual(['dayLogs/2026-12-19@3000']);
    expect(await metaOf(db)).toEqual(['dayLogs/2026-12-19@3000']);
  });

  it('stamps stay monotonic when the wall clock goes back', async () => {
    const { db, clock } = testDb(5_000);
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-18'));
    clock.now = 1_000;
    await repo.put(day('2026-12-19'));
    expect(await metaOf(db)).toEqual(['dayLogs/2026-12-18@5000', 'dayLogs/2026-12-19@5001']);
    expect((await db.syncState.get('sync'))?.clock).toBe(5_001);
  });

  it('a delete writes a tombstone; deleting a missing record writes nothing', async () => {
    const { db, clock } = testDb();
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-19'));
    clock.now = 2_000;
    await repo.delete('2026-12-19');
    await repo.delete('2026-01-01');
    expect(await metaOf(db)).toEqual(['dayLogs/2026-12-19@2000 deleted']);
    expect(await outboxOf(db)).toEqual(['dayLogs/2026-12-19@2000']);
  });

  it('captures update() and modify()', async () => {
    const { db, clock } = testDb();
    const exercises = createExerciseRepo(db);
    await exercises.put(exercise('e1', 'Fly'));
    clock.now = 2_000;
    await exercises.setArchived('e1', true);
    await createDayLogRepo(db).putMany([day('2026-12-18'), day('2026-12-19')]);
    clock.now = 3_000;
    await db.dayLogs.toCollection().modify((log) => {
      log.isTrainingDay = true;
    });
    expect(await metaOf(db)).toEqual(['dayLogs/2026-12-18@3000', 'dayLogs/2026-12-19@3000', 'exercises/e1@2000']);
  });

  it('captures a collection delete by index', async () => {
    const { db, clock } = testDb();
    await createExerciseRepo(db).put(exercise('e1', 'Fly'));
    const workouts = createWorkoutRepo(db);
    await workouts.put(workout('w1', 'e1'));
    await workouts.put({ ...workout('w2', 'e1'), date: '2026-12-20' });
    clock.now = 2_000;
    await db.workouts.where('date').equals('2026-12-19').delete();
    expect(await metaOf(db)).toContain('workouts/w1@2000 deleted');
    expect(await metaOf(db)).toContain('workouts/w2@1002');
  });

  it('captures settings and routines', async () => {
    const { db } = testDb();
    await createSettingsRepo(db).saveEnergy({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -300 });
    await createExerciseRepo(db).put(exercise('e1', 'Fly'));
    await createRoutineRepo(db).put({
      id: 'r1',
      name: 'Push',
      archived: false,
      items: [{ exerciseId: 'e1', sets: 3, repsMin: 8, repsMax: 12, targetRir: 2, restSec: null }],
      schemaVersion: 1,
    });
    expect((await db.syncMeta.toArray()).map((m) => `${m.table}/${m.key}`)).toEqual(['exercises/e1', 'routines/r1', 'settings/energy']);
  });

  it('captures foods, food entries and food days, food days by their date', async () => {
    const { db, clock } = testDb();
    await db.foods.add(labelMilk);
    await db.foodEntries.bulkAdd([milkEntry, quickAdd]);
    await db.foodDays.put(incompleteDay);
    clock.now = 2_000;
    await db.foods.update(labelMilk.id, { favourite: false });
    await db.foodEntries.where('date').equals(milkEntry.date).delete();
    await db.foodDays.delete(incompleteDay.date);
    expect(await metaOf(db)).toEqual([
      'foodDays/2026-12-19@2002 deleted',
      'foodEntries/entry-milk@2001 deleted',
      'foodEntries/entry-quick@2001 deleted',
      'foods/milk-1@2000',
    ]);
    expect(await db.outbox.count()).toBe(4);
  });

  it('foods written as seeds are stamped 0', async () => {
    const { db } = testDb();
    await db.transaction('rw', db.foods, async (tx) => {
      markTransaction(tx, 'seed');
      await db.foods.add(fdcOats);
    });
    expect(await metaOf(db)).toEqual(['foods/fdc-173904@0']);
  });

  it('drafts are device-local: saving one writes no meta; finishing captures the workout only', async () => {
    const { db } = testDb();
    await createExerciseRepo(db).put(exercise('e1', 'Fly'));
    await db.syncMeta.clear();
    await db.outbox.clear();
    const draft: WorkoutDraft = {
      id: 'active',
      date: '2026-12-19',
      timeZone: 'Europe/Prague',
      startTime: '17:00',
      source: 'manual',
      routineId: null,
      entries: [{ exerciseId: 'e1', sets: [{ type: 'working', loadKg: 40, reps: 10, effort: null, done: true }] }],
      rest: null,
      schemaVersion: 1,
    };
    const drafts = createDraftRepo(db);
    await drafts.save(draft);
    expect(await db.syncMeta.count()).toBe(0);
    await drafts.finish('w1', '18:00');
    // The clock kept its value from the exercise write.
    expect(await outboxOf(db)).toEqual(['workouts/w1@1001']);
  });

  it('seeding stamps 0; a later real edit gets a real stamp', async () => {
    const { db, clock } = testDb(4_000);
    await seedExercisesIfEmpty(db);
    const metas = await db.syncMeta.toArray();
    expect(metas).toHaveLength(SEED_EXERCISES.length);
    expect(new Set(metas.map((m) => m.updatedAt))).toEqual(new Set([0]));
    expect(await db.outbox.count()).toBe(SEED_EXERCISES.length);
    clock.now = 5_000;
    await createExerciseRepo(db).setArchived('seed-cable-fly', true);
    expect((await db.syncMeta.get(['exercises', 'seed-cable-fly']))?.updatedAt).toBe(5_000);
  });

  it('a seed written again after a delete is a real change, not 0', async () => {
    const { db, clock } = testDb(4_000);
    await seedExercisesIfEmpty(db);
    clock.now = 5_000;
    await db.exercises.clear();
    clock.now = 6_000;
    await seedExercisesIfEmpty(db);
    expect((await db.syncMeta.get(['exercises', 'seed-cable-fly']))?.updatedAt).toBe(6_000);
  });

  it('sync-engine writes are not captured (no echo)', async () => {
    const { db } = testDb();
    await db.transaction('rw', db.dayLogs, async (tx) => {
      markTransaction(tx, 'sync');
      await db.dayLogs.put(day('2026-12-19'));
      await db.dayLogs.delete('2026-12-19');
    });
    expect(await db.syncMeta.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });

  it('writes marked as recomputed are stamped just after the version they correct, the others as usual (M3d Q62)', async () => {
    const { db, clock } = testDb();
    await db.foods.bulkAdd([fdcOats, labelMilk]);
    await db.outbox.clear();
    clock.now = 9_000;
    await db.transaction('rw', db.foods, async (tx) => {
      await writeAs(tx, 'recompute', () => db.foods.put({ ...fdcOats, revision: 2 }));
      await db.foods.put({ ...labelMilk, revision: 3 });
    });
    expect(await outboxOf(db)).toEqual([`foods/${fdcOats.id}@1001`, `foods/${labelMilk.id}@9000`]);
    expect((await db.outbox.get(['foods', fdcOats.id]))?.base).toEqual({ updatedAt: 1_000, deviceId: 'device-a' });
    // The clock does not go back.
    expect((await db.syncState.toArray()).map((s) => s.clock)).toEqual([9_000]);
  });

  it('the mark ends with the write, also when it fails', async () => {
    const { db, clock } = testDb();
    await db.foods.add(fdcOats);
    clock.now = 9_000;
    await db.transaction('rw', db.foods, async (tx) => {
      await expect(writeAs(tx, 'recompute', () => Promise.reject(new Error('no')))).rejects.toThrow('no');
      await db.foods.put({ ...fdcOats, revision: 2 });
    });
    expect(await outboxOf(db)).toEqual([`foods/${fdcOats.id}@9000`]);
  });

  it('a write that rolls back leaves no meta', async () => {
    const { db } = testDb();
    await expect(
      db.transaction('rw', db.dayLogs, async () => {
        await db.dayLogs.put(day('2026-12-19'));
        throw new Error('abort');
      }),
    ).rejects.toThrow('abort');
    expect(await db.syncMeta.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });

  it('only the records a partly failed bulkAdd stored are captured', async () => {
    const { db } = testDb();
    await db.exercises.add(exercise('e1', 'Fly'));
    await db.syncMeta.clear();
    await db.transaction('rw', db.exercises, async () => {
      await db.exercises.bulkAdd([exercise('e1', 'Fly again'), exercise('e2', 'Press')]).catch(() => undefined);
    });
    expect(await metaOf(db)).toEqual(['exercises/e2@1001']);
  });
});

describe('change capture: imports and restore', () => {
  it('Trenda import, merge and replace-all', async () => {
    const { db, clock } = testDb();
    await createDayLogRepo(db).putMany([day('2026-12-17'), day('2026-12-18')]);
    clock.now = 2_000;
    const incoming = [day('2026-12-18', 79), day('2026-12-19')];
    await applyImport(db, planImport(await db.dayLogs.toArray(), incoming), 'overwrite-conflicts');
    expect(await metaOf(db)).toEqual(['dayLogs/2026-12-17@1000', 'dayLogs/2026-12-18@2000', 'dayLogs/2026-12-19@2000']);
    clock.now = 3_000;
    await applyImport(db, planImport(await db.dayLogs.toArray(), [day('2026-12-19')]), 'replace-all');
    expect(await metaOf(db)).toEqual([
      'dayLogs/2026-12-17@3000 deleted',
      'dayLogs/2026-12-18@3000 deleted',
      'dayLogs/2026-12-19@3001',
    ]);
  });

  it('Hevy import captures exercises, workouts and the name mapping', async () => {
    const { db } = testDb();
    const parsed = parseHevyCsv(SAMPLE);
    if (!parsed.ok) throw new Error(parsed.reason);
    let id = 0;
    const plan = planHevyImport({
      rows: parsed.rows,
      choices: suggestChoices(parsed.rows, [], {}),
      exercises: [],
      existingWorkoutIds: new Set(),
      timeZone: 'Europe/Prague',
      newId: () => `new-${String(++id)}`,
    });
    await applyHevyImport(db, plan);
    const tables = new Set((await db.syncMeta.toArray()).map((m) => m.table));
    expect([...tables].sort()).toEqual(['exercises', 'settings', 'workouts']);
    expect(await db.outbox.count()).toBe(await db.syncMeta.count());
  });

  it('restore is captured as deletes plus writes', async () => {
    const { db, clock } = testDb();
    await createExerciseRepo(db).put(exercise('e1', 'Fly'));
    await createWorkoutRepo(db).put(workout('w1', 'e1'));
    await db.foods.add(labelMilk);
    await db.foodEntries.add(milkEntry);
    const backup = await createBackup(db, new Date('2026-12-19T12:00:00Z'));
    clock.now = 2_000;
    await createWorkoutRepo(db).put(workout('w2', 'e1'));
    await db.foodEntries.add(quickAdd);
    clock.now = 3_000;
    await restoreBackup(db, backup);
    const metas = await db.syncMeta.toArray();
    expect(metas.map((m) => [m.table, m.key, m.deleted])).toEqual([
      ['exercises', 'e1', false],
      ['foodEntries', 'entry-milk', false],
      ['foodEntries', 'entry-quick', true],
      ['foods', 'milk-1', false],
      ['workouts', 'w1', false],
      ['workouts', 'w2', true],
    ]);
    expect(metas.every((m) => m.updatedAt >= 3_000)).toBe(true);
    expect(await db.outbox.count()).toBe(6);
  });
});

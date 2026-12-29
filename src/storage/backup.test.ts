import { describe, expect, it } from 'vitest';
import { freshDb } from '../test/db.ts';
import { energyDrink, energyDrinkEntry, fdcOats, incompleteDay, labelMilk, mateEntry, mateLeaf, milkEntry, porridge, quickAdd } from '../test/foodFixtures.ts';
import { focusPill, focusSkipped, focusTaken, maintain, tapeDay } from '../test/logRefitFixtures.ts';
import { starter326 } from '../test/starterV10.ts';
import starter from '../data/fdc-starter.json';
import { backupFileName, createBackup, exportBackup, parseBackup, restoreBackup, summarizeBackup } from './backup.ts';
import type { PoeDb } from './db.ts';
import { DB_SCHEMA_VERSION } from './migrations.ts';
import { createDayLogRepo } from './repos/dayLogRepo.ts';
import { createExerciseRepo } from './repos/exerciseRepo.ts';
import { createDraftRepo } from './repos/draftRepo.ts';
import { createFoodRepo } from './repos/foodRepo.ts';
import { createRoutineRepo } from './repos/routineRepo.ts';
import { createSettingsRepo } from './repos/settingsRepo.ts';
import { createWorkoutRepo } from './repos/workoutRepo.ts';
import type { Exercise, Routine, Workout } from './schema/strength.ts';
import type { DayLog } from './schema/dayLog.ts';
import { DEFAULT_FOOD_SETTINGS } from './schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS, DEFAULT_STRENGTH_SETTINGS } from './schema/settings.ts';
import type { SyncConflict } from './schema/sync.ts';
import { keepVersion } from './sync/resolve.ts';
import { seedDrinks } from './seed/drinks.ts';
import { seedStarterFoods, starterFoods, type FdcStarter } from './seed/foods.ts';
import { ValidationError } from './validation.ts';

const NOW = new Date('2026-12-09T08:30:00.000Z');

const days: DayLog[] = [
  {
    date: '2026-01-05',
    timeZone: 'Europe/Prague',
    weightKg: { value: 80.1, quality: 'measured', source: 'csv-import' },
    waistCm: { value: 85, quality: 'measured', source: 'csv-import' },
    intakeKcal: { value: 2500, quality: 'estimated', source: 'csv-import' },
    isTrainingDay: true,
    schemaVersion: 1,
  },
  {
    date: '2026-01-06',
    timeZone: 'Europe/Prague',
    sleep: { onset: '23:10', wake: '06:50', quality: 3 },
    weightKg: { value: 79.6, quality: 'measured', source: 'manual' },
    intakeKcal: { value: null, source: 'missing' },
    isTrainingDay: null,
    caffeine: [{ time: '07:30', mg: 95 }],
    light: { evening: 'filtered' },
    schemaVersion: 1,
  },
];

const bench: Exercise = {
  id: 'seed-barbell-bench-press',
  name: 'Barbell bench press',
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: ['triceps', 'frontDelts'] },
  archived: false,
  origin: 'seed',
  schemaVersion: 1,
};

const workout: Workout = {
  id: '6c1f5a2e-3b4d-4e5f-8a9b-0c1d2e3f4a5b',
  date: '2026-01-05',
  timeZone: 'Europe/Prague',
  source: 'manual',
  entries: [{ exerciseId: bench.id, sets: [{ type: 'working', loadKg: 80, reps: 8, effort: { kind: 'rir', value: 2 } }] }],
  schemaVersion: 1,
};

const routine: Routine = {
  id: 'routine-push',
  name: 'Push',
  archived: false,
  items: [{ exerciseId: bench.id, sets: 3, repsMin: 6, repsMax: 10, targetRir: 2, restSec: 180 }],
  schemaVersion: 1,
};

async function seeded() {
  const db = freshDb();
  await createDayLogRepo(db).putMany(days);
  await createExerciseRepo(db).put(bench);
  await createWorkoutRepo(db).put(workout);
  await createRoutineRepo(db).put(routine);
  await createSettingsRepo(db).saveEnergy({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -400, legacyConfig: { calFloor: 1600 } });
  await createSettingsRepo(db).saveStrength({ ...DEFAULT_STRENGTH_SETTINGS, loadStepKg: 1.25 });
  await createSettingsRepo(db).saveFood({ ...DEFAULT_FOOD_SETTINGS, defaultMealId: 'lunch' });
  // Food repos come in a later commit (plan §10); write the tables directly.
  await db.foods.bulkPut([fdcOats, labelMilk, porridge]);
  await db.foodEntries.bulkPut([milkEntry, quickAdd]);
  await db.foodDays.put(incompleteDay);
  await db.energyGoals.put(maintain);
  await db.bodyMeasurements.put(tapeDay);
  await db.supplements.put(focusPill);
  await db.supplementEntries.bulkPut([focusTaken, focusSkipped]);
  return db;
}

/** The database as version 4 of the backup held it. */
async function v4Text(db: PoeDb, dbSchemaVersion: number): Promise<string> {
  const { tables, openConflicts, ...rest } = await createBackup(db, NOW);
  const { energyGoals, bodyMeasurements, supplements, supplementEntries, ...v4Tables } = tables;
  expect([openConflicts, energyGoals, bodyMeasurements, supplements, supplementEntries]).not.toContain(undefined);
  return JSON.stringify({ ...rest, backupVersion: 4, dbSchemaVersion, tables: v4Tables });
}

const newTables = async (db: PoeDb) => [
  await db.energyGoals.toArray(),
  await db.bodyMeasurements.toArray(),
  await db.supplements.toArray(),
  await db.supplementEntries.orderBy('id').toArray(),
];

describe('JSON backup', () => {
  it('round-trips: export → restore into an empty DB → export is identical', async () => {
    const first = await exportBackup(await seeded(), NOW);
    const target = freshDb();
    await restoreBackup(target, parseBackup(first));
    expect(await exportBackup(target, NOW)).toBe(first);
    expect(await createDayLogRepo(target).all()).toEqual(days);
    expect(await createExerciseRepo(target).all()).toEqual([bench]);
    expect(await createWorkoutRepo(target).all()).toEqual([workout]);
    expect(await createRoutineRepo(target).all()).toEqual([routine]);
    expect((await createSettingsRepo(target).getStrength()).loadStepKg).toBe(1.25);
    expect((await createSettingsRepo(target).getFood()).defaultMealId).toBe('lunch');
    expect(await target.foods.orderBy('id').toArray()).toEqual([fdcOats, labelMilk, porridge]);
    expect(await target.foodEntries.orderBy('id').toArray()).toEqual([milkEntry, quickAdd]);
    expect(await target.foodDays.toArray()).toEqual([incompleteDay]);
    expect(await newTables(target)).toEqual([[maintain], [tapeDay], [focusPill], [focusTaken, focusSkipped]]);
  });

  it('writes backup version 5 with the current schema version', async () => {
    const backup = parseBackup(await exportBackup(await seeded(), NOW));
    expect([backup.backupVersion, backup.dbSchemaVersion]).toEqual([5, DB_SCHEMA_VERSION]);
  });

  it('keeps caffeine and alcohol of foods and entries (D33)', async () => {
    const db = await seeded();
    await db.foods.add(energyDrink);
    await db.foodEntries.add(energyDrinkEntry);
    const target = freshDb();
    await restoreBackup(target, parseBackup(await exportBackup(db, NOW)));
    expect(await target.foods.get(energyDrink.id)).toEqual(energyDrink);
    expect(await target.foodEntries.get(energyDrinkEntry.id)).toEqual(energyDrinkEntry);
    // Records without the fields stay without them.
    expect(await target.foods.get(labelMilk.id)).toEqual(labelMilk);
  });

  it('keeps the caffeine per gram of leaf and the length of a session (D36)', async () => {
    const db = await seeded();
    await db.foods.add(mateLeaf);
    await db.foodEntries.add(mateEntry);
    const target = freshDb();
    await restoreBackup(target, parseBackup(await exportBackup(db, NOW)));
    expect(await target.foods.get(mateLeaf.id)).toEqual(mateLeaf);
    expect(await target.foodEntries.get(mateEntry.id)).toEqual(mateEntry);
    // Records without the fields stay without them.
    expect(await target.foods.get(fdcOats.id)).toEqual(fdcOats);
    expect(await target.foodEntries.get(milkEntry.id)).toEqual(milkEntry);
  });

  it('reads a version 5 file from schema 13, before yerba mate', async () => {
    const source = await seeded();
    const text = JSON.stringify({ ...(await createBackup(source, NOW)), dbSchemaVersion: 13 });
    const target = freshDb();
    await restoreBackup(target, parseBackup(text));
    expect(await exportBackup(target, NOW)).toBe(await exportBackup(source, NOW));
  });

  it('reads a version 4 file from schema 5, before caffeine and alcohol', async () => {
    const { deletedStarterFoods, ...v4 } = JSON.parse(await v4Text(await seeded(), 5)) as Record<string, unknown>;
    expect(deletedStarterFoods).toEqual([]);
    const backup = parseBackup(JSON.stringify(v4));
    expect([backup.backupVersion, backup.dbSchemaVersion]).toEqual([5, DB_SCHEMA_VERSION]);
    expect(backup).not.toHaveProperty('deletedStarterFoods');
    const target = freshDb();
    await restoreBackup(target, backup);
    expect(await target.foods.orderBy('id').toArray()).toEqual([fdcOats, labelMilk, porridge]);
    expect(await target.foodEntries.orderBy('id').toArray()).toEqual([milkEntry, quickAdd]);
  });

  it('includes seeded fdc-… foods (M3d Q17)', async () => {
    const backup = parseBackup(await exportBackup(await seeded(), NOW));
    expect(backup.tables.foods.map((f) => f.id)).toContain('fdc-173904');
  });

  it('summarizes what it holds', async () => {
    const backup = parseBackup(await exportBackup(await seeded(), NOW));
    expect(summarizeBackup(backup)).toEqual({
      days: 2,
      workouts: 1,
      foods: 3,
      foodEntries: 2,
      entriesWithMissingFood: 0,
      recipesWithMissingFood: 0,
    });
  });

  it('leaves the workout in progress out, and restore discards it', async () => {
    const db = await seeded();
    await createDraftRepo(db).save({
      id: 'active',
      date: '2026-01-07',
      timeZone: 'Europe/Prague',
      startTime: '18:00',
      source: 'manual',
      routineId: null,
      entries: [],
      rest: null,
      schemaVersion: 1,
    });
    const text = await exportBackup(db, NOW);
    expect(text).not.toContain('2026-01-07');
    await restoreBackup(db, parseBackup(text));
    expect(await createDraftRepo(db).get()).toBeUndefined();
  });

  it('keeps missing readings without a quality', async () => {
    const backup = parseBackup(await exportBackup(await seeded(), NOW));
    expect(backup.tables.dayLogs[1]?.intakeKcal).toEqual({ value: null, source: 'missing' });
  });

  it('restore replaces existing data', async () => {
    const text = await exportBackup(await seeded(), NOW);
    const target = freshDb();
    await createDayLogRepo(target).put({ ...days[0], date: '2025-12-31' } as DayLog);
    await restoreBackup(target, parseBackup(text));
    expect((await createDayLogRepo(target).all()).map((d) => d.date)).toEqual(['2026-01-05', '2026-01-06']);
  });

  it('restore replaces strength and food tables too', async () => {
    const empty = freshDb();
    const emptyText = await exportBackup(empty, NOW);
    const target = await seeded();
    await restoreBackup(target, parseBackup(emptyText));
    expect(await createExerciseRepo(target).all()).toEqual([]);
    expect(await createWorkoutRepo(target).all()).toEqual([]);
    expect(await createRoutineRepo(target).all()).toEqual([]);
    // Only the starter food stays (Q79).
    expect(await target.foods.toArray()).toEqual([fdcOats]);
    expect(await target.foodEntries.count()).toBe(0);
    expect(await target.foodDays.count()).toBe(0);
    expect(await newTables(target)).toEqual([[], [], [], []]);
    expect(await createSettingsRepo(target).getFood()).toEqual(DEFAULT_FOOD_SETTINGS);
  });

  it('names files backup-YYYY-MM-DD.json', () => {
    expect(backupFileName(NOW)).toBe('backup-2026-12-09.json');
  });
});

describe('restore and the starter foods (Q79)', () => {
  const load = (set: FdcStarter) => () => Promise.resolve(set);
  const OLD_FOOD = 'fdc-172420';
  const NEW_FOOD = 'fdc-169593';
  /** A backup as the app before schema 11 wrote it, with the first 326 foods. */
  async function oldBackup(change: (db: PoeDb) => Promise<void> = () => Promise.resolve()): Promise<string> {
    const db = freshDb();
    await seedStarterFoods(db, load(starter326));
    await change(db);
    const { deletedStarterFoods, ...backup } = JSON.parse(await v4Text(db, 10)) as Record<string, unknown>;
    expect(deletedStarterFoods).toBeDefined();
    return JSON.stringify(backup);
  }
  const isDeleted = async (db: PoeDb, id: string) => (await db.syncMeta.get(['foods', id]))?.deleted;

  it('seed 326, back up, seed 352, restore, seed again: all 352 are there', async () => {
    const db = freshDb();
    await seedStarterFoods(db, load(starter326));
    const text = await exportBackup(db, NOW);
    expect(await seedStarterFoods(db)).toBe(26);
    await restoreBackup(db, parseBackup(text));
    await seedStarterFoods(db);
    expect(await db.foods.count()).toBe(352);
    expect(await db.syncMeta.filter((m) => m.deleted).count()).toBe(0);
  });

  it('brings the foods of a backup from before schema 11 up to date', async () => {
    for (const db of [freshDb(), freshDb()]) {
      await restoreBackup(db, parseBackup(await oldBackup()));
      expect(await seedStarterFoods(db)).toBe(26);
      expect(await db.foods.orderBy('id').toArray()).toEqual([...starterFoods(starter)].sort((a, b) => (a.id < b.id ? -1 : 1)));
    }
  });

  it('a food deleted before the restore stays deleted, unless the backup has it', async () => {
    const text = await oldBackup();
    const db = freshDb();
    await seedStarterFoods(db);
    await createFoodRepo(db).delete(NEW_FOOD);
    await createFoodRepo(db).delete(OLD_FOOD);
    await restoreBackup(db, parseBackup(text));
    await seedStarterFoods(db);
    expect(await db.foods.count()).toBe(351);
    expect(await db.foods.get(NEW_FOOD)).toBeUndefined();
    expect(await db.foods.get(OLD_FOOD)).toBeDefined();
  });

  it('a food deleted before the backup stays deleted, on this device and on a new one', async () => {
    const source = freshDb();
    await seedStarterFoods(source);
    await createFoodRepo(source).delete(NEW_FOOD);
    const text = await exportBackup(source, NOW);
    const seededDb = freshDb();
    await seedStarterFoods(seededDb);
    for (const db of [source, seededDb, freshDb()]) {
      await restoreBackup(db, parseBackup(text));
      expect(await isDeleted(db, NEW_FOOD)).toBe(true);
      expect(await seedStarterFoods(db)).toBe(0);
      expect(await db.foods.count()).toBe(351);
      // So the next backup lists it too.
      expect(await exportBackup(db, NOW)).toBe(text);
    }
  });

  it('still deletes own foods that the backup does not have', async () => {
    const db = freshDb();
    await db.foods.put(labelMilk);
    await restoreBackup(db, parseBackup(await oldBackup()));
    expect(await db.foods.get(labelMilk.id)).toBeUndefined();
    expect(await isDeleted(db, labelMilk.id)).toBe(true);
  });

  it('rejects a list with a food that is not a starter food', async () => {
    const text = (await exportBackup(freshDb(), NOW)).replace('"deletedStarterFoods": []', '"deletedStarterFoods": ["milk-1"]');
    expect(() => parseBackup(text)).toThrow(/deletedStarterFoods/);
  });
});

describe('restore and the generic drinks (M3g commit 9)', () => {
  const COLA = 'drink-cola';
  const BEER = 'drink-beer-12';
  /** Starter foods and drinks as the Food tab adds them. */
  const seedAll = async (db: PoeDb) => (await seedStarterFoods(db)) + (await seedDrinks(db));

  it.each([12, 13])('a backup from schema %i, before the drinks, leaves them as they are here', async (dbVersion) => {
    const source = freshDb();
    await seedStarterFoods(source);
    const text = dbVersion === 12 ? await v4Text(source, 12) : JSON.stringify({ ...(await createBackup(source, NOW)), dbSchemaVersion: 13 });
    const db = freshDb();
    await seedAll(db);
    await db.foods.put(labelMilk);
    await createFoodRepo(db).delete(COLA);
    await createFoodRepo(db).setFavourite(BEER, true);
    await restoreBackup(db, parseBackup(text));
    expect(await seedAll(db)).toBe(0);
    // 352 starter foods and 14 drinks; the own food is gone, as the backup says.
    expect(await db.foods.count()).toBe(366);
    expect(await db.foods.get(labelMilk.id)).toBeUndefined();
    expect(await db.foods.get(COLA)).toBeUndefined();
    expect((await db.foods.get(BEER))?.favourite).toBe(true);
  });

  it('an edited drink comes back edited, and one deleted before the backup stays deleted, here and on a new device', async () => {
    const source = freshDb();
    await seedAll(source);
    await createFoodRepo(source).setFavourite(BEER, true);
    await createFoodRepo(source).delete(COLA);
    await createFoodRepo(source).delete('fdc-169593');
    const text = await exportBackup(source, NOW);
    expect(parseBackup(text).deletedStarterFoods).toEqual([COLA, 'fdc-169593']);
    const seededDb = freshDb();
    await seedAll(seededDb);
    for (const db of [source, seededDb, freshDb()]) {
      await restoreBackup(db, parseBackup(text));
      expect(await seedAll(db)).toBe(0);
      expect(await db.foods.count()).toBe(365);
      expect((await db.foods.get(BEER))?.favourite).toBe(true);
      expect((await db.syncMeta.get(['foods', COLA]))?.deleted).toBe(true);
      // So the next backup says the same.
      expect(await exportBackup(db, NOW)).toBe(text);
    }
  });

  it('a drink deleted here comes back when the backup has it', async () => {
    const db = freshDb();
    await seedAll(db);
    const text = await exportBackup(db, NOW);
    await createFoodRepo(db).delete(COLA);
    await restoreBackup(db, parseBackup(text));
    expect(await db.foods.get(COLA)).toBeDefined();
    expect(await db.foods.count()).toBe(367);
  });
});

describe('JSON backup: version 1 files (before M3b)', () => {
  const v1 = (dayLogs: unknown[]) =>
    JSON.stringify({
      format: 'poe-backup',
      backupVersion: 1,
      dbSchemaVersion: 1,
      exportedAt: '2026-12-01T10:00:00.000Z',
      tables: { dayLogs, settings: [DEFAULT_ENERGY_SETTINGS] },
    });

  it('restores, with empty strength and food tables', async () => {
    const backup = parseBackup(v1(days));
    expect(backup.backupVersion).toBe(5);
    expect([backup.tables.foods, backup.tables.foodEntries, backup.tables.foodDays]).toEqual([[], [], []]);
    expect(backup.tables.dayLogs).toEqual(days);
    const target = await seeded();
    await restoreBackup(target, backup);
    expect(await createDayLogRepo(target).all()).toEqual(days);
    expect(await createWorkoutRepo(target).all()).toEqual([]);
  });

  it('moves DayLog.strength into exercises and workouts', () => {
    const backup = parseBackup(v1([{ ...days[0], strength: [{ exercise: 'Squat', sets: [{ loadKg: 100, reps: 5, rpe: 8 }] }] }]));
    expect(backup.tables.dayLogs).toEqual([days[0]]);
    expect(backup.tables.exercises.map((e) => e.name)).toEqual(['Squat']);
    expect(backup.tables.workouts[0]?.entries[0]?.sets).toEqual([
      { type: 'working', loadKg: 100, reps: 5, effort: { kind: 'rpe', value: 8 } },
    ]);
  });

  it('still rejects an invalid version 1 record', () => {
    expect(() => parseBackup(v1([{ ...days[0], weightKg: { value: 900, quality: 'measured', source: 'manual' } }]))).toThrow(
      /dayLogs\.0\.weightKg\.value/,
    );
  });
});

describe('JSON backup: version 2 files (M3b)', () => {
  const v2 = JSON.stringify({
    format: 'poe-backup',
    backupVersion: 2,
    dbSchemaVersion: 2,
    exportedAt: '2026-12-10T10:00:00.000Z',
    tables: { dayLogs: days, settings: [DEFAULT_ENERGY_SETTINGS], exercises: [bench], workouts: [workout] },
  });

  it('restores, with no routines and default strength settings', async () => {
    const backup = parseBackup(v2);
    expect(backup.backupVersion).toBe(5);
    expect(backup.tables.routines).toEqual([]);
    expect([backup.tables.foods, backup.tables.foodEntries, backup.tables.foodDays]).toEqual([[], [], []]);
    const target = await seeded();
    await restoreBackup(target, backup);
    expect(await createWorkoutRepo(target).all()).toEqual([workout]);
    expect(await createRoutineRepo(target).all()).toEqual([]);
    expect(await createSettingsRepo(target).getStrength()).toEqual(DEFAULT_STRENGTH_SETTINGS);
  });

  it('rejects strength settings, which version 2 did not have', () => {
    const bad = v2.replace('"settings":[', `"settings":[${JSON.stringify(DEFAULT_STRENGTH_SETTINGS)},`);
    expect(() => parseBackup(bad)).toThrow(ValidationError);
  });
});

describe('JSON backup: version 3 files (M3c, M3s)', () => {
  const v3 = (dbSchemaVersion: number, settings: unknown[] = [DEFAULT_ENERGY_SETTINGS, DEFAULT_STRENGTH_SETTINGS]) =>
    JSON.stringify({
      format: 'poe-backup',
      backupVersion: 3,
      dbSchemaVersion,
      exportedAt: '2026-12-20T10:00:00.000Z',
      tables: { dayLogs: days, settings, exercises: [bench], workouts: [workout], routines: [routine] },
    });

  it.each([3, 4])('restores a file from schema %i, without own foods or entries, and default food settings', async (dbVersion) => {
    const backup = parseBackup(v3(dbVersion));
    expect([backup.backupVersion, backup.dbSchemaVersion]).toEqual([5, DB_SCHEMA_VERSION]);
    expect(backup.exportedAt).toBe('2026-12-20T10:00:00.000Z');
    const target = await seeded();
    await restoreBackup(target, backup);
    expect(await createRoutineRepo(target).all()).toEqual([routine]);
    expect(await createWorkoutRepo(target).all()).toEqual([workout]);
    // Only the starter food stays (Q79).
    expect(await target.foods.toArray()).toEqual([fdcOats]);
    expect(await target.foodEntries.count()).toBe(0);
    expect(await target.foodDays.count()).toBe(0);
    expect(await createSettingsRepo(target).getFood()).toEqual(DEFAULT_FOOD_SETTINGS);
  });

  it('rejects food settings, which version 3 did not have', () => {
    expect(() => parseBackup(v3(4, [DEFAULT_ENERGY_SETTINGS, DEFAULT_FOOD_SETTINGS]))).toThrow(ValidationError);
  });

  it('rejects food tables, which version 3 did not have', () => {
    const withFood = v3(4).replace('"routines":[', '"foods":[],"routines":[');
    expect(() => parseBackup(withFood)).toThrow(/foods/);
  });

  it('rejects a version 3 file that claims schema 5', () => {
    expect(() => parseBackup(v3(5))).toThrow(/dbSchemaVersion/);
  });
});

describe('JSON backup: version 4 files (M3d to M3g commit 5a)', () => {
  it.each([11, 12])('restores a file from schema %i, and leaves no goals, measurements or supplements behind', async (dbVersion) => {
    const source = await seeded();
    const backup = parseBackup(await v4Text(source, dbVersion));
    expect(backup.openConflicts).toEqual([]);
    const target = await seeded();
    await target.dayLogs.clear();
    await restoreBackup(target, backup);
    expect(await newTables(target)).toEqual([[], [], [], []]);
    // The goal is where it always was.
    expect((await createSettingsRepo(target).getEnergy()).goalOffsetKcal).toBe(-400);
    // Everything else came back.
    const { tables } = await createBackup(source, NOW);
    const none = { energyGoals: [], bodyMeasurements: [], supplements: [], supplementEntries: [] };
    expect((await createBackup(target, NOW)).tables).toEqual({ ...tables, ...none });
  });

  it('keeps the list of deleted starter foods', async () => {
    const db = freshDb();
    await seedStarterFoods(db);
    await createFoodRepo(db).delete('fdc-172420');
    expect(parseBackup(await v4Text(db, 12)).deletedStarterFoods).toEqual(['fdc-172420']);
  });

  it('rejects goals, which version 4 did not have, and a schema it was never written with', async () => {
    const text = await v4Text(await seeded(), 12);
    expect(() => parseBackup(text.replace('"foodDays":[', '"energyGoals":[],"foodDays":['))).toThrow(/energyGoals/);
    expect(() => parseBackup(text.replace('"dbSchemaVersion":12', '"dbSchemaVersion":13'))).toThrow(/dbSchemaVersion/);
  });
});

describe('JSON backup: open conflicts (y-5)', () => {
  const [day] = days as [DayLog, DayLog];
  const lost: DayLog = { ...day, weightKg: { value: 81.5, quality: 'measured', source: 'manual' } };
  const open: SyncConflict = {
    id: 'c-open',
    table: 'dayLogs',
    key: day.date,
    local: lost,
    remote: day,
    kept: 'remote',
    reason: 'concurrentEdit',
    detectedAt: 1_000,
    resolvedAt: null,
  };
  const resolved: SyncConflict = { ...open, id: 'c-resolved', resolvedAt: 2_000 };

  it('holds the open ones only, and the version set aside can be kept after a restore on a new device', async () => {
    const source = await seeded();
    await source.syncConflicts.bulkPut([open, resolved]);
    const text = await exportBackup(source, NOW);
    expect(parseBackup(text).openConflicts).toEqual([open]);
    const target = freshDb();
    await restoreBackup(target, parseBackup(text));
    expect(await target.syncConflicts.toArray()).toEqual([open]);
    expect(await exportBackup(target, NOW)).toBe(text);
    expect(await keepVersion(target, open.id, 'local')).toEqual({ ok: true });
    expect(await target.dayLogs.get(day.date)).toEqual(lost);
  });

  it('a deleted side stays a deletion', async () => {
    const source = await seeded();
    await source.syncConflicts.put({ ...open, local: null });
    expect(parseBackup(await exportBackup(source, NOW)).openConflicts[0]?.local).toBeNull();
  });

  it('a restore keeps the ones found here since, and opens again the ones that were open then', async () => {
    const db = await seeded();
    await db.syncConflicts.put(open);
    const text = await exportBackup(db, NOW);
    await keepVersion(db, open.id, 'local');
    const later = { ...open, id: 'c-later', detectedAt: 3_000 };
    await db.syncConflicts.put(later);
    await restoreBackup(db, parseBackup(text));
    expect(await db.dayLogs.get(day.date)).toEqual(day);
    expect(await db.syncConflicts.orderBy('id').toArray()).toEqual([later, open]);
  });

  it('refuses a resolved one, and one listed twice', async () => {
    const backup = await createBackup(await seeded(), NOW);
    const withConflicts = (...openConflicts: SyncConflict[]) => JSON.stringify({ ...backup, openConflicts });
    expect(() => parseBackup(withConflicts(resolved))).toThrow(/openConflicts\.0\.resolvedAt/);
    expect(() => parseBackup(withConflicts(open, open))).toThrow(/duplicate conflict ids/);
  });
});

describe('JSON backup: references to a food not in the backup', () => {
  const backupWithout = async (...foodIds: string[]) => {
    const backup = parseBackup(await exportBackup(await seeded(), NOW));
    const text = JSON.stringify({ ...backup, tables: { ...backup.tables, foods: backup.tables.foods.filter((f) => !foodIds.includes(f.id)) } });
    return parseBackup(text);
  };

  it('imports an entry whose food is missing, with its snapshot, and counts it (M3d Q16)', async () => {
    const backup = await backupWithout(labelMilk.id, porridge.id);
    expect(summarizeBackup(backup)).toMatchObject({ foods: 1, foodEntries: 2, entriesWithMissingFood: 1 });
    const target = freshDb();
    await restoreBackup(target, backup);
    expect(await target.foodEntries.get(milkEntry.id)).toEqual(milkEntry);
    expect(await target.foods.get(labelMilk.id)).toBeUndefined();
  });

  it('does not count a quick add, which has no food', async () => {
    const backup = await backupWithout(labelMilk.id, porridge.id, fdcOats.id);
    expect(summarizeBackup(backup).entriesWithMissingFood).toBe(1);
  });

  it('imports a recipe whose ingredient is missing, with its nutrients, and counts it (M3d Q20)', async () => {
    const backup = await backupWithout(fdcOats.id);
    expect(summarizeBackup(backup)).toMatchObject({ foods: 2, recipesWithMissingFood: 1, entriesWithMissingFood: 0 });
    const target = freshDb();
    await restoreBackup(target, backup);
    expect(await target.foods.get(porridge.id)).toEqual(porridge);
  });
});

describe('JSON backup: rejected input leaves the DB untouched', () => {
  const rejects = async (mutate: (text: string) => string, message: RegExp) => {
    const text = await exportBackup(await seeded(), NOW);
    const target = await seeded();
    const before = await exportBackup(target, NOW);
    expect(() => parseBackup(mutate(text))).toThrow(ValidationError);
    expect(() => parseBackup(mutate(text))).toThrow(message);
    expect(await exportBackup(target, NOW)).toBe(before);
  };

  it('truncated JSON', () => rejects((t) => t.slice(0, 100), /not valid JSON/));
  it('wrong format tag', () => rejects((t) => t.replace('"poe-backup"', '"trenda"'), /format/));
  it('backup from a newer app', () => rejects((t) => t.replace(`"dbSchemaVersion": ${DB_SCHEMA_VERSION}`, `"dbSchemaVersion": ${DB_SCHEMA_VERSION + 1}`), /newer app/));
  it('an invalid record', () => rejects((t) => t.replace('80.1', '801'), /dayLogs\.0\.weightKg\.value/));
  it('a quality on a missing reading', () =>
    rejects((t) => t.replace('"value": null,\n', '"value": null,\n"quality": "assumed",\n'), /intakeKcal/));
  it('duplicate dates', () => rejects((t) => t.replace('"2026-01-06"', '"2026-01-05"'), /duplicate dates/));
  it('a newer backup version', () => rejects((t) => t.replace('"backupVersion": 5', '"backupVersion": 6'), /newer app/));
  it('a routine with an unknown exercise', () =>
    rejects((t) => {
      const key = '"exerciseId": "seed-barbell-bench-press"';
      const at = t.lastIndexOf(key);
      return `${t.slice(0, at)}"exerciseId": "seed-gone"${t.slice(at + key.length)}`;
    }, /routines\.0\.items\.0\.exerciseId: unknown exercise seed-gone/));
  it('two settings documents with the same id', () =>
    rejects((t) => t.replace('"settings": [', `"settings": [${JSON.stringify(DEFAULT_STRENGTH_SETTINGS)},`), /duplicate settings ids/));
  it('a workout with an unknown exercise', () =>
    rejects((t) => t.replace('"exerciseId": "seed-barbell-bench-press"', '"exerciseId": "seed-gone"'), /unknown exercise seed-gone/));
  it('an invalid set', () => rejects((t) => t.replace('"reps": 8', '"reps": -8'), /workouts\.0\.entries\.0\.sets\.0\.reps/));
  it('an invalid food', () => rejects((t) => t.replace('"kcal": 379', '"kcal": 3790'), /foods\.0\.nutrients\.kcal/));
  it('an invalid food entry', () => rejects((t) => t.replace('"meal": "breakfast"', '"meal": "Breakfast"'), /foodEntries\.0\.meal/));
  it('a duplicate food id', () =>
    rejects((t) => t.replace('"foods": [', `"foods": [${JSON.stringify({ ...fdcOats, name: 'Jiné vločky' })},`), /duplicate food id fdc-173904/));
  it('a duplicate food entry id', () =>
    rejects((t) => t.replace('"foodEntries": [', `"foodEntries": [${JSON.stringify(quickAdd)},`), /duplicate food entry id entry-quick/));
  it('duplicate food days', () =>
    rejects((t) => t.replace('"foodDays": [', `"foodDays": [${JSON.stringify({ ...incompleteDay, status: 'complete' })},`), /duplicate date 2026-12-19 in foodDays/));
  it('an invalid goal', () => rejects((t) => t.replace('"goalOffsetKcal": 0', '"goalOffsetKcal": 9000'), /energyGoals\.0\.goalOffsetKcal/));
  it.each([
    ['energyGoals', { ...maintain, goalOffsetKcal: 100 }, /duplicate date 2026-12-20 in energyGoals/],
    ['bodyMeasurements', tapeDay, /duplicate date 2026-12-20 in bodyMeasurements/],
    ['supplements', focusPill, /duplicate supplement id supplement-focus/],
    ['supplementEntries', focusSkipped, /duplicate supplement entry id 2026-12-21-supplement-focus/],
  ])('two records of %s with the same key', (table, record, message) =>
    rejects((t) => t.replace(`"${table}": [`, `"${table}": [${JSON.stringify(record)},`), message),
  );
  it('a version 5 file that claims schema 12', () =>
    rejects((t) => t.replace(`"dbSchemaVersion": ${DB_SCHEMA_VERSION}`, '"dbSchemaVersion": 12'), /dbSchemaVersion/));
  it('invalid food settings', () => rejects((t) => t.replace('"defaultMealId": "lunch"', '"defaultMealId": "brunch"'), /defaultMealId/));
  it('a duplicate exercise name', () =>
    rejects((t) => t.replace('"exercises": [', `"exercises": [${JSON.stringify({ ...bench, id: 'x' })},`), /duplicate exercise name/));

  it('restoreBackup validates again and rolls back on failure', async () => {
    const target = await seeded();
    const before = await exportBackup(target, NOW);
    const bad = parseBackup(before);
    (bad.tables.dayLogs[0] as { weightKg: { value: number } }).weightKg.value = -1;
    await expect(restoreBackup(target, bad)).rejects.toThrow(ValidationError);
    expect(await exportBackup(target, NOW)).toBe(before);
  });
});

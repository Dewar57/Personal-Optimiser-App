import { Dexie } from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { PoeDb } from './db.ts';
import { DB_SCHEMA_VERSION, SCHEMA_STEPS, type SchemaStep } from './migrations.ts';
import starter from '../data/fdc-starter.json';
import { createFoodRepo } from './repos/foodRepo.ts';
import { DEFAULT_FOOD_SETTINGS, FoodEntrySchema, FoodSchema, type Food } from './schema/food.ts';
import type { DayLog } from './schema/dayLog.ts';
import { DEFAULT_ENERGY_SETTINGS, type EnergySettings } from './schema/settings.ts';
import { SyncStateSchema, type SyncConflict } from './schema/sync.ts';
import { seedDrinks } from './seed/drinks.ts';
import { seedStarterFoods, starterFoods } from './seed/foods.ts';
import { recomputeRecipes } from './sync/recipes.ts';
import { focusPill, focusSkipped, focusTaken, maintain, tapeDay } from '../test/logRefitFixtures.ts';
import { starterV10 } from '../test/starterV10.ts';
import { energyDrink, energyDrinkEntry, fdcOats, incompleteDay, labelMilk, mateEntry, mateLeaf, milkEntry, porridge, quickAdd } from '../test/foodFixtures.ts';

const opened: Dexie[] = [];
const track = <T extends Dexie>(db: T): T => {
  opened.push(db);
  return db;
};
afterEach(async () => {
  for (const db of opened.splice(0)) {
    db.close();
    await Dexie.delete(db.name);
  }
});

let n = 0;
const uniqueName = (): string => `poe-migration-${++n}`;

/**
 * Harness: seed a database at the old version, close it, reopen with the full
 * step list and return it. Each new schema version adds a test using this.
 */
async function upgradeFrom(
  name: string,
  oldSteps: readonly SchemaStep[],
  seed: (db: PoeDb) => Promise<void>,
  newSteps: readonly SchemaStep[],
): Promise<PoeDb> {
  const oldDb = new PoeDb(name, oldSteps);
  await oldDb.open();
  await seed(oldDb);
  oldDb.close();
  const db = track(new PoeDb(name, newSteps));
  await db.open();
  return db;
}

describe('schema history', () => {
  it('versions are strictly increasing, starting at 1', () => {
    expect(SCHEMA_STEPS[0]?.version).toBe(1);
    SCHEMA_STEPS.forEach((s, i) => {
      if (i > 0) expect(s.version).toBeGreaterThan(SCHEMA_STEPS[i - 1]?.version ?? 0);
    });
    expect(DB_SCHEMA_VERSION).toBe(14);
  });
});

const V1_STEPS = SCHEMA_STEPS.filter((s) => s.version === 1);

describe('migration: empty → current', () => {
  it('creates every table with its key', async () => {
    const db = track(new PoeDb(uniqueName()));
    await db.open();
    expect(db.verno).toBe(14);
    expect(db.tables.map((t) => t.name).sort()).toEqual([
      'bodyMeasurements',
      'dayLogs',
      'drafts',
      'energyGoals',
      'exercises',
      'foodDays',
      'foodEntries',
      'foods',
      'outbox',
      'routines',
      'settings',
      'supplementEntries',
      'supplements',
      'syncConflicts',
      'syncMeta',
      'syncState',
      'workouts',
    ]);
    expect(db.dayLogs.schema.primKey.keyPath).toBe('date');
    expect(db.settings.schema.primKey.keyPath).toBe('id');
    expect(db.exercises.schema.primKey.keyPath).toBe('id');
    expect(db.workouts.schema.primKey.keyPath).toBe('id');
    expect(db.workouts.schema.indexes.map((i) => i.name)).toEqual(['date']);
    expect(db.routines.schema.primKey.keyPath).toBe('id');
    expect(db.drafts.schema.primKey.keyPath).toBe('id');
    expect(db.syncMeta.schema.primKey.keyPath).toEqual(['table', 'key']);
    expect(db.outbox.schema.primKey.keyPath).toEqual(['table', 'key']);
    expect(db.syncConflicts.schema.primKey.keyPath).toBe('id');
    expect(db.syncConflicts.schema.indexes.map((i) => i.name)).toEqual(['resolvedAt']);
    expect(db.syncState.schema.primKey.keyPath).toBe('id');
    expect(db.foods.schema.primKey.keyPath).toBe('id');
    expect(db.foods.schema.indexes.map((i) => i.name)).toEqual(['name', 'barcode', 'updatedAt']);
    expect(db.foodEntries.schema.primKey.keyPath).toBe('id');
    expect(db.foodEntries.schema.indexes.map((i) => i.name)).toEqual(['date', 'foodId']);
    expect(db.foodDays.schema.primKey.keyPath).toBe('date');
    expect(db.energyGoals.schema.primKey.keyPath).toBe('date');
    expect(db.bodyMeasurements.schema.primKey.keyPath).toBe('date');
    expect(db.supplements.schema.primKey.keyPath).toBe('id');
    expect(db.supplements.schema.indexes.map((i) => i.name)).toEqual(['name']);
    expect(db.supplementEntries.schema.primKey.keyPath).toBe('id');
    expect(db.supplementEntries.schema.indexes.map((i) => i.name)).toEqual(['date', 'supplementId']);
  });
});

describe('migration: v1 → v2 (strength tables, M3b)', () => {
  const day = {
    date: '2026-01-05',
    timeZone: 'Europe/Prague',
    weightKg: { value: 80.1, quality: 'measured', source: 'manual' },
    intakeKcal: { value: null, source: 'missing' },
    isTrainingDay: true,
    schemaVersion: 1,
  };
  const settings = { id: 'energy', goalOffsetKcal: -400, proteinGPerKgRange: [1.6, 2], legacyConfig: {}, schemaVersion: 1 };

  it('keeps day logs and settings unchanged and adds empty strength tables', async () => {
    const db = await upgradeFrom(
      uniqueName(),
      V1_STEPS,
      async (old) => {
        await old.table('dayLogs').add(day);
        await old.table('settings').add(settings);
      },
      SCHEMA_STEPS,
    );
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.dayLogs.toArray()).toEqual([day]);
    expect(await db.settings.toArray()).toEqual([settings]);
    expect(await db.exercises.count()).toBe(0);
    expect(await db.workouts.count()).toBe(0);
  });

  it('moves DayLog.strength into exercises and workouts', async () => {
    const db = await upgradeFrom(
      uniqueName(),
      V1_STEPS,
      async (old) => {
        await old.table('dayLogs').bulkAdd([
          { ...day, strength: [{ exercise: 'Squat', sets: [{ loadKg: 100, reps: 5, rir: 2 }] }] },
          { ...day, date: '2026-01-06' },
        ]);
      },
      SCHEMA_STEPS,
    );
    expect(await db.dayLogs.toArray()).toEqual([day, { ...day, date: '2026-01-06' }]);
    const [exercise] = await db.exercises.toArray();
    expect(exercise?.name).toBe('Squat');
    const workouts = await db.workouts.toArray();
    expect(workouts.map((w) => [w.date, w.entries[0]?.exerciseId, w.entries[0]?.sets])).toEqual([
      ['2026-01-05', exercise?.id, [{ type: 'working', loadKg: 100, reps: 5, effort: { kind: 'rir', value: 2 } }]],
    ]);
    // Upgrade writes are migrations, not edits: the first sync gives them meta.
    expect(await db.syncMeta.count()).toBe(0);
  });
});

const V2_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 2);

describe('migration: v2 → v3 (routines and drafts, M3c)', () => {
  const exercise = {
    id: 'seed-pull-up',
    name: 'Pull-up',
    loadType: 'assisted',
    muscles: { direct: ['lats'], indirect: ['biceps'] },
    archived: false,
    origin: 'seed',
    schemaVersion: 1,
  };
  const workout = {
    id: 'w1',
    date: '2026-12-01',
    timeZone: 'Europe/Prague',
    source: 'manual',
    entries: [{ exerciseId: 'seed-pull-up', sets: [{ type: 'working', loadKg: 20, reps: 8, effort: null }] }],
    schemaVersion: 1,
  };
  const settings = { id: 'energy', goalOffsetKcal: -400, proteinGPerKgRange: [1.6, 2], legacyConfig: {}, schemaVersion: 1 };

  it('keeps every stored record as it was and adds empty routines and drafts', async () => {
    const db = await upgradeFrom(
      uniqueName(),
      V2_STEPS,
      async (old) => {
        await old.table('exercises').add(exercise);
        await old.table('workouts').add(workout);
        await old.table('settings').add(settings);
      },
      SCHEMA_STEPS,
    );
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.exercises.toArray()).toEqual([exercise]);
    expect(await db.workouts.toArray()).toEqual([workout]);
    expect(await db.settings.toArray()).toEqual([settings]);
    expect(await db.routines.count()).toBe(0);
    expect(await db.drafts.count()).toBe(0);
  });

  it('stored workouts without supersetGroup still validate', async () => {
    const { WorkoutSchema } = await import('./schema/strength.ts');
    expect(WorkoutSchema.safeParse(workout).success).toBe(true);
  });
});

const V3_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 3);

describe('migration: v3 → v4 (sync tables, M3s)', () => {
  const day = {
    date: '2026-12-18',
    timeZone: 'Europe/Prague',
    weightKg: { value: 80.1, quality: 'measured', source: 'manual' },
    intakeKcal: { value: 2300, quality: 'estimated', source: 'manual' },
    isTrainingDay: true,
    schemaVersion: 1,
  };
  const exercise = {
    id: 'seed-pull-up',
    name: 'Pull-up',
    loadType: 'bodyweightPlus',
    muscles: { direct: ['lats'], indirect: ['biceps', 'upperBack'] },
    archived: false,
    origin: 'seed',
    schemaVersion: 1,
  };
  const workout = {
    id: 'w1',
    date: '2026-12-18',
    timeZone: 'Europe/Prague',
    source: 'manual',
    entries: [{ exerciseId: 'seed-pull-up', supersetGroup: null, sets: [{ type: 'working', loadKg: 10, reps: 6, effort: null }] }],
    schemaVersion: 1,
  };
  const routine = {
    id: 'r1',
    name: 'Pull',
    archived: false,
    items: [{ exerciseId: 'seed-pull-up', sets: 3, repsMin: 5, repsMax: 8, targetRir: 2, restSec: null }],
    schemaVersion: 1,
  };
  const settings = { id: 'energy', goalOffsetKcal: -400, proteinGPerKgRange: [1.6, 2], legacyConfig: {}, schemaVersion: 1 };
  const draft = {
    id: 'active',
    date: '2026-12-19',
    timeZone: 'Europe/Prague',
    startTime: '17:00',
    source: 'manual',
    routineId: 'r1',
    entries: [],
    rest: null,
    schemaVersion: 1,
  };

  it('keeps every stored record as it was and adds empty sync tables', async () => {
    const db = await upgradeFrom(
      uniqueName(),
      V3_STEPS,
      async (old) => {
        await old.table('dayLogs').add(day);
        await old.table('exercises').add(exercise);
        await old.table('workouts').add(workout);
        await old.table('routines').add(routine);
        await old.table('settings').add(settings);
        await old.table('drafts').add(draft);
      },
      SCHEMA_STEPS,
    );
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.dayLogs.toArray()).toEqual([day]);
    expect(await db.exercises.toArray()).toEqual([exercise]);
    expect(await db.workouts.toArray()).toEqual([workout]);
    expect(await db.routines.toArray()).toEqual([routine]);
    expect(await db.settings.toArray()).toEqual([settings]);
    expect(await db.drafts.toArray()).toEqual([draft]);
    expect(await db.syncMeta.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
    expect(await db.syncConflicts.count()).toBe(0);
    expect(await db.syncState.count()).toBe(0);
  });

  it('sync tables take compound keys', async () => {
    const db = track(new PoeDb(uniqueName()));
    await db.syncMeta.put({ table: 'dayLogs', key: '2026-12-18', updatedAt: 5, deviceId: 'd1', deleted: false });
    await db.syncMeta.put({ table: 'workouts', key: '2026-12-18', updatedAt: 6, deviceId: 'd1', deleted: true });
    expect((await db.syncMeta.get(['dayLogs', '2026-12-18']))?.updatedAt).toBe(5);
    expect((await db.syncMeta.get(['workouts', '2026-12-18']))?.deleted).toBe(true);
    expect(await db.syncMeta.count()).toBe(2);
  });
});

const V4_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 4);

describe('migration: v4 → v5 (food tables, M3d)', () => {
  const day = {
    date: '2026-12-20',
    timeZone: 'Europe/Prague',
    weightKg: { value: 80.1, quality: 'measured', source: 'manual' },
    intakeKcal: { value: 2300, quality: 'estimated', source: 'manual' },
    isTrainingDay: false,
    schemaVersion: 1,
  };
  const exercise = {
    id: 'seed-pull-up',
    name: 'Pull-up',
    loadType: 'bodyweightPlus',
    muscles: { direct: ['lats'], indirect: ['biceps', 'upperBack'] },
    archived: false,
    origin: 'seed',
    schemaVersion: 1,
  };
  const workout = {
    id: 'w1',
    date: '2026-12-20',
    timeZone: 'Europe/Prague',
    source: 'manual',
    entries: [{ exerciseId: 'seed-pull-up', supersetGroup: null, sets: [{ type: 'working', loadKg: 10, reps: 6, effort: null }] }],
    schemaVersion: 1,
  };
  const routine = {
    id: 'r1',
    name: 'Pull',
    archived: false,
    items: [{ exerciseId: 'seed-pull-up', sets: 3, repsMin: 5, repsMax: 8, targetRir: 2, restSec: null }],
    schemaVersion: 1,
  };
  const settings = [
    { id: 'energy', goalOffsetKcal: -400, proteinGPerKgRange: [1.6, 2], legacyConfig: {}, schemaVersion: 1 },
    { id: 'strength', effortInput: 'rir', hardSetMaxRir: 4, loadStepKg: 2.5, defaultRestSec: 120, schemaVersion: 1 },
  ];
  const draft = {
    id: 'active',
    date: '2026-12-21',
    timeZone: 'Europe/Prague',
    startTime: '17:00',
    source: 'manual',
    routineId: 'r1',
    entries: [],
    rest: null,
    schemaVersion: 1,
  };
  const meta = { table: 'dayLogs', key: '2026-12-20', updatedAt: 1_766_000_000_000, deviceId: 'd1', deleted: false };
  const outbox = { table: 'dayLogs', key: '2026-12-20', updatedAt: 1_766_000_000_000, base: null };
  const conflict = {
    id: 'c1',
    table: 'workouts',
    key: 'w1',
    local: workout,
    remote: null,
    kept: 'local',
    reason: 'concurrentEdit',
    detectedAt: 1_766_000_000_100,
    resolvedAt: null,
  };
  const syncState = {
    id: 'sync',
    deviceId: 'd1',
    serverUrl: 'https://sync.example.test',
    userId: 'u1',
    email: null,
    token: null,
    pullCursor: '2026-12-20 10:00:00.000Z',
    lastSyncAt: 1_766_000_000_000,
    lastError: null,
    skippedAtSchema: null,
    clock: 1_766_000_000_100,
  };

  const upgraded = () =>
    upgradeFrom(
      uniqueName(),
      V4_STEPS,
      async (old) => {
        await old.table('dayLogs').add(day);
        await old.table('exercises').add(exercise);
        await old.table('workouts').add(workout);
        await old.table('routines').add(routine);
        await old.table('settings').bulkAdd(settings);
        await old.table('drafts').add(draft);
        // The seed writes go through capture; replace its rows with known ones.
        await old.table('syncMeta').clear();
        await old.table('outbox').clear();
        await old.table('syncMeta').add(meta);
        await old.table('outbox').add(outbox);
        await old.table('syncConflicts').add(conflict);
        await old.table('syncState').put(syncState);
      },
      SCHEMA_STEPS,
    );

  it('keeps every stored record, sync side tables included, and adds empty food tables', async () => {
    const db = await upgraded();
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.dayLogs.toArray()).toEqual([day]);
    expect(await db.exercises.toArray()).toEqual([exercise]);
    expect(await db.workouts.toArray()).toEqual([workout]);
    expect(await db.routines.toArray()).toEqual([routine]);
    expect(await db.settings.orderBy('id').toArray()).toEqual(settings);
    expect(await db.drafts.toArray()).toEqual([draft]);
    expect(await db.syncMeta.toArray()).toEqual([meta]);
    expect(await db.outbox.toArray()).toEqual([outbox]);
    expect(await db.syncConflicts.toArray()).toEqual([conflict]);
    expect(await db.syncState.toArray()).toEqual([{ ...syncState, unread: [] }]);
    expect(await db.foods.count()).toBe(0);
    expect(await db.foodEntries.count()).toBe(0);
    expect(await db.foodDays.count()).toBe(0);
  });

  it('food tables take records and answer their indexes', async () => {
    const db = await upgraded();
    await db.foods.bulkAdd([fdcOats, labelMilk]);
    await db.foodEntries.bulkAdd([milkEntry, quickAdd]);
    await db.foodDays.add(incompleteDay);
    await db.settings.put(DEFAULT_FOOD_SETTINGS);
    expect(await db.foods.where('barcode').equals('4006381333931').primaryKeys()).toEqual([labelMilk.id]);
    expect(await db.foods.orderBy('updatedAt').last()).toEqual(labelMilk);
    expect(await db.foods.where('name').startsWith('Ovesné').primaryKeys()).toEqual([fdcOats.id]);
    expect(await db.foodEntries.where('date').equals('2026-12-20').count()).toBe(2);
    // A quick add has no food: a null foodId is simply not in the index.
    expect(await db.foodEntries.where('foodId').equals(labelMilk.id).primaryKeys()).toEqual([milkEntry.id]);
    expect(await db.foodDays.get('2026-12-19')).toEqual(incompleteDay);
    expect(await db.settings.get('food')).toEqual(DEFAULT_FOOD_SETTINGS);
  });
});

const V5_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 5);

describe('migration: v5 → v6 (caffeine and alcohol per food, M3d commit 2a, D33)', () => {
  const day = {
    date: '2026-12-20',
    timeZone: 'Europe/Prague',
    weightKg: { value: 80.1, quality: 'measured', source: 'manual' },
    intakeKcal: { value: 2300, quality: 'estimated', source: 'manual' },
    isTrainingDay: false,
    caffeine: [{ time: '07:30', mg: 95 }],
    flags: { alcoholUnits: 1 },
    schemaVersion: 1,
  };
  const foods = [fdcOats, labelMilk, porridge];
  const entries = [milkEntry, quickAdd];

  const upgraded = () =>
    upgradeFrom(
      uniqueName(),
      V5_STEPS,
      async (old) => {
        await old.table('dayLogs').add(day);
        await old.table('foods').bulkAdd(foods);
        await old.table('foodEntries').bulkAdd(entries);
        await old.table('foodDays').add(incompleteDay);
        await old.table('settings').add(DEFAULT_FOOD_SETTINGS);
      },
      SCHEMA_STEPS,
    );

  it('keeps every stored record as it was', async () => {
    const db = await upgraded();
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.dayLogs.toArray()).toEqual([day]);
    expect(await db.foods.orderBy('id').toArray()).toEqual(foods);
    expect(await db.foodEntries.orderBy('id').toArray()).toEqual(entries);
    expect(await db.foodDays.toArray()).toEqual([incompleteDay]);
    expect(await db.settings.toArray()).toEqual([DEFAULT_FOOD_SETTINGS]);
  });

  it('leaves caffeine and alcohol absent on old records, not 0, and they still validate', async () => {
    const db = await upgraded();
    const [storedFoods, storedEntries] = [await db.foods.toArray(), await db.foodEntries.toArray()];
    for (const { id, nutrients } of [...storedFoods, ...storedEntries]) {
      // The oats have USDA's own 0 mg.
      if (id !== fdcOats.id) expect('caffeineMg' in nutrients).toBe(false);
      expect('alcoholG' in nutrients).toBe(false);
    }
    for (const food of storedFoods) expect(FoodSchema.safeParse(food).success).toBe(true);
    for (const entry of storedEntries) expect(FoodEntrySchema.safeParse(entry).success).toBe(true);
  });

  it('keeps the food indexes and stores the new fields', async () => {
    const db = await upgraded();
    await db.foods.add(energyDrink);
    await db.foodEntries.add(energyDrinkEntry);
    expect(await db.foods.get(energyDrink.id)).toEqual(energyDrink);
    expect(await db.foodEntries.where('foodId').equals(energyDrink.id).toArray()).toEqual([energyDrinkEntry]);
    expect(await db.foods.where('barcode').equals('4006381333931').primaryKeys()).toEqual([labelMilk.id]);
    expect(await db.foodEntries.where('date').equals('2026-12-20').count()).toBe(3);
  });
});

const V6_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 6);

describe('migration: v6 → v7 (food tables join sync, M3d commit 3, D28)', () => {
  const syncState = {
    id: 'sync',
    deviceId: 'd1',
    serverUrl: 'https://sync.example.test',
    userId: 'u1',
    email: null,
    token: null,
    pullCursor: '2026-12-20 10:00:00.000Z',
    lastSyncAt: 1_766_000_000_000,
    lastError: null,
    skippedAtSchema: 6,
    clock: 1_766_000_000_100,
  };
  const dayMeta = { table: 'dayLogs', key: '2026-12-20', updatedAt: 1_766_000_000_100, deviceId: 'd1', deleted: false };
  const foods = [energyDrink, fdcOats, labelMilk, porridge];
  const entries = [energyDrinkEntry, milkEntry, quickAdd];

  /** Schema 6 as its app left it: food records without sync meta. */
  const upgraded = (state: object | null) =>
    upgradeFrom(
      uniqueName(),
      V6_STEPS,
      async (old) => {
        await old.table('foods').bulkAdd(foods);
        await old.table('foodEntries').bulkAdd(entries);
        await old.table('foodDays').add(incompleteDay);
        for (const table of ['syncMeta', 'outbox', 'syncState']) await old.table(table).clear();
        await old.table('syncMeta').add(dayMeta);
        if (state !== null) await old.table('syncState').add(state);
      },
      SCHEMA_STEPS,
    );

  it('keeps every record and the sync progress, and queues the food records stamped 0', async () => {
    const db = await upgraded(syncState);
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.foods.orderBy('id').toArray()).toEqual(foods);
    expect(await db.foodEntries.orderBy('id').toArray()).toEqual(entries);
    expect(await db.foodDays.toArray()).toEqual([incompleteDay]);
    expect(await db.syncState.toArray()).toEqual([{ ...syncState, unread: [] }]);
    const outbox = await db.outbox.toArray();
    expect(outbox.map((o) => `${o.table}/${o.key}`)).toEqual([
      `foodDays/${incompleteDay.date}`,
      ...entries.map((e) => `foodEntries/${e.id}`),
      ...foods.map((f) => `foods/${f.id}`),
    ]);
    expect(outbox.every((o) => o.updatedAt === 0 && o.base === null)).toBe(true);
    const metas = await db.syncMeta.toArray();
    expect(metas).toHaveLength(outbox.length + 1);
    expect(metas).toContainEqual(dayMeta);
    expect(metas).toContainEqual({ table: 'foods', key: labelMilk.id, updatedAt: 0, deviceId: 'd1', deleted: false });
  });

  it('a device never set up for sync gets no meta: its first sign-in queues everything', async () => {
    const db = await upgraded(null);
    expect(await db.foods.count()).toBe(foods.length);
    expect(await db.syncMeta.toArray()).toEqual([dayMeta]);
    expect(await db.outbox.count()).toBe(0);
    expect(await db.syncState.count()).toBe(0);
  });
});

describe('migration: v7 → v8 (food note, M3d commit 9a, Q45)', () => {
  const V7_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 7);
  const foods = [energyDrink, fdcOats, labelMilk, porridge];

  const upgraded = () =>
    upgradeFrom(
      uniqueName(),
      V7_STEPS,
      async (old) => {
        await old.foods.bulkAdd(foods);
        await old.foodEntries.bulkAdd([milkEntry, quickAdd]);
        await old.foodDays.add(incompleteDay);
      },
      SCHEMA_STEPS,
    );

  it('keeps every stored record and its sync rows as they were', async () => {
    const db = await upgraded();
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.foods.orderBy('id').toArray()).toEqual(foods);
    expect(await db.foodEntries.orderBy('id').toArray()).toEqual([milkEntry, quickAdd]);
    expect(await db.foodDays.toArray()).toEqual([incompleteDay]);
    expect(await db.outbox.count()).toBe(foods.length + 3);
    expect(await db.syncMeta.count()).toBe(foods.length + 3);
  });

  it('leaves the note absent on old foods, which still validate, and stores a new one', async () => {
    const db = await upgraded();
    for (const food of await db.foods.toArray()) {
      expect(food).not.toHaveProperty('note');
      expect(FoodSchema.safeParse(food).success).toBe(true);
    }
    const noted = FoodSchema.parse({ ...labelMilk, note: 'Hodnoty z obalu' });
    await db.foods.put(noted);
    expect(await db.foods.where('barcode').equals(labelMilk.barcode ?? '').toArray()).toEqual([noted]);
  });
});

describe('migration: v8 → v9 (raw total not known, quality of a density, M3d commit 9b, Q52, Q60)', () => {
  const V8_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 8);
  // A density had no quality of its own before v9.
  const { densityQuality, ...oldMilk } = labelMilk;
  const foods = [energyDrink, fdcOats, oldMilk, porridge];

  const upgraded = () =>
    upgradeFrom(
      uniqueName(),
      V8_STEPS,
      async (old) => {
        await old.foods.bulkAdd(foods);
        await old.foodEntries.bulkAdd([milkEntry, quickAdd]);
      },
      SCHEMA_STEPS,
    );

  it('keeps every stored record and its sync rows as they were', async () => {
    const db = await upgraded();
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.foods.orderBy('id').toArray()).toEqual(foods);
    expect(await db.foodEntries.orderBy('id').toArray()).toEqual([milkEntry, quickAdd]);
    expect(await db.outbox.count()).toBe(foods.length + 2);
    expect(await db.syncMeta.count()).toBe(foods.length + 2);
  });

  it('old recipes still validate, and one without a raw total can be stored', async () => {
    const db = await upgraded();
    const old = await db.foods.get(porridge.id);
    expect(FoodSchema.safeParse(old).success).toBe(true);
    const unweighed = FoodSchema.parse({ ...porridge, recipe: { ...porridge.recipe, rawTotalG: null } });
    await db.foods.put(unweighed);
    expect(await db.foods.get(porridge.id)).toEqual(unweighed);
  });

  it('leaves the quality of an old density not known, and a new one can be stored', async () => {
    const db = await upgraded();
    const old = FoodSchema.parse(await db.foods.get(labelMilk.id));
    expect(old.densityGPerMl).toBe(1.03);
    expect(old).not.toHaveProperty('densityQuality');
    await db.foods.put(FoodSchema.parse({ ...old, densityQuality }));
    expect(await db.foods.get(labelMilk.id)).toEqual(labelMilk);
  });
});

describe('migration: v9 → v10 (up to 902 kcal per 100 g, M3d commit 11a, Q71)', () => {
  const V9_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 9);
  const foods = [energyDrink, fdcOats, labelMilk, porridge];

  const upgraded = () =>
    upgradeFrom(
      uniqueName(),
      V9_STEPS,
      async (old) => {
        await old.foods.bulkAdd(foods);
        await old.foodEntries.bulkAdd([milkEntry, quickAdd]);
      },
      SCHEMA_STEPS,
    );

  it('keeps every stored record and its sync rows as they were', async () => {
    const db = await upgraded();
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.foods.orderBy('id').toArray()).toEqual(foods);
    expect(await db.foodEntries.orderBy('id').toArray()).toEqual([milkEntry, quickAdd]);
    expect(await db.outbox.count()).toBe(foods.length + 2);
    expect(await db.syncMeta.count()).toBe(foods.length + 2);
  });

  it('old foods still validate, and lard can be stored', async () => {
    const db = await upgraded();
    for (const food of await db.foods.toArray()) expect(FoodSchema.safeParse(food).success).toBe(true);
    const lard = FoodSchema.parse({
      ...fdcOats,
      id: 'fdc-171401',
      name: 'Sádlo vepřové',
      nutrients: { kcal: 902, proteinG: 0, fatG: 100, carbsG: 0, fibreG: 0 },
    });
    await db.foods.put(lard);
    expect(await db.foods.get(lard.id)).toEqual(lard);
  });
});

describe('migration: v10 → v11 (caffeine and names of the starter foods, M3d commit 11b, Q80, Q81)', () => {
  const V10_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 10);
  const COCOA = 'fdc-169593';
  const SUGAR = 'fdc-169656';
  const g = (foodId: string, amount: number) => ({ foodId, amount, unit: 'g' as const });
  const recipe: Food = {
    ...porridge,
    nutrients: { kcal: 308.5, proteinG: 9.8, fatG: 6.85, carbsG: 60.335, fibreG: 18.5, sugarsG: 49.78, saturatedFatG: 4.035, saltG: 0.0285 },
    recipe: { ingredients: [g(COCOA, 50), g(SUGAR, 50)], rawTotalG: 100 },
  };

  const upgraded = (change: (old: PoeDb) => Promise<void> = () => Promise.resolve()) =>
    upgradeFrom(
      uniqueName(),
      V10_STEPS,
      async (old) => {
        await seedStarterFoods(old, () => Promise.resolve(starterV10));
        await old.foods.bulkAdd([labelMilk, recipe]);
        await old.foodEntries.bulkAdd([milkEntry, quickAdd]);
        await change(old);
      },
      SCHEMA_STEPS,
    );

  it('brings the starter foods up to the set as shipped now, and leaves the rest', async () => {
    const db = await upgraded();
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    const foods = await db.foods.toArray();
    expect(foods.filter((f) => f.source === 'fdc')).toEqual([...starterFoods(starter)].sort((a, b) => (a.id < b.id ? -1 : 1)));
    expect(await db.foods.get(labelMilk.id)).toEqual(labelMilk);
    expect(await db.foodEntries.orderBy('id').toArray()).toEqual([milkEntry, quickAdd]);
  });

  it('cocoa plus sugar gives a recipe with known caffeine, which nothing corrects again', async () => {
    const db = await upgraded();
    const stored = await db.foods.get(recipe.id);
    expect(stored).toEqual({ ...recipe, nutrients: { ...recipe.nutrients, caffeineMg: 115 } });
    expect(await recomputeRecipes(db)).toEqual([]);
    expect(await db.foods.get(recipe.id)).toEqual(stored);
  });

  it('keeps what the owner changed', async () => {
    const pepper = 'fdc-170931';
    const db = await upgraded(async (old) => {
      await old.foods.update(SUGAR, { source: 'label', quality: 'measured', 'nutrients.kcal': 400, revision: 2 });
      await old.foods.update(pepper, { name: 'Pepř z mlýnku' });
      await createFoodRepo(old).delete('fdc-171326');
    });
    expect(await db.foods.get(SUGAR)).toMatchObject({ name: 'Cukr moučkový (moučka)', source: 'label', nutrients: { kcal: 400 }, revision: 2 });
    expect((await db.foods.get(SUGAR))?.nutrients).not.toHaveProperty('caffeineMg');
    expect(await db.foods.get(pepper)).toMatchObject({ name: 'Pepř z mlýnku', nutrients: { caffeineMg: 0 } });
    expect(await db.foods.get('fdc-171326')).toBeUndefined();
  });

  it('is no edit for sync: stamps and outbox stay as they were', async () => {
    let before: unknown[] = [];
    const rows = async (db: PoeDb) => [await db.syncMeta.toArray(), await db.outbox.toArray(), await db.syncState.toArray()];
    const db = await upgraded(async (old) => {
      before = await rows(old);
    });
    expect(await rows(db)).toEqual(before);
    expect((await db.syncMeta.get(['foods', COCOA]))?.updatedAt).toBe(0);
  });
});

describe('migration: v11 → v12 (server records the app cannot read, M3g commit 5a, y-2)', () => {
  const V11_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 11);
  const state = {
    id: 'sync',
    deviceId: 'd1',
    serverUrl: 'https://sync.example.test',
    userId: 'u1',
    email: null,
    token: 'token',
    pullCursor: '2026-12-20 10:00:00.000Z',
    lastSyncAt: 1_766_000_000_000,
    lastError: null,
    skippedAtSchema: 11,
    clock: 1_766_000_000_100,
  };
  const upgraded = (stored: object | null) =>
    upgradeFrom(
      uniqueName(),
      V11_STEPS,
      async (old) => {
        await old.foods.add(labelMilk);
        await old.table('syncState').clear();
        if (stored !== null) await old.table('syncState').add(stored);
      },
      SCHEMA_STEPS,
    );

  it('keeps the data and the sync progress, and starts with an empty list', async () => {
    const db = await upgraded(state);
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await db.foods.toArray()).toEqual([labelMilk]);
    // Skipped at schema 11: the next sync pulls everything again and fills the list.
    const [after] = await db.syncState.toArray();
    expect(after).toEqual({ ...state, unread: [] });
    expect(SyncStateSchema.safeParse(after).success).toBe(true);
    expect(DB_SCHEMA_VERSION).toBeGreaterThan(state.skippedAtSchema);
  });

  it('a device never set up for sync stays without a state', async () => {
    const db = await upgraded(null);
    expect(await db.syncState.count()).toBe(0);
  });
});

const custom: EnergySettings = { ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -300, proteinGPerKgRange: [1.8, 2.2] };
const day: DayLog = {
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  waistCm: { value: 85, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: true,
  flags: { alcoholUnits: 2 },
  schemaVersion: 1,
};
const conflict: SyncConflict = {
  id: 'c1',
  table: 'dayLogs',
  key: day.date,
  local: day,
  remote: null,
  kept: 'local',
  reason: 'concurrentEdit',
  detectedAt: 1,
  resolvedAt: null,
};

describe('migration: v12 → v13 (goals, measurements and supplements, M3g commit 6)', () => {
  const V12_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 12);

  it.each([
    ['custom', custom],
    ['default', DEFAULT_ENERGY_SETTINGS],
    ['no stored', null],
  ])('keeps everything as it was, with %s energy settings, and starts with empty tables', async (_name, settings) => {
    let before: unknown;
    const rows = (db: Dexie) =>
      Promise.all(V12_TABLES.map(async (name) => [name, await db.table<unknown>(name).toArray()] as const));
    const V12_TABLES = [...new Set(V12_STEPS.flatMap((s) => Object.keys(s.stores)))];
    const db = await upgradeFrom(
      uniqueName(),
      V12_STEPS,
      async (old) => {
        await old.dayLogs.add(day);
        if (settings !== null) await old.settings.add(settings);
        await old.foods.bulkAdd([fdcOats, labelMilk, porridge]);
        await old.foodEntries.bulkAdd([milkEntry, quickAdd]);
        await old.foodDays.add(incompleteDay);
        await old.syncConflicts.add(conflict);
        before = await rows(old);
      },
      SCHEMA_STEPS,
    );
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(await rows(db)).toEqual(before);
    // The goal before the first change stays in the settings: no first record is made up.
    for (const table of [db.energyGoals, db.bodyMeasurements, db.supplements, db.supplementEntries]) expect(await table.count()).toBe(0);
  });

  it('the new tables take records and queue them for sync', async () => {
    const db = await upgradeFrom(uniqueName(), V12_STEPS, () => Promise.resolve(), SCHEMA_STEPS);
    await db.energyGoals.add(maintain);
    await db.bodyMeasurements.add(tapeDay);
    await db.supplements.add(focusPill);
    await db.supplementEntries.bulkAdd([focusTaken, focusSkipped]);
    expect(await db.supplementEntries.where('supplementId').equals(focusPill.id).count()).toBe(2);
    expect((await db.outbox.toArray()).map((o) => o.table)).toEqual([
      'bodyMeasurements',
      'energyGoals',
      'supplementEntries',
      'supplementEntries',
      'supplements',
    ]);
  });
});

describe('migration: v13 → v14 (generic drinks and yerba mate, M3g commit 9, D36)', () => {
  const V13_STEPS = SCHEMA_STEPS.filter((s) => s.version <= 13);
  const V13_TABLES = [...new Set(V13_STEPS.flatMap((s) => Object.keys(s.stores)))];
  const rows = (db: Dexie) => Promise.all(V13_TABLES.map(async (name) => [name, await db.table<unknown>(name).toArray()] as const));

  it.each([
    ['custom', custom],
    ['default', DEFAULT_ENERGY_SETTINGS],
    ['no stored', null],
  ])('keeps everything as it was, with %s energy settings', async (_name, settings) => {
    let before: Awaited<ReturnType<typeof rows>> = [];
    const db = await upgradeFrom(
      uniqueName(),
      V13_STEPS,
      async (old) => {
        await old.dayLogs.add(day);
        if (settings !== null) await old.settings.add(settings);
        await old.foods.bulkAdd([energyDrink, fdcOats, labelMilk, porridge]);
        await createFoodRepo(old).delete(fdcOats.id);
        await old.foodEntries.bulkAdd([energyDrinkEntry, milkEntry, quickAdd]);
        await old.foodDays.add(incompleteDay);
        await old.syncConflicts.add(conflict);
        await old.energyGoals.add(maintain);
        await old.bodyMeasurements.add(tapeDay);
        await old.supplements.add(focusPill);
        await old.supplementEntries.bulkAdd([focusTaken, focusSkipped]);
        // This device could not read a record of a newer app.
        await old.syncState.toCollection().modify({ skippedAtSchema: 13, unread: [{ id: 'record000000001', table: 'foods', key: 'drink-yerba-mate-stems' }] });
        before = await rows(old);
      },
      SCHEMA_STEPS,
    );
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    expect(before.filter(([name, stored]) => stored.length === 0 && !(name === 'settings' && settings === null)).map(([name]) => name)).toEqual([
      'exercises',
      'workouts',
      'routines',
      'drafts',
    ]);
    // No record changes and no drink is added here, so nothing is an edit for sync.
    expect(await rows(db)).toEqual(before);
    for (const food of await db.foods.toArray()) expect(FoodSchema.safeParse(food).success).toBe(true);
    for (const e of await db.foodEntries.toArray()) expect(FoodEntrySchema.safeParse(e).success).toBe(true);
    // Below the version now, so the next sync pulls everything again.
    expect((await db.syncState.toArray()).map((s) => s.skippedAtSchema)).toEqual([13]);
    expect(DB_SCHEMA_VERSION).toBeGreaterThan(13);
  });

  it('then takes the drinks, a leaf and the length of a session, and queues them for sync', async () => {
    const db = await upgradeFrom(uniqueName(), V13_STEPS, (old) => old.foods.add(labelMilk).then(() => undefined), SCHEMA_STEPS);
    expect(await seedDrinks(db)).toBe(15);
    await db.foods.add(mateLeaf);
    await db.foodEntries.add(mateEntry);
    expect((await db.foods.get('drink-yerba-mate-stems'))?.caffeineMgPerG).toBe(8);
    expect(await db.foods.get(mateLeaf.id)).toEqual(mateLeaf);
    expect(await db.foodEntries.get(mateEntry.id)).toEqual(mateEntry);
    expect(await db.outbox.count()).toBe(1 + 15 + 2);
  });
});

describe('migration harness', () => {
  it('upgrades seeded data through a test-only next step', async () => {
    const next: SchemaStep = {
      version: DB_SCHEMA_VERSION + 1,
      stores: { dayLogs: 'date, isTrainingDay' },
      upgrade: async (tx) => {
        await tx
          .table('dayLogs')
          .toCollection()
          .modify((log: { isTrainingDay: boolean | null }) => {
            log.isTrainingDay ??= false;
          });
      },
    };
    const db = await upgradeFrom(
      uniqueName(),
      SCHEMA_STEPS,
      async (old) => {
        await old.table('dayLogs').add({ date: '2026-01-05', isTrainingDay: null });
      },
      [...SCHEMA_STEPS, next],
    );
    expect(db.verno).toBe(DB_SCHEMA_VERSION + 1);
    expect(await db.table('dayLogs').get('2026-01-05')).toEqual({ date: '2026-01-05', isTrainingDay: false });
  });
});

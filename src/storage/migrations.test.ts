import { Dexie } from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { PoeDb } from './db.ts';
import { DB_SCHEMA_VERSION, SCHEMA_STEPS, type SchemaStep } from './migrations.ts';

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
    expect(DB_SCHEMA_VERSION).toBe(3);
  });
});

const V1_STEPS = SCHEMA_STEPS.filter((s) => s.version === 1);

describe('migration: empty → current', () => {
  it('creates every table with its key', async () => {
    const db = track(new PoeDb(uniqueName()));
    await db.open();
    expect(db.verno).toBe(3);
    expect(db.tables.map((t) => t.name).sort()).toEqual(['dayLogs', 'drafts', 'exercises', 'routines', 'settings', 'workouts']);
    expect(db.dayLogs.schema.primKey.keyPath).toBe('date');
    expect(db.settings.schema.primKey.keyPath).toBe('id');
    expect(db.exercises.schema.primKey.keyPath).toBe('id');
    expect(db.workouts.schema.primKey.keyPath).toBe('id');
    expect(db.workouts.schema.indexes.map((i) => i.name)).toEqual(['date']);
    expect(db.routines.schema.primKey.keyPath).toBe('id');
    expect(db.drafts.schema.primKey.keyPath).toBe('id');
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
    expect(db.verno).toBe(3);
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
    expect(db.verno).toBe(3);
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

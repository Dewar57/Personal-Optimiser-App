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
    expect(DB_SCHEMA_VERSION).toBe(1);
  });
});

describe('migration: empty → v1', () => {
  it('creates dayLogs and settings keyed by date and id', async () => {
    const db = track(new PoeDb(uniqueName()));
    await db.open();
    expect(db.verno).toBe(1);
    expect(db.tables.map((t) => t.name).sort()).toEqual(['dayLogs', 'settings']);
    expect(db.dayLogs.schema.primKey.keyPath).toBe('date');
    expect(db.settings.schema.primKey.keyPath).toBe('id');
  });
});

describe('migration harness', () => {
  it('upgrades seeded data through a test-only v2 step', async () => {
    const v2: SchemaStep = {
      version: 2,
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
      [...SCHEMA_STEPS, v2],
    );
    expect(db.verno).toBe(2);
    expect(await db.table('dayLogs').get('2026-01-05')).toEqual({ date: '2026-01-05', isTrainingDay: false });
  });
});

import { Dexie } from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { PoeDb } from '../db.ts';
import { createDayLogRepo } from '../repos/dayLogRepo.ts';
import { createExerciseRepo } from '../repos/exerciseRepo.ts';
import type { DayLog } from '../schema/dayLog.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../schema/settings.ts';
import { SEED_EXERCISES } from '../seed/exercises.ts';
import { markSyncEngineTransaction } from './capture.ts';
import { prepareFirstSync } from './firstSync.ts';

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
function freshDb(): PoeDb {
  let clock = T0;
  const db = new PoeDb(`poe-first-sync-${++n}`, undefined, { now: () => clock++, newDeviceId: () => DEVICE });
  opened.push(db);
  return db;
}

const day = (date: string): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  intakeKcal: { value: 2100, quality: 'estimated', source: 'manual' },
  isTrainingDay: false,
  schemaVersion: 1,
});

/** Data from before schema v4: no meta, no outbox row. */
async function writePreV4(db: PoeDb): Promise<void> {
  await db.transaction('rw', [db.dayLogs, db.settings], async (tx) => {
    markSyncEngineTransaction(tx);
    await db.dayLogs.bulkPut([day('2026-12-01'), day('2026-12-02')]);
    await db.settings.put(DEFAULT_ENERGY_SETTINGS);
  });
}

describe('prepareFirstSync', () => {
  it('gives records without meta clock 0 and an outbox row, and leaves captured ones alone', async () => {
    const db = freshDb();
    await writePreV4(db);
    await createDayLogRepo(db).put(day('2026-12-18'));
    expect(await prepareFirstSync(db)).toBe(3);
    const meta = Object.fromEntries((await db.syncMeta.toArray()).map((m) => [`${m.table}/${m.key}`, m.updatedAt]));
    expect(meta).toEqual({
      'dayLogs/2026-12-01': 0,
      'dayLogs/2026-12-02': 0,
      'dayLogs/2026-12-18': T0,
      'settings/energy': 0,
    });
    expect(await db.outbox.get(['settings', 'energy'])).toEqual({ table: 'settings', key: 'energy', updatedAt: 0, base: null });
    expect((await db.syncMeta.get(['settings', 'energy']))?.deviceId).toBe(DEVICE);
  });

  it('creates the sync state of a device that never wrote a captured record', async () => {
    const db = freshDb();
    await writePreV4(db);
    await prepareFirstSync(db);
    expect(await db.syncState.get('sync')).toMatchObject({ deviceId: DEVICE, clock: 0, pullCursor: null });
  });

  it('is idempotent, and does nothing once the device has pulled', async () => {
    const db = freshDb();
    await writePreV4(db);
    await prepareFirstSync(db);
    expect(await prepareFirstSync(db)).toBe(0);
    await db.syncState.update('sync', { pullCursor: '2026-12-20 08:00:00.000Z' });
    await writePreV4(db);
    await db.syncMeta.clear();
    expect(await prepareFirstSync(db)).toBe(0);
    expect(await db.syncMeta.count()).toBe(0);
  });

  it('lowers seeds captured at a wall-clock time to clock 0, unless edited or already synced', async () => {
    const db = freshDb();
    // Seeded after schema v4 but before seeding wrote at clock 0: captured at T0.
    await db.exercises.bulkAdd([...SEED_EXERCISES]);
    const [edited, synced, untouched] = SEED_EXERCISES;
    if (edited === undefined || synced === undefined || untouched === undefined) throw new Error('no seeds');
    await createExerciseRepo(db).setArchived(edited.id, true);
    await db.outbox.delete(['exercises', synced.id]);
    expect(await prepareFirstSync(db)).toBe(SEED_EXERCISES.length - 2);
    expect(await db.syncMeta.get(['exercises', untouched.id])).toMatchObject({ updatedAt: 0, deviceId: DEVICE });
    expect((await db.outbox.get(['exercises', untouched.id]))?.updatedAt).toBe(0);
    expect((await db.syncMeta.get(['exercises', edited.id]))?.updatedAt).toBe(T0 + 1);
    expect((await db.syncMeta.get(['exercises', synced.id]))?.updatedAt).toBe(T0);
  });
});

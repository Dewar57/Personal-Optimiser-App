import { describe, expect, it } from 'vitest';
import { freshDb } from '../test/db.ts';
import { DEMO_DAYS, DEMO_GOALS, FORGOTTEN, HOLIDAY, ILLNESSES, makeDemoYear } from '../test/demoYear.ts';
import { FakePocketBase } from '../test/fakePocketBase.ts';
import { labelMilk } from '../test/foodFixtures.ts';
import { addDays } from '../engines/calendar.ts';
import { backupFileName, createBackup, exportBackup, parseBackup, restoreBackup, restoreRefusal, summarizeBackup } from './backup.ts';
import type { PoeDb } from './db.ts';
import type { DayLog } from './schema/dayLog.ts';
import { DRINKS } from './seed/drinks.ts';
import { MADE_UP_TEXT, signIn, signOut, syncNow, type SyncDeps } from './sync/engine.ts';

const NOW = new Date('2026-12-30T10:00:00.000Z');
const END = '2026-12-30';
const demo = makeDemoYear(1, END);
const demoText = JSON.stringify(demo);
const { tables } = demo;

const day = (date: string, weightKg = 70): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: weightKg, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: null,
  schemaVersion: 1,
});

/** A backup of a device that never held made-up data. */
async function realBackup(date = '2025-03-01'): Promise<string> {
  const db = freshDb();
  await db.dayLogs.put(day(date));
  await db.foods.put(labelMilk);
  return exportBackup(db, NOW);
}

const login = { serverUrl: 'https://pi.example.ts.net', email: 'kuba@example.com', password: 'correct horse' };
function server() {
  const pb = new FakePocketBase();
  pb.addUser(login.email, login.password);
  const deps: SyncDeps = { fetchFn: pb.fetch, sleep: () => Promise.resolve() };
  return { pb, deps };
}

const everything = async (db: PoeDb) => Object.fromEntries(await Promise.all(db.tables.map(async (t) => [t.name, await t.toArray()] as const)));

describe('demo year', () => {
  it('is the same for the same seed and end date, and another one for another seed', () => {
    expect(JSON.stringify(makeDemoYear(1, END))).toBe(demoText);
    expect(JSON.stringify(makeDemoYear(2, END).tables.dayLogs)).not.toBe(JSON.stringify(tables.dayLogs));
  });

  it('passes the check of the app for other seeds and end dates, and is marked as made-up', () => {
    for (let seed = 1; seed <= 3; seed += 1) {
      expect(parseBackup(JSON.stringify(makeDemoYear(seed, addDays(END, seed * 101)))).madeUp).toBe(true);
    }
  });

  it('has no food entry without its food, and a name that .gitignore covers', () => {
    expect(summarizeBackup(demo)).toMatchObject({ entriesWithMissingFood: 0, recipesWithMissingFood: 0 });
    expect(backupFileName(NOW)).toMatch(/^backup/);
  });

  it('has a cut, maintenance and a bulk, and the gaps of a real year', () => {
    const dateOf = (n: number) => addDays(END, n - DEMO_DAYS);
    const weight = (n: number) => {
      const near = tables.dayLogs.filter((l) => Math.abs(Date.parse(l.date) - Date.parse(dateOf(n))) <= 5 * 86_400_000);
      const values = near.flatMap((l) => (l.weightKg.value === null ? [] : [l.weightKg.value]));
      return values.reduce((sum, v) => sum + v, 0) / values.length;
    };
    const [, cut, maintenance, bulk] = DEMO_GOALS;
    expect(weight(maintenance.day)).toBeLessThan(weight(cut.day) - 4);
    expect(Math.abs(weight(HOLIDAY.from - 6) - weight(maintenance.day + 6))).toBeLessThan(2);
    expect(weight(DEMO_DAYS - 5)).toBeGreaterThan(weight(bulk.day + 6) + 2);

    const on = (n: number) => tables.dayLogs.find((l) => l.date === dateOf(n));
    expect(on(HOLIDAY.from)?.flags).toEqual({ travel: true });
    for (const { from } of ILLNESSES) expect(on(from)?.flags).toEqual({ sick: true });
    expect(on(FORGOTTEN.from)).toBeUndefined();
    const workoutDays = new Set(tables.workouts.map((w) => w.date));
    for (let n = HOLIDAY.from; n <= HOLIDAY.to; n += 1) expect(workoutDays.has(dateOf(n))).toBe(false);

    const loggedDays = new Set(tables.foodEntries.map((e) => e.date)).size;
    expect(loggedDays).toBeGreaterThan(300);
    expect(loggedDays).toBeLessThan(DEMO_DAYS - 10);
    expect(tables.foodDays.filter((d) => d.status === 'incomplete').length).toBeGreaterThan(10);
    expect(tables.supplementEntries.some((e) => e.status === 'skipped')).toBe(true);
  });

  it('is restored where sync was never set up, and stays marked in a backup made there', async () => {
    const db = freshDb();
    await db.dayLogs.put(day('2020-01-01'));
    await restoreBackup(db, parseBackup(demoText));
    const again = await createBackup(db, NOW);
    expect(again.madeUp).toBe(true);
    expect(again.tables.dayLogs).toEqual(tables.dayLogs);
    expect(again.tables.foodEntries).toHaveLength(tables.foodEntries.length);
    // Still marked after a restore of that backup elsewhere.
    const other = freshDb();
    await restoreBackup(other, parseBackup(JSON.stringify(again)));
    expect((await createBackup(other, NOW)).madeUp).toBe(true);
  });
});

describe('made-up data and sync', () => {
  it('is refused where sync is set up, signed out too, and changes nothing', async () => {
    const { deps } = server();
    const db = freshDb();
    await db.dayLogs.put(day('2026-12-29'));
    await signIn(db, deps, login);
    await syncNow(db, deps);
    for (const step of [() => Promise.resolve(), () => signOut(db)]) {
      await step();
      const before = await everything(db);
      expect(await restoreRefusal(db, demo)).toMatch(/sync is set up on this device/);
      await expect(restoreBackup(db, demo)).rejects.toThrow(/made-up data, and sync is set up/);
      expect(await everything(db)).toEqual(before);
    }
  });

  it('a real backup is still restored where sync is set up, and reaches the server', async () => {
    const { pb, deps } = server();
    const db = freshDb();
    await db.dayLogs.put(day('2026-12-29'));
    await signIn(db, deps, login);
    await syncNow(db, deps);
    const backup = parseBackup(await realBackup());
    expect(backup.madeUp).toBeUndefined();
    expect(await restoreRefusal(db, backup)).toBeNull();
    await restoreBackup(db, backup);
    expect(await syncNow(db, deps)).toMatchObject({ status: 'ok' });
    const days = pb.backup().filter((r) => r.tbl === 'dayLogs');
    expect(days.map((r) => [r.key, r.deleted]).sort()).toEqual([['2025-03-01', false], ['2026-12-29', true]]);
  });

  it('sync cannot be set up while the device holds it, and the server is not even asked', async () => {
    const { pb, deps } = server();
    const db = freshDb();
    await restoreBackup(db, demo);
    expect(await signIn(db, deps, login)).toEqual({ ok: false, message: MADE_UP_TEXT });
    expect(pb.log).toEqual([]);
    expect(await syncNow(db, deps)).toEqual({ status: 'signedOut' });
  });

  it('nor when it is restored while the sign-in is on its way', async () => {
    const { pb, deps } = server();
    const db = freshDb();
    pb.beforeAnswer = async () => {
      pb.beforeAnswer = null;
      await restoreBackup(db, demo);
    };
    expect(await signIn(db, deps, login)).toEqual({ ok: false, message: MADE_UP_TEXT });
    expect(await syncNow(db, deps)).toEqual({ status: 'signedOut' });
    expect(pb.backup()).toEqual([]);
  });

  it('a real backup takes its place without a trace: no made-up record and no delete reaches the server', async () => {
    const { pb, deps } = server();
    // Another device has real data on a day that the demo year has too.
    const other = freshDb();
    await other.dayLogs.put(day('2026-12-29', 71));
    await signIn(other, deps, login);
    await syncNow(other, deps);

    const db = freshDb();
    await restoreBackup(db, demo);
    const espresso = DRINKS.find((d) => d.id === 'drink-espresso');
    if (espresso === undefined) throw new Error('no espresso');
    await db.foods.put({ ...espresso, name: 'Changed in the demo', revision: 2 });
    await restoreBackup(db, parseBackup(await realBackup()));
    expect((await createBackup(db, NOW)).madeUp).toBeUndefined();
    expect(await db.foods.toArray()).toEqual([labelMilk]);

    expect(await signIn(db, deps, login)).toEqual({ ok: true, queued: 2 });
    expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', conflicts: 0 });
    expect(pb.backup().map((r) => [r.key, r.deleted]).sort()).toEqual([
      ['2025-03-01', false],
      ['2026-12-29', false],
      [labelMilk.id, false],
    ]);
    expect((await db.dayLogs.get('2026-12-29'))?.weightKg.value).toBe(71);
  });
});

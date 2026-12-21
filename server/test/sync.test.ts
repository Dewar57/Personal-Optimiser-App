// The sync client against the real, pinned PocketBase (M3s plan §8): two
// devices converge, and a first full sync gets through the rate limiter
// with its default rules (the server runs with it on, README part 5).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PoeDb } from '../../src/storage/db.ts';
import { SCHEMA_STEPS } from '../../src/storage/migrations.ts';
import { createDayLogRepo } from '../../src/storage/repos/dayLogRepo.ts';
import type { DayLog } from '../../src/storage/schema/dayLog.ts';
import { SYNCED_TABLES } from '../../src/storage/schema/sync.ts';
import { seedExercisesIfEmpty } from '../../src/storage/seed/exercises.ts';
import { signIn, syncNow, type SyncDeps } from '../../src/storage/sync/engine.ts';
import { syncedTable } from '../../src/storage/sync/records.ts';
import { incompleteDay, labelMilk, milkEntry } from '../../src/test/foodFixtures.ts';
import { createUser, startPocketBase, stopAll, type RunningPocketBase } from './pocketbase.ts';

const day = (date: string, kg: number, patch: Partial<DayLog> = {}): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: kg, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: false,
  schemaVersion: 1,
  ...patch,
});

let dbs = 0;
function device(deviceId: string, startMs: number) {
  const clock = { now: startMs };
  const db = new PoeDb(`poe-server-${String(++dbs)}`, SCHEMA_STEPS, { nowMs: () => clock.now, newDeviceId: () => deviceId });
  return { db, clock };
}

async function contents(db: PoeDb) {
  const out: Record<string, object[]> = {};
  for (const table of SYNCED_TABLES) out[table] = await syncedTable(db, table).toArray();
  return out;
}

const waits: number[] = [];
const deps: SyncDeps = {
  fetchFn: fetch,
  sleep: (ms) => {
    waits.push(ms);
    return new Promise((r) => setTimeout(r, ms));
  },
};

describe('two devices on the real server', () => {
  let pb: RunningPocketBase;
  beforeAll(async () => {
    pb = await startPocketBase({ settings: { batch: { enabled: true, maxRequests: 50 } } });
    await createUser(pb, 'kuba@example.com', 'correct horse battery');
  });
  afterAll(stopAll);

  it('converge, with the conflict kept', async () => {
    const t0 = Date.now();
    const phone = device('dev-phone', t0);
    const desktop = device('dev-desktop', t0);
    const login = { serverUrl: pb.url, email: 'kuba@example.com', password: 'correct horse battery' };
    for (const d of [phone, desktop]) await seedExercisesIfEmpty(d.db);
    await createDayLogRepo(phone.db).putMany([day('2026-12-17', 80), day('2026-12-18', 80)]);
    await phone.db.foods.add(labelMilk);
    expect(await signIn(phone.db, deps, login)).toMatchObject({ ok: true });
    expect(await syncNow(phone.db, deps)).toMatchObject({ status: 'ok', problems: [] });
    expect(await signIn(desktop.db, deps, login)).toMatchObject({ ok: true });
    expect(await syncNow(desktop.db, deps)).toMatchObject({ status: 'ok', problems: [] });

    // Both edit 2026-12-18 before syncing; the desktop's edit is later.
    phone.clock.now = t0 + 60_000;
    await createDayLogRepo(phone.db).put(day('2026-12-18', 79));
    desktop.clock.now = t0 + 120_000;
    await createDayLogRepo(desktop.db).put(day('2026-12-18', 80, { caffeine: [{ time: '08:30', mg: 120 }] }));
    await createDayLogRepo(desktop.db).put(day('2026-12-19', 81));
    await desktop.db.foodEntries.add(milkEntry);
    await desktop.db.foodDays.put(incompleteDay);
    for (let round = 0; round < 2; round += 1) {
      for (const d of [phone, desktop]) expect(await syncNow(d.db, deps)).toMatchObject({ status: 'ok', problems: [] });
    }
    expect(await contents(desktop.db)).toEqual(await contents(phone.db));
    expect((await phone.db.dayLogs.get('2026-12-18'))?.caffeine).toHaveLength(1);
    expect(await phone.db.foodEntries.toArray()).toEqual([milkEntry]);
    expect(await phone.db.foodDays.toArray()).toEqual([incompleteDay]);
    const conflicts = [...(await phone.db.syncConflicts.toArray()), ...(await desktop.db.syncConflicts.toArray())];
    // The later write (desktop) wins everywhere; the phone's weight is kept once, as a conflict. Which
    // device stores it depends on the sync order (here the desktop, whose winning edit sees it on pull).
    const lost = conflicts.map((c) => [c.key, ((c.kept === 'local' ? c.remote : c.local) as DayLog | null)?.weightKg.value]);
    expect(lost).toEqual([['2026-12-18', 79]]);
    expect(await phone.db.outbox.count()).toBe(0);
    expect(await desktop.db.outbox.count()).toBe(0);
  });
});

describe('first full sync with the rate limiter on (default rules)', () => {
  let pb: RunningPocketBase;
  beforeAll(async () => {
    pb = await startPocketBase({ settings: { batch: { enabled: true, maxRequests: 50 }, rateLimits: { enabled: true } } });
    await createUser(pb, 'kuba@example.com', 'correct horse battery');
  });
  afterAll(stopAll);

  it('sends 400 records, waiting whenever the server says "too many requests"', async () => {
    const phone = device('dev-phone', Date.now());
    await seedExercisesIfEmpty(phone.db);
    const days = Array.from({ length: 400 }, (_, i) => day(new Date(Date.UTC(2025, 0, 1) + i * 86_400_000).toISOString().slice(0, 10), 80));
    await createDayLogRepo(phone.db).putMany(days);
    const login = { serverUrl: pb.url, email: 'kuba@example.com', password: 'correct horse battery' };
    expect(await signIn(phone.db, deps, login)).toMatchObject({ ok: true });
    waits.length = 0;
    const started = Date.now();
    const outcome = await syncNow(phone.db, deps);
    expect(outcome).toMatchObject({ status: 'ok', problems: [] });
    expect(await phone.db.outbox.count()).toBe(0);
    const desktop = device('dev-desktop', Date.now());
    expect(await signIn(desktop.db, deps, login)).toMatchObject({ ok: true });
    expect(await syncNow(desktop.db, deps)).toMatchObject({ status: 'ok' });
    expect(await desktop.db.dayLogs.count()).toBe(400);
    console.log(`first sync: ${String(Date.now() - started)} ms, waits after 429: ${JSON.stringify(waits)}`);
  }, 300_000);
});

import { describe, expect, it } from 'vitest';
import { PoeDb } from '../db.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { createDayLogRepo } from '../repos/dayLogRepo.ts';
import { createExerciseRepo } from '../repos/exerciseRepo.ts';
import type { DayLog } from '../schema/dayLog.ts';
import type { Exercise, Workout } from '../schema/strength.ts';
import type { SyncedTable } from '../schema/sync.ts';
import { SEED_EXERCISES, seedExercisesIfEmpty } from '../seed/exercises.ts';
import { applyRemote, freeName, sortForApply, type RemoteRecord } from './apply.ts';
import { compareStamps, observeStamp } from './clock.ts';

let n = 0;
function testDb(start = 1_000) {
  const clock = { now: start };
  let id = 0;
  const db = new PoeDb(`poe-apply-${++n}`, SCHEMA_STEPS, { nowMs: () => clock.now, newDeviceId: () => 'dev-local' });
  const ctx = { newId: () => `id-${String(++id)}` };
  return { db, clock, ctx };
}

const day = (date: string, weightKg: number | null = 80): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: weightKg === null ? { value: null, source: 'missing' } : { value: weightKg, quality: 'measured', source: 'manual' },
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

const remote = (
  table: string,
  key: string,
  data: unknown,
  updatedAt: number,
  deviceId = 'dev-remote',
  base: RemoteRecord['base'] = null,
): RemoteRecord => ({
  table,
  key,
  data,
  updatedAt,
  deviceId,
  deleted: data === null,
  base,
});

/** The local version's stamp: a remote version edited on top of it carries it as base. */
async function seen(db: PoeDb, table: SyncedTable, key: string): Promise<RemoteRecord['base']> {
  const meta = await db.syncMeta.get([table, key]);
  return meta === undefined ? null : { updatedAt: meta.updatedAt, deviceId: meta.deviceId };
}

describe('hybrid clock: remote stamps', () => {
  it('follows remote clocks and never goes back', () => {
    expect(observeStamp(10, 50)).toBe(50);
    expect(observeStamp(50, 10)).toBe(50);
  });

  it('orders by stamp, then device id; 0 against 0 is a tie', () => {
    expect(compareStamps({ updatedAt: 2, deviceId: 'a' }, { updatedAt: 1, deviceId: 'z' })).toBe(1);
    expect(compareStamps({ updatedAt: 5, deviceId: 'b' }, { updatedAt: 5, deviceId: 'a' })).toBe(1);
    expect(compareStamps({ updatedAt: 5, deviceId: 'a' }, { updatedAt: 5, deviceId: 'b' })).toBe(-1);
    expect(compareStamps({ updatedAt: 5, deviceId: 'a' }, { updatedAt: 5, deviceId: 'a' })).toBe(0);
    expect(compareStamps({ updatedAt: 0, deviceId: 'b' }, { updatedAt: 0, deviceId: 'a' })).toBe(0);
  });

  it('a device whose clock is behind still beats data it has seen', async () => {
    const { db, ctx } = testDb(1_000);
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 90_000)], ctx);
    await createDayLogRepo(db).put(day('2026-12-19', 79));
    const meta = await db.syncMeta.get(['dayLogs', '2026-12-19']);
    expect(meta?.updatedAt).toBe(90_001);
    expect(meta?.deviceId).toBe('dev-local');
  });
});

describe('applyRemote', () => {
  it('writes new remote records with their meta, and no outbox row', async () => {
    const { db, ctx } = testDb();
    const summary = await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19'), 5_000)], ctx);
    expect(summary).toEqual({ applied: 1, keptLocal: 0, conflicts: 0, skipped: [] });
    expect(await db.dayLogs.get('2026-12-19')).toEqual(day('2026-12-19'));
    expect(await db.syncMeta.get(['dayLogs', '2026-12-19'])).toEqual({
      table: 'dayLogs',
      key: '2026-12-19',
      updatedAt: 5_000,
      deviceId: 'dev-remote',
      deleted: false,
    });
    expect(await db.outbox.count()).toBe(0);
    expect((await db.syncState.get('sync'))?.clock).toBe(5_000);
  });

  it('newer remote wins over a synced local record without a conflict', async () => {
    const { db, ctx } = testDb();
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    await db.outbox.clear();
    const base = await seen(db, 'dayLogs', '2026-12-19');
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 5_000, 'dev-remote', base)], ctx);
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(81);
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('newer local is kept (and stays in the outbox)', async () => {
    const { db, ctx } = testDb(9_000);
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    const summary = await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 5_000)], ctx);
    expect(summary.keptLocal).toBe(1);
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(80);
    expect(await db.outbox.count()).toBe(1);
  });

  it('equal stamps from two devices: the greater device id wins', async () => {
    const { db, ctx } = testDb(5_000);
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 5_000, 'dev-zzz')], ctx);
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(81);
    const other = testDb(5_000);
    await createDayLogRepo(other.db).put(day('2026-12-19', 80));
    await applyRemote(other.db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 5_000, 'dev-aaa')], other.ctx);
    expect((await other.db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(80);
  });

  it('a pending local edit that loses is stored as a conflict', async () => {
    const { db, ctx, clock } = testDb(4_000);
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    clock.now = 6_000;
    const summary = await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 5_000)], ctx);
    expect(summary.conflicts).toBe(1);
    expect(await db.outbox.count()).toBe(0);
    const [c] = await db.syncConflicts.toArray();
    expect(c).toEqual({
      id: 'id-1',
      table: 'dayLogs',
      key: '2026-12-19',
      local: day('2026-12-19', 80),
      remote: day('2026-12-19', 81),
      kept: 'remote',
      reason: 'concurrentEdit',
      detectedAt: 6_000,
      resolvedAt: null,
    });
  });

  it('a remote edit that loses to a concurrent local one is stored as a conflict, once', async () => {
    const { db, ctx, clock } = testDb(9_000);
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    const page = [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 5_000)];
    const summary = await applyRemote(db, page, ctx);
    expect(summary).toEqual({ applied: 0, keptLocal: 1, conflicts: 1, skipped: [] });
    const [c] = await db.syncConflicts.toArray();
    expect(c).toMatchObject({ local: day('2026-12-19', 80), remote: day('2026-12-19', 81), kept: 'local', reason: 'concurrentEdit' });
    // The local edit is still to be pushed, now known to be based on that version.
    expect(await db.outbox.toArray()).toEqual([
      { table: 'dayLogs', key: '2026-12-19', updatedAt: 9_000, base: { updatedAt: 5_000, deviceId: 'dev-remote' } },
    ]);
    clock.now = 9_500;
    expect((await applyRemote(db, page, ctx)).conflicts).toBe(0);
    expect(await db.syncConflicts.count()).toBe(1);
  });

  it('a local edit made on top of the remote version is no conflict, whichever wins', async () => {
    const { db, ctx, clock } = testDb(4_000);
    const repo = createDayLogRepo(db);
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 3_000)], ctx);
    clock.now = 6_000;
    await repo.put(day('2026-12-19', 82));
    expect((await db.outbox.toArray())[0]?.base).toEqual({ updatedAt: 3_000, deviceId: 'dev-remote' });
    // Seen again in the overlap window: local is newer, nothing lost.
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 3_000)], ctx);
    expect(await db.syncConflicts.count()).toBe(0);
    // A later edit elsewhere, made without seeing 82, is a conflict.
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 83), 7_000)], ctx);
    expect((await db.syncConflicts.toArray()).map((c) => [c.kept, c.local])).toEqual([['remote', day('2026-12-19', 82)]]);
  });

  it('edits in a row keep the base of the first unsent one', async () => {
    const { db, ctx, clock } = testDb(4_000);
    const repo = createDayLogRepo(db);
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 3_000)], ctx);
    await repo.put(day('2026-12-19', 82));
    clock.now = 5_000;
    await repo.put(day('2026-12-19', 83));
    expect(await db.outbox.toArray()).toEqual([
      { table: 'dayLogs', key: '2026-12-19', updatedAt: 5_000, base: { updatedAt: 3_000, deviceId: 'dev-remote' } },
    ]);
  });

  it('a synced version replaced by a writer who never saw it (pushes raced) is kept as a conflict', async () => {
    const { db, ctx } = testDb(4_000);
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    await db.outbox.clear(); // pushed
    const older = { updatedAt: 3_000, deviceId: 'dev-remote' };
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 5_000, 'dev-remote', older)], ctx);
    const [c] = await db.syncConflicts.toArray();
    expect(c).toMatchObject({ local: day('2026-12-19', 80), remote: day('2026-12-19', 81), kept: 'remote', reason: 'concurrentEdit' });
    // A writer who saw it, or a later version, overwrites it without a conflict.
    await createDayLogRepo(db).put(day('2026-12-19', 82));
    await db.outbox.clear();
    const mine = await seen(db, 'dayLogs', '2026-12-19');
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 83), 6_000, 'dev-remote', mine)], ctx);
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 84), 7_000, 'dev-other', { updatedAt: 6_500, deviceId: 'x' })], ctx);
    expect(await db.syncConflicts.count()).toBe(1);
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(84);
  });

  it('a row queued again after a server restore is no edit: newer versions replace it without a conflict', async () => {
    const { db, ctx } = testDb(4_000);
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    const mine = await seen(db, 'dayLogs', '2026-12-19');
    if (mine === null) throw new Error('no meta');
    await db.outbox.put({ table: 'dayLogs', key: '2026-12-19', updatedAt: mine.updatedAt, base: mine });
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 9_000, 'dev-remote', mine)], ctx);
    expect(await db.syncConflicts.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(81);
  });

  it('a pending local edit equal to the remote one is no conflict', async () => {
    const { db, ctx } = testDb(4_000);
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    const reordered = Object.fromEntries(Object.entries(day('2026-12-19', 80)).reverse());
    await applyRemote(db, [remote('dayLogs', '2026-12-19', reordered, 5_000)], ctx);
    expect(await db.syncConflicts.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });

  it('tombstones: a remote delete removes the record; a remote edit beats a pending local delete', async () => {
    const { db, ctx } = testDb(1_000);
    const repo = createDayLogRepo(db);
    await repo.putMany([day('2026-12-18'), day('2026-12-19')]);
    await db.outbox.clear();
    await applyRemote(db, [remote('dayLogs', '2026-12-18', null, 5_000, 'dev-remote', await seen(db, 'dayLogs', '2026-12-18'))], ctx);
    expect(await repo.get('2026-12-18')).toBeUndefined();
    expect((await db.syncMeta.get(['dayLogs', '2026-12-18']))?.deleted).toBe(true);

    await repo.delete('2026-12-19');
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 82), 9_000)], ctx);
    expect((await repo.get('2026-12-19'))?.weightKg.value).toBe(82);
    const [c] = await db.syncConflicts.toArray();
    expect([c?.local, c?.kept]).toEqual([null, 'remote']);
  });

  it('skips records this app cannot read and goes on', async () => {
    const { db, ctx } = testDb();
    const summary = await applyRemote(
      db,
      [
        remote('dayLogs', '2026-12-18', { ...day('2026-12-18'), schemaVersion: 2, mood: 3 }, 5_000),
        remote('dayLogs', '2026-12-19', day('2026-12-20'), 5_000),
        remote('foods', 'f1', { id: 'f1' }, 5_000),
        remote('dayLogs', '2026-12-21', day('2026-12-21'), 5_000),
      ],
      ctx,
    );
    expect(summary.applied).toBe(1);
    expect(summary.skipped.map((s) => `${s.table}/${s.key}`)).toEqual(['dayLogs/2026-12-18', 'dayLogs/2026-12-19', 'foods/f1']);
    expect(summary.skipped[1]?.reason).toBe('key does not match the record');
    expect((await db.dayLogs.toArray()).map((d) => d.date)).toEqual(['2026-12-21']);
  });

  it('applies a page in table order, stable within a table', () => {
    const page = ['dayLogs:1', 'workouts:1', 'exercises:1', 'settings:1', 'routines:1', 'exercises:2', 'foods:1'].map((s) => {
      const [table = '', key = ''] = s.split(':');
      return { table, key };
    });
    expect(sortForApply(page).map((r) => `${r.table}:${r.key}`)).toEqual([
      'settings:1',
      'exercises:1',
      'exercises:2',
      'routines:1',
      'workouts:1',
      'dayLogs:1',
      'foods:1',
    ]);
  });

  it('re-applying the same page changes nothing (overlap window)', async () => {
    const { db, ctx, clock } = testDb(4_000);
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    const page = [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 5_000), remote('dayLogs', '2026-12-20', day('2026-12-20'), 5_001)];
    await applyRemote(db, page, ctx);
    const before = [await db.dayLogs.toArray(), await db.syncMeta.toArray(), await db.syncConflicts.toArray(), await db.outbox.toArray()];
    clock.now = 7_000;
    const again = await applyRemote(db, page, ctx);
    expect(again).toEqual({ applied: 0, keptLocal: 0, conflicts: 0, skipped: [] });
    expect([await db.dayLogs.toArray(), await db.syncMeta.toArray(), await db.syncConflicts.toArray(), await db.outbox.toArray()]).toEqual(before);
  });

  it('seeing its own pushed write clears a leftover outbox row', async () => {
    const { db, ctx } = testDb(4_000);
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 80), 4_000, 'dev-local')], ctx);
    expect(await db.outbox.count()).toBe(0);
    expect(await db.syncConflicts.count()).toBe(0);
  });
});

describe('applyRemote: data from before sync (stamp 0)', () => {
  it('two different 0-records: the server copy stays, the local one goes to conflicts', async () => {
    const { db, ctx } = testDb();
    await db.dayLogs.put(day('2026-12-19', 80));
    // As the first sync leaves pre-sync data: stamp 0, in the outbox.
    await db.syncMeta.put({ table: 'dayLogs', key: '2026-12-19', updatedAt: 0, deviceId: 'dev-local', deleted: false });
    await db.outbox.put({ table: 'dayLogs', key: '2026-12-19', updatedAt: 0, base: null });
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 0)], ctx);
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(81);
    const [c] = await db.syncConflicts.toArray();
    expect([c?.reason, c?.kept, (c?.local as DayLog).weightKg.value]).toEqual(['concurrentEdit', 'remote', 80]);
    expect(await db.outbox.count()).toBe(0);
  });

  it('seeded exercises merge without conflicts', async () => {
    const { db, ctx } = testDb();
    await seedExercisesIfEmpty(db);
    const page = SEED_EXERCISES.map((e) => remote('exercises', e.id, e, 0));
    const summary = await applyRemote(db, page, ctx);
    expect(summary.conflicts).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });

  it('a pristine seed losing to an edited one is no conflict', async () => {
    const { db, ctx } = testDb();
    await seedExercisesIfEmpty(db);
    const seed = SEED_EXERCISES.find((e) => e.id === 'seed-cable-fly');
    await applyRemote(db, [remote('exercises', 'seed-cable-fly', { ...seed, restSec: 90 }, 0)], ctx);
    expect((await db.exercises.get('seed-cable-fly'))?.restSec).toBe(90);
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('a record with no meta at all counts as unsent pre-sync data', async () => {
    const { db, ctx } = testDb();
    await db.transaction('rw', db.dayLogs, async () => {
      await db.dayLogs.put(day('2026-12-19', 80));
    });
    await db.syncMeta.clear();
    await db.outbox.clear();
    await applyRemote(db, [remote('dayLogs', '2026-12-19', day('2026-12-19', 81), 3_000)], ctx);
    expect(await db.syncConflicts.count()).toBe(1);
  });
});

describe('applyRemote: exercises', () => {
  it('name clash: both kept, the incoming one renamed "(2)" and pushed', async () => {
    const { db, ctx, clock } = testDb(1_000);
    await createExerciseRepo(db).put(exercise('mine', 'Cable fly'));
    clock.now = 2_000;
    const summary = await applyRemote(db, [remote('exercises', 'theirs', exercise('theirs', 'cable FLY'), 5_000)], ctx);
    expect(summary.conflicts).toBe(1);
    expect((await db.exercises.get('mine'))?.name).toBe('Cable fly');
    expect((await db.exercises.get('theirs'))?.name).toBe('cable FLY (2)');
    const pushed = await db.outbox.get(['exercises', 'theirs']);
    expect(pushed?.updatedAt).toBe(5_001);
    const [c] = await db.syncConflicts.toArray();
    expect([c?.reason, (c?.remote as Exercise).name, (c?.local as Exercise).id]).toEqual(['nameClash', 'cable FLY', 'mine']);
  });

  it('name clash within one page: the smaller id keeps the name', async () => {
    const { db, ctx } = testDb();
    await applyRemote(db, [remote('exercises', 'b', exercise('b', 'Fly'), 5_000), remote('exercises', 'a', exercise('a', 'Fly'), 5_001)], ctx);
    expect((await db.exercises.toArray()).map((e) => [e.id, e.name])).toEqual([
      ['a', 'Fly'],
      ['b', 'Fly (2)'],
    ]);
  });

  it('a rename in the same page clears the clash', async () => {
    const { db, ctx } = testDb();
    await createExerciseRepo(db).put(exercise('a', 'Fly'));
    await db.outbox.clear();
    const renamed = remote('exercises', 'a', exercise('a', 'Fly (old)'), 5_001, 'dev-remote', await seen(db, 'exercises', 'a'));
    await applyRemote(db, [remote('exercises', 'b', exercise('b', 'Fly'), 5_000), renamed], ctx);
    expect(await db.syncConflicts.count()).toBe(0);
    expect((await db.exercises.get('b'))?.name).toBe('Fly');
  });

  it('a deleted exercise still used here is archived instead, and pushed', async () => {
    const { db, ctx } = testDb();
    await createExerciseRepo(db).put(exercise('e1', 'Fly'));
    await db.workouts.put(workout('w1', 'e1'));
    await db.outbox.clear();
    await applyRemote(db, [remote('exercises', 'e1', null, 5_000)], ctx);
    expect((await db.exercises.get('e1'))?.archived).toBe(true);
    expect((await db.outbox.get(['exercises', 'e1']))?.updatedAt).toBe(5_001);
    const [c] = await db.syncConflicts.toArray();
    expect([c?.reason, c?.kept, c?.remote]).toEqual(['referencedDelete', 'local', null]);
  });

  it('an exercise deleted together with its last workout is deleted', async () => {
    const { db, ctx } = testDb();
    await createExerciseRepo(db).put(exercise('e1', 'Fly'));
    await db.workouts.put(workout('w1', 'e1'));
    await db.outbox.clear();
    await applyRemote(
      db,
      [
        remote('exercises', 'e1', null, 5_000, 'dev-remote', await seen(db, 'exercises', 'e1')),
        remote('workouts', 'w1', null, 5_000, 'dev-remote', await seen(db, 'workouts', 'w1')),
      ],
      ctx,
    );
    expect(await db.exercises.get('e1')).toBeUndefined();
    expect(await db.syncConflicts.count()).toBe(0);
  });
});

describe('freeName', () => {
  it('finds the first free suffix and keeps names within 80 characters', () => {
    expect(freeName('Fly', new Set(['fly', 'fly (2)']))).toBe('Fly (3)');
    expect(freeName('x'.repeat(80), new Set())).toHaveLength(80);
  });
});

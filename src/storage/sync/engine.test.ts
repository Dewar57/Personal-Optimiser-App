import { describe, expect, it } from 'vitest';
import { FakePocketBase } from '../../test/fakePocketBase.ts';
import { PoeDb } from '../db.ts';
import { DB_SCHEMA_VERSION, SCHEMA_STEPS } from '../migrations.ts';
import { createDayLogRepo } from '../repos/dayLogRepo.ts';
import type { DayLog } from '../schema/dayLog.ts';
import { fdcOats, labelMilk, porridge } from '../../test/foodFixtures.ts';
import { pullFilter, recordId } from './api.ts';
import {
  OFFLINE_TEXT,
  overlapStart,
  prepareAccount,
  resendAll,
  readSyncState,
  SIGN_IN_AGAIN_TEXT,
  signIn,
  signOut,
  syncNow,
  type SyncDeps,
} from './engine.ts';

let n = 0;
function setup(deviceId = 'dev-a') {
  const clock = { now: Date.UTC(2026, 11, 19, 8, 0, 0) };
  const db = new PoeDb(`poe-engine-${++n}`, SCHEMA_STEPS, { nowMs: () => clock.now, newDeviceId: () => deviceId });
  return { db, clock };
}

function server() {
  const pb = new FakePocketBase();
  const userId = pb.addUser('kuba@example.com', 'correct horse');
  const waits: number[] = [];
  const deps: SyncDeps = {
    fetchFn: pb.fetch,
    sleep: (ms) => {
      waits.push(ms);
      return Promise.resolve();
    },
  };
  return { pb, userId, deps, waits };
}

const day = (date: string, weightKg = 80): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: weightKg, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: false,
  schemaVersion: 1,
});

const login = { serverUrl: 'https://pi.example.ts.net/', email: 'kuba@example.com', password: 'correct horse' };

describe('record ids', () => {
  it('are 15 lowercase base-36 characters, the same on every device', async () => {
    const id = await recordId('user00000000001', 'dayLogs', '2026-12-19');
    expect(id).toMatch(/^[a-z0-9]{15}$/);
    expect(await recordId('user00000000001', 'dayLogs', '2026-12-19')).toBe(id);
    expect(await recordId('user00000000002', 'dayLogs', '2026-12-19')).not.toBe(id);
    expect(await recordId('user00000000001', 'workouts', '2026-12-19')).not.toBe(id);
  });
});

describe('pull position', () => {
  it('builds the PocketBase filters', () => {
    expect(pullFilter({ kind: 'all' })).toBeNull();
    expect(pullFilter({ kind: 'since', updated: '2026-12-19 10:00:00.000Z' })).toBe('updated >= "2026-12-19 10:00:00.000Z"');
    expect(pullFilter({ kind: 'after', updated: 'U', id: 'abc' })).toBe('(updated > "U" || (updated = "U" && id > "abc"))');
  });

  it('starts 5 s before the cursor', () => {
    expect(overlapStart('2026-12-19 10:00:03.250Z')).toBe('2026-12-19 09:59:58.250Z');
    expect(overlapStart('not a date')).toBeNull();
  });
});

describe('sign in and out', () => {
  it('a wrong password stores nothing', async () => {
    const { db } = setup();
    const { deps } = server();
    expect(await signIn(db, deps, { ...login, password: 'wrong' })).toEqual({ ok: false, message: 'Wrong email or password' });
    expect(await readSyncState(db)).toBeNull();
  });

  it('a bad address is refused before any request', async () => {
    const { db } = setup();
    const { deps, pb } = server();
    expect((await signIn(db, deps, { ...login, serverUrl: 'http://pi.example.ts.net' })).ok).toBe(false);
    expect(pb.log).toEqual([]);
  });

  it('keeps the token, never the password, and queues every existing record', async () => {
    const { db } = setup();
    const { deps, userId } = server();
    await db.transaction('rw', db.dayLogs, async (tx) => {
      // As if logged before this app version: no meta yet.
      (await import('./capture.ts')).markTransaction(tx, 'sync');
      await db.dayLogs.put(day('2026-12-01'));
    });
    await createDayLogRepo(db).put(day('2026-12-19'));
    expect(await signIn(db, deps, login)).toEqual({ ok: true, queued: 2 });
    const state = await readSyncState(db);
    expect([state?.serverUrl, state?.userId, state?.email]).toEqual(['https://pi.example.ts.net', userId, 'kuba@example.com']);
    expect(JSON.stringify(state)).not.toContain('correct horse');
    expect((await db.syncMeta.get(['dayLogs', '2026-12-01']))?.updatedAt).toBe(0);
    expect(await db.outbox.count()).toBe(2);
  });

  it('signing out forgets the token only; sync then does nothing', async () => {
    const { db } = setup();
    const { deps, pb } = server();
    await signIn(db, deps, login);
    await signOut(db);
    const state = await readSyncState(db);
    expect([state?.token, state?.serverUrl]).toEqual([null, 'https://pi.example.ts.net']);
    const before = pb.log.length;
    expect(await syncNow(db, deps)).toEqual({ status: 'signedOut' });
    expect(pb.log.length).toBe(before);
  });

  it('signing in again to the same account keeps the pull cursor', async () => {
    const { db } = setup();
    const { deps } = server();
    await signIn(db, deps, login);
    await createDayLogRepo(db).put(day('2026-12-19'));
    await syncNow(db, deps);
    // The second sync pulls back its own push: the cursor moves.
    await syncNow(db, deps);
    const cursor = (await readSyncState(db))?.pullCursor;
    expect(cursor).not.toBeNull();
    await signOut(db);
    expect(await signIn(db, deps, login)).toEqual({ ok: true, queued: 0 });
    expect((await readSyncState(db))?.pullCursor).toBe(cursor);
  });
});

describe('syncNow', () => {
  it('pushes local records under derived ids and empties the outbox', async () => {
    const { db } = setup();
    const { deps, pb, userId } = server();
    await createDayLogRepo(db).putMany([day('2026-12-18'), day('2026-12-19', 79)]);
    await signIn(db, deps, login);
    const outcome = await syncNow(db, deps);
    expect(outcome).toMatchObject({ status: 'ok', pushed: 2, conflicts: 0, problems: [] });
    const rows = pb.rowsOf(userId);
    expect(rows.map((r) => [r.tbl, r.key, r.deviceId, r.deleted])).toEqual([
      ['dayLogs', '2026-12-18', 'dev-a', false],
      ['dayLogs', '2026-12-19', 'dev-a', false],
    ]);
    expect(rows[1]?.id).toBe(await recordId(userId, 'dayLogs', '2026-12-19'));
    expect(rows[1]?.data).toEqual(day('2026-12-19', 79));
    expect(await db.outbox.count()).toBe(0);
    const state = await readSyncState(db);
    expect(state?.lastError).toBeNull();
    expect(state?.lastSyncAt).not.toBeNull();
    expect(pb.log.filter((l) => l === 'POST /api/batch')).toHaveLength(1);
  });

  it('a push names the version it was edited on', async () => {
    const { db, clock } = setup();
    const { deps, pb, userId } = server();
    await createDayLogRepo(db).put(day('2026-12-19', 79));
    await signIn(db, deps, login);
    await syncNow(db, deps);
    const first = pb.rowsOf(userId)[0];
    expect([first?.baseUpdatedAt, first?.baseDeviceId]).toEqual([0, '']);
    clock.now += 60_000;
    await createDayLogRepo(db).put(day('2026-12-19', 78));
    await syncNow(db, deps);
    const second = pb.rowsOf(userId)[0];
    expect([second?.baseUpdatedAt, second?.baseDeviceId]).toEqual([first?.updatedAt, 'dev-a']);
    expect(second?.updatedAt).toBe(clock.now);
  });

  it('pulls records another device pushed', async () => {
    const { db } = setup();
    const { deps, pb, userId } = server();
    pb.putRow({
      id: await recordId(userId, 'dayLogs', '2026-12-17'),
      owner: userId,
      tbl: 'dayLogs',
      key: '2026-12-17',
      data: day('2026-12-17', 81),
      updatedAt: Date.UTC(2026, 11, 17),
      deviceId: 'dev-b',
      deleted: false,
    });
    await signIn(db, deps, login);
    expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pulled: 1 });
    expect((await db.dayLogs.get('2026-12-17'))?.weightKg.value).toBe(81);
    expect(await db.outbox.count()).toBe(0);
  });

  it('pages through many records; the overlap re-pull changes nothing', async () => {
    const { db } = setup();
    const { deps, pb, userId } = server();
    for (let d = 1; d <= 7; d += 1) {
      const date = `2026-12-0${String(d)}`;
      pb.putRow({
        id: await recordId(userId, 'dayLogs', date),
        owner: userId,
        tbl: 'dayLogs',
        key: date,
        data: day(date, 80 + d / 10),
        updatedAt: 1_000 + d,
        deviceId: 'dev-b',
        deleted: false,
      });
    }
    await signIn(db, deps, login);
    const paged = { ...deps, pageSize: 3 };
    expect(await syncNow(db, paged)).toMatchObject({ status: 'ok', pulled: 7 });
    expect(pb.log.filter((l) => l === 'GET /api/collections/records/records')).toHaveLength(3);
    expect(await db.dayLogs.count()).toBe(7);
    const again = await syncNow(db, paged);
    expect(again).toMatchObject({ status: 'ok', pulled: 0, conflicts: 0 });
  });

  it('removes only outbox rows unchanged since the push began', async () => {
    const { db, clock } = setup();
    const { deps, pb } = server();
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-19', 80));
    await signIn(db, deps, login);
    pb.beforeAnswer = async (method, path) => {
      if (method === 'POST' && path === '/api/batch') {
        pb.beforeAnswer = null;
        clock.now += 60_000;
        await repo.put(day('2026-12-19', 79.5));
      }
    };
    await syncNow(db, deps);
    expect(await db.outbox.count()).toBe(1);
    await syncNow(db, deps);
    expect(await db.outbox.count()).toBe(0);
  });

  it('an expired token: "Sign in again"; local logging goes on, the outbox stays', async () => {
    const { db } = setup();
    const { deps, pb } = server();
    await signIn(db, deps, login);
    pb.expireTokens();
    await createDayLogRepo(db).put(day('2026-12-19'));
    expect(await syncNow(db, deps)).toEqual({ status: 'authExpired' });
    const state = await readSyncState(db);
    expect([state?.token, state?.lastError]).toEqual([null, SIGN_IN_AGAIN_TEXT]);
    await createDayLogRepo(db).put(day('2026-12-20'));
    expect(await db.outbox.count()).toBe(2);
  });

  it('server down: local writes unaffected, outbox kept, plain-words error', async () => {
    const { db } = setup();
    const { deps, pb } = server();
    await signIn(db, deps, login);
    pb.online = false;
    await createDayLogRepo(db).put(day('2026-12-19'));
    expect(await syncNow(db, deps)).toEqual({ status: 'offline', message: OFFLINE_TEXT });
    expect(await db.dayLogs.count()).toBe(1);
    expect(await db.outbox.count()).toBe(1);
    expect((await readSyncState(db))?.lastError).toBe(OFFLINE_TEXT);
    pb.online = true;
    expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pushed: 1 });
    expect((await readSyncState(db))?.lastError).toBeNull();
  });

  it('"too many requests": waits with backoff and goes on', async () => {
    const { db } = setup();
    const { deps, pb, waits } = server();
    await signIn(db, deps, login);
    await createDayLogRepo(db).put(day('2026-12-19'));
    pb.rateLimitNext = 3;
    expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pushed: 1 });
    expect(waits).toEqual([1_000, 2_000, 4_000]);
  });

  it('without the Batch API, pushes one record per request', async () => {
    const { db } = setup();
    const { deps, pb, userId } = server();
    pb.batchEnabled = false;
    await createDayLogRepo(db).putMany([day('2026-12-18'), day('2026-12-19')]);
    await signIn(db, deps, login);
    expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pushed: 2 });
    expect(pb.rowsOf(userId)).toHaveLength(2);
    // A second change goes as an update.
    await createDayLogRepo(db).put(day('2026-12-19', 77));
    await syncNow(db, deps);
    expect(pb.rowsOf(userId).find((r) => r.key === '2026-12-19')?.data).toEqual(day('2026-12-19', 77));
    expect(pb.log).toContain('PATCH /api/collections/records/records/' + (await recordId(userId, 'dayLogs', '2026-12-19')));
  });

  it('a batch larger than the server allows falls back to single requests', async () => {
    const { db } = setup();
    const { deps, pb, userId } = server();
    pb.batchMaxRequests = 2;
    await createDayLogRepo(db).putMany(['2026-12-15', '2026-12-16', '2026-12-17'].map((d) => day(d)));
    await signIn(db, deps, login);
    expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pushed: 3 });
    expect(pb.rowsOf(userId)).toHaveLength(3);
  });

  it('a push the server rejects as older: the server version is taken, ours kept as a conflict', async () => {
    const { db } = setup();
    const { deps, pb, userId } = server();
    await signIn(db, deps, login);
    await createDayLogRepo(db).putMany([day('2026-12-18'), day('2026-12-19', 80)]);
    // Another device pushes a newer version between our pull and our push.
    pb.beforeAnswer = async (method, path) => {
      if (method === 'POST' && path === '/api/batch') {
        pb.beforeAnswer = null;
        pb.putRow({
          id: await recordId(userId, 'dayLogs', '2026-12-19'),
          owner: userId,
          tbl: 'dayLogs',
          key: '2026-12-19',
          data: day('2026-12-19', 82),
          updatedAt: Date.UTC(2026, 11, 19, 9),
          deviceId: 'dev-b',
          deleted: false,
        });
      }
    };
    const outcome = await syncNow(db, deps);
    expect(outcome).toMatchObject({ status: 'ok', pushed: 1, conflicts: 1 });
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(82);
    const [c] = await db.syncConflicts.toArray();
    expect([c?.kept, (c?.local as DayLog).weightKg.value]).toEqual(['remote', 80]);
    expect(await db.outbox.count()).toBe(0);
    expect(pb.rowsOf(userId).map((r) => r.key).sort()).toEqual(['2026-12-18', '2026-12-19']);
  });

  describe('records this app cannot read (y-2)', () => {
    const row = async (userId: string, tbl: string, key: string, data: unknown, updatedAt = 5) => ({
      id: await recordId(userId, tbl, key),
      owner: userId,
      tbl,
      key,
      data,
      updatedAt,
      deviceId: 'dev-b',
      deleted: false,
    });
    const unreadKeys = async (db: PoeDb) => (await readSyncState(db))?.unread.map((r) => `${r.table}/${r.key}`).sort();

    it('stay listed after every further sync, and are pulled again after an app update', async () => {
      const { db } = setup();
      const { deps, pb, userId } = server();
      pb.putRow(await row(userId, 'foods', 'f1', { id: 'f1' }));
      pb.putRow(await row(userId, 'climbs', 'c1', { id: 'c1' }));
      await signIn(db, deps, login);
      expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', unread: 2, problems: [] });
      // The cursor moves on, so later syncs no longer receive the two.
      for (const date of ['2026-12-18', '2026-12-19']) {
        pb.putRow(await row(userId, 'dayLogs', date, day(date)));
        expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pulled: 1, unread: 2 });
      }
      expect(await unreadKeys(db)).toEqual(['climbs/c1', 'foods/f1']);
      const state = await readSyncState(db);
      expect([state?.lastError, state?.skippedAtSchema]).toEqual([null, DB_SCHEMA_VERSION]);

      // As if they were skipped by an older version of the app, which could not read the milk either.
      pb.putRow(await row(userId, 'foods', labelMilk.id, labelMilk));
      await db.syncState.update('sync', { skippedAtSchema: DB_SCHEMA_VERSION - 1 });
      pb.log.length = 0;
      await syncNow(db, deps);
      expect(pb.log.find((l) => l.startsWith('GET /api/collections/records/records'))).toBeDefined();
      expect(await unreadKeys(db)).toEqual(['climbs/c1', 'foods/f1']);
      expect((await readSyncState(db))?.skippedAtSchema).toBe(DB_SCHEMA_VERSION);
    });

    it('leave the list once they are written again in a readable way', async () => {
      const { db } = setup();
      const { deps, pb, userId } = server();
      pb.putRow(await row(userId, 'foods', labelMilk.id, { ...labelMilk, vitaminC: 3 }));
      await signIn(db, deps, login);
      expect(await syncNow(db, deps)).toMatchObject({ unread: 1 });
      pb.putRow(await row(userId, 'foods', labelMilk.id, labelMilk, 6));
      expect(await syncNow(db, deps)).toMatchObject({ unread: 0, pulled: 1 });
      expect(await readSyncState(db)).toMatchObject({ unread: [], skippedAtSchema: null });
    });

    it('leave the list when a restored server no longer has them', async () => {
      const { db } = setup();
      const { deps, pb, userId } = server();
      await signIn(db, deps, login);
      pb.putRow(await row(userId, 'climbs', 'c1', { id: 'c1' }));
      expect(await syncNow(db, deps)).toMatchObject({ unread: 1 });
      pb.restore([]);
      await resendAll(db);
      expect(await syncNow(db, deps)).toMatchObject({ unread: 0 });
      expect((await readSyncState(db))?.unread).toEqual([]);
    });

    it('a row without a readable table or key is listed too', async () => {
      const { db } = setup();
      const { deps, pb, userId } = server();
      pb.putRow({ ...(await row(userId, 'dayLogs', '2026-12-19', day('2026-12-19'))), updatedAt: -1 });
      await signIn(db, deps, login);
      expect(await syncNow(db, deps)).toMatchObject({ unread: 1, pulled: 0 });
    });

    it('a change here that waits for such a record stays queued, and goes once the app can read it', async () => {
      const { db } = setup();
      const { deps, pb, userId } = server();
      await signIn(db, deps, login);
      await createDayLogRepo(db).put(day('2026-12-19'));
      const newer = Date.UTC(2026, 11, 20);
      pb.putRow(await row(userId, 'dayLogs', '2026-12-19', { ...day('2026-12-19', 82), steps: 9000 }, newer));
      for (let i = 0; i < 2; i += 1) {
        expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pushed: 0, unread: 1, problems: [] });
        expect(await db.outbox.count()).toBe(1);
      }
      expect(await unreadKeys(db)).toEqual(['dayLogs/2026-12-19']);

      pb.putRow(await row(userId, 'dayLogs', '2026-12-19', day('2026-12-19', 82), newer + 1));
      expect(await syncNow(db, deps)).toMatchObject({ unread: 0, conflicts: 1 });
      expect(await db.outbox.count()).toBe(0);
      expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(82);
    });

    it('a newer change here replaces such a record on the server, so nothing is missing any more', async () => {
      const { db } = setup();
      const { deps, pb, userId } = server();
      await signIn(db, deps, login);
      pb.putRow(await row(userId, 'dayLogs', '2026-12-19', { ...day('2026-12-19', 82), steps: 9000 }));
      expect(await syncNow(db, deps)).toMatchObject({ unread: 1 });
      await createDayLogRepo(db).put(day('2026-12-19'));
      expect(await syncNow(db, deps)).toMatchObject({ pushed: 1, unread: 0 });
      expect((await readSyncState(db))?.unread).toEqual([]);
    });
  });

  it('pulls the food records an app from before food sync (schema 6) skipped', async () => {
    const { db } = setup();
    const { deps, pb, userId } = server();
    pb.putRow({
      id: await recordId(userId, 'foods', labelMilk.id),
      owner: userId,
      tbl: 'foods',
      key: labelMilk.id,
      data: labelMilk,
      updatedAt: 5,
      deviceId: 'dev-b',
      deleted: false,
    });
    await signIn(db, deps, login);
    await syncNow(db, deps);
    // As schema 6 left it: the cursor is past the food, which was not stored.
    await db.foods.clear();
    await db.syncMeta.clear();
    await db.outbox.clear();
    await db.syncState.update('sync', { skippedAtSchema: 6 });
    expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pulled: 1, problems: [] });
    expect(await db.foods.toArray()).toEqual([labelMilk]);
    expect((await readSyncState(db))?.skippedAtSchema).toBeNull();
  });

  it('leaves recipes alone while there are records it cannot read, and recomputes them after an app update (M3d Q57)', async () => {
    const { db } = setup();
    const { deps, pb, userId } = server();
    await signIn(db, deps, login);
    const put = async (data: { id: string }, updatedAt: number) => {
      const id = await recordId(userId, 'foods', data.id);
      pb.putRow({ id, owner: userId, tbl: 'foods', key: data.id, data, updatedAt, deviceId: 'dev-b', deleted: false });
    };
    await put(fdcOats, 1);
    await put(labelMilk, 1);
    await syncNow(db, deps);
    // A newer app changed the milk in a way this one cannot read, and computed
    // the porridge from it: its values do not fit the milk still here.
    const newerMilk = { ...labelMilk, vitaminC: 3 };
    await put(newerMilk, 2);
    await put(porridge, 2);
    for (let i = 0; i < 2; i += 1) {
      expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pushed: 0 });
      expect(await db.foods.bulkGet([labelMilk.id, porridge.id])).toEqual([labelMilk, porridge]);
    }

    await db.syncState.update('sync', { skippedAtSchema: DB_SCHEMA_VERSION - 1 });
    await put(labelMilk, 3); // readable now
    expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', pushed: 1, problems: [] });
    expect((await db.foods.get(porridge.id))?.nutrients.kcal).toBeCloseTo((379 * 0.8 + 47 * 2.5) / 3.6, 5);
  });

  it('runs one sync at a time', async () => {
    const { db } = setup();
    const { deps, pb } = server();
    await signIn(db, deps, login);
    pb.log.length = 0;
    const [a, b] = await Promise.all([syncNow(db, deps), syncNow(db, deps)]);
    expect(a).toBe(b);
    expect(pb.log.filter((l) => l.endsWith('/auth-refresh'))).toHaveLength(1);
  });

  it('prepareAccount queues tombstones too, so a new server learns about deletions', async () => {
    const { db } = setup();
    const repo = createDayLogRepo(db);
    await repo.put(day('2026-12-19'));
    await repo.delete('2026-12-19');
    await db.outbox.clear();
    expect(await prepareAccount(db)).toBe(1);
    expect((await db.outbox.toArray()).map((o) => o.key)).toEqual(['2026-12-19']);
  });

  it('resendAll queues every record on its own stamp, keeps waiting changes and pulls everything', async () => {
    const { db } = setup();
    const { deps } = server();
    const repo = createDayLogRepo(db);
    await repo.putMany([day('2026-12-18'), day('2026-12-19')]);
    await signIn(db, deps, login);
    await syncNow(db, deps);
    await syncNow(db, deps);
    expect((await readSyncState(db))?.pullCursor).not.toBeNull();
    await repo.put(day('2026-12-19', 77));
    const waiting = await db.outbox.toArray();
    expect(await resendAll(db)).toBe(2);
    const meta18 = await db.syncMeta.get(['dayLogs', '2026-12-18']);
    expect(await db.outbox.toArray()).toEqual([
      { table: 'dayLogs', key: '2026-12-18', updatedAt: meta18?.updatedAt, base: { updatedAt: meta18?.updatedAt, deviceId: 'dev-a' } },
      ...waiting,
    ]);
    expect((await readSyncState(db))?.pullCursor).toBeNull();
  });
});

// First sync of a device (D28, plan 2026-12-19-m3s-sync §4; §10 commit 5).
import type { PoeDb } from '../db.ts';
import {
  initialSyncState,
  OutboxItemSchema,
  SYNC_STATE_ID,
  SYNCED_TABLES,
  SyncMetaSchema,
  type SyncedTable,
} from '../schema/sync.ts';
import { SEED_EXERCISES } from '../seed/exercises.ts';
import { parseOrThrow } from '../validation.ts';
import { markSyncEngineTransaction } from './capture.ts';
import { isUntouchedSeed, type SyncedRecord } from './records.ts';

/**
 * Prepares a device's data for its first sync, in one transaction:
 * - every record without sync meta (written before schema v4; migrations are
 *   not captured) gets meta at clock 0 and an outbox row, so any real edit
 *   on any device beats it and two such records keep the server's copy;
 * - seeds captured at their wall-clock time (seeded after schema v4, before
 *   seeding wrote at clock 0) and still exactly as shipped go to clock 0 too,
 *   so a fresh device's seeds never beat an edit made on another device.
 * Returns the number of records set to clock 0. The sync client calls it
 * before the first pull (commit 7); once the device has pulled, it does
 * nothing, so it never lowers a real edit.
 */
export async function prepareFirstSync(db: PoeDb): Promise<number> {
  const scope = [db.dayLogs, db.settings, db.exercises, db.workouts, db.routines, db.syncMeta, db.outbox, db.syncState];
  return db.transaction('rw', scope, async (tx) => {
    markSyncEngineTransaction(tx);
    const stored = await db.syncState.get(SYNC_STATE_ID);
    if (stored !== undefined && stored.pullCursor !== null) return 0;
    const state = stored ?? initialSyncState(db.syncClock.newDeviceId());
    const deviceId = state.deviceId;
    let count = 0;

    for (const name of SYNCED_TABLES) {
      const keys = await db.table<SyncedRecord, string>(name).toCollection().primaryKeys();
      const metas = await db.syncMeta.bulkGet(keys.map((key): [SyncedTable, string] => [name, key]));
      const missing = keys.filter((_, i) => metas[i] === undefined);
      await db.syncMeta.bulkPut(
        missing.map((key) =>
          parseOrThrow(SyncMetaSchema, { table: name, key, updatedAt: 0, deviceId, deleted: false }, 'Sync meta'),
        ),
      );
      await db.outbox.bulkPut(
        missing.map((key) => parseOrThrow(OutboxItemSchema, { table: name, key, updatedAt: 0, base: null }, 'Outbox')),
      );
      count += missing.length;
    }

    for (const seed of SEED_EXERCISES) {
      const known = await db.syncMeta.get(['exercises', seed.id]);
      const row = await db.outbox.get(['exercises', seed.id]);
      if (known === undefined || row === undefined || known.deviceId !== deviceId || known.updatedAt === 0) continue;
      if (!isUntouchedSeed('exercises', seed.id, await db.exercises.get(seed.id))) continue;
      await db.syncMeta.put({ ...known, updatedAt: 0 });
      await db.outbox.put({ ...row, updatedAt: 0 });
      count += 1;
    }

    if (stored === undefined) await db.syncState.put(state);
    return count;
  });
}

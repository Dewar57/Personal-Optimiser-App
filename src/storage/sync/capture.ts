// Change capture for sync (D28, plan 2026-12-19-m3s-sync §2): a Dexie DBCore
// middleware, so no write path can forget it. Every write to a synced table
// also writes the record's sync meta and an outbox row, in the same
// transaction. Decisions (Kuba, 2026-12-20, commit 4):
// - writes are captured always, signed in to sync or not, so nothing written
//   while signed out is lost to sync;
// - the device id is made lazily by the first captured write.
// Commit 5 (Kuba, 2026-12-20): updatedAt is the hybrid clock, read and written
// in the sync state row in the same transaction; each outbox row keeps the
// server version its change replaced (`base`); seeding writes at clock 0.
import type {
  DBCore,
  DBCoreMutateRequest,
  DBCoreMutateResponse,
  DBCoreTable,
  DBCoreTransaction,
  Middleware,
  Transaction,
} from 'dexie';
import {
  initialSyncState,
  OutboxItemSchema,
  SYNC_STATE_ID,
  SYNCED_TABLES,
  SyncMetaSchema,
  SyncStateSchema,
  type OutboxItem,
  type SyncedTable,
  type SyncMeta,
} from '../schema/sync.ts';
import { parseOrThrow } from '../validation.ts';
import { nextClock, outboxBase } from './clock.ts';

export interface ChangeCaptureOptions {
  /** Wall clock, ms; the hybrid clock never goes below it. */
  now: () => number;
  /** A new device id (random UUID); called once per device. */
  newDeviceId: () => string;
}

/** Tables a captured write also writes; added to every read-write transaction on a synced table. */
const SIDE_TABLES = ['syncMeta', 'outbox', 'syncState'] as const;

export const isSyncedTable = (name: string): name is SyncedTable => (SYNCED_TABLES as readonly string[]).includes(name);

/** Transactions of the sync engine, keyed by their IndexedDB transaction; their writes are not captured. */
const syncEngineTransactions = new WeakSet<object>();

/**
 * Marks a transaction as the sync engine's own, so writes that apply remote
 * changes are not captured and pushed back (no echo). Call it first thing
 * inside the transaction's scope.
 */
export function markSyncEngineTransaction(tx: Transaction): void {
  syncEngineTransactions.add(tx.idbtrans);
}

/** Transactions whose writes are baseline data, the same on every device. */
const baselineTransactions = new WeakSet<object>();

/**
 * Marks a transaction that writes baseline data, the same on every device
 * (the seeded exercise library). Its writes are captured at clock 0, like
 * records from before a device's first sync: any real edit on any device
 * beats them, and two devices' copies merge without conflicts (plan §10,
 * commit 5). Call it first thing inside the transaction's scope.
 */
export function markBaselineTransaction(tx: Transaction): void {
  baselineTransactions.add(tx.idbtrans);
}

export function createChangeCapture(options: ChangeCaptureOptions): Middleware<DBCore> {
  return {
    stack: 'dbcore',
    name: 'SyncChangeCapture',
    // Above Dexie's own middlewares (levels -1 to 2), so the side-table writes
    // pass through its observability layer and live queries see them.
    level: 10,
    create: (down) => {
      const names = new Set(down.schema.tables.map((t) => t.name));
      // An older schema (migration tests seed one) has no sync tables: nothing to capture.
      if (!SIDE_TABLES.every((t) => names.has(t))) return {};
      const meta = down.table('syncMeta');
      const outbox = down.table('outbox');
      const state = down.table('syncState');
      // Writes of one transaction may run in parallel (restore clears every table
      // at once). Their side-table writes run one after another, so each reads
      // the sync state the previous one wrote: one device id per device, and a
      // strictly rising clock.
      const queues = new WeakMap<DBCoreTransaction, Promise<unknown>>();
      const serially = <T>(trans: DBCoreTransaction, step: () => Promise<T>): Promise<T> => {
        const before = queues.get(trans);
        const run = before === undefined ? step() : before.then(step);
        queues.set(trans, run);
        return run;
      };

      // No async/await below: Dexie's lower layers read its zone (PSD), which
      // survives `.then` on Dexie's promises but not a native await here.

      /** Device id and clock value of a local write; advances the stored clock. */
      const stamp = (trans: DBCoreTransaction): Promise<{ deviceId: string; updatedAt: number }> =>
        state.get({ trans, key: SYNC_STATE_ID }).then((stored: unknown) => {
          const current =
            stored === undefined
              ? initialSyncState(options.newDeviceId())
              : parseOrThrow(SyncStateSchema, stored, 'Sync state');
          if (baselineTransactions.has(trans)) {
            const result = { deviceId: current.deviceId, updatedAt: 0 };
            return stored === undefined
              ? mutateOrThrow(state, { type: 'put', trans, values: [current] }).then(() => result)
              : result;
          }
          const updatedAt = nextClock(options.now(), current.clock);
          return mutateOrThrow(state, {
            type: 'put',
            trans,
            values: [parseOrThrow(SyncStateSchema, { ...current, clock: updatedAt }, 'Sync state')],
          }).then(() => ({ deviceId: current.deviceId, updatedAt }));
        });

      const record = (
        trans: DBCoreTransaction,
        table: SyncedTable,
        keys: readonly unknown[],
        deleted: boolean,
      ): Promise<void> => {
        if (keys.length === 0) return Promise.resolve();
        const ids = keys.map((key) => [table, key]);
        return serially(trans, () =>
          stamp(trans).then(({ deviceId, updatedAt }) =>
            outbox.getMany({ trans, keys: ids }).then((rows: unknown[]) =>
              meta.getMany({ trans, keys: ids }).then((metaRows: unknown[]) => {
                const metas: SyncMeta[] = [];
                const items: OutboxItem[] = [];
                keys.forEach((key, i) => {
                  const row = rows[i] === undefined ? undefined : parseOrThrow(OutboxItemSchema, rows[i], `Outbox ${table}`);
                  const known = metaRows[i] === undefined ? undefined : parseOrThrow(SyncMetaSchema, metaRows[i], `Sync meta ${table}`);
                  const base = outboxBase(row, known);
                  metas.push(parseOrThrow(SyncMetaSchema, { table, key, updatedAt, deviceId, deleted }, `Sync meta ${table}`));
                  items.push(parseOrThrow(OutboxItemSchema, { table, key, updatedAt, base }, `Outbox ${table}`));
                });
                return mutateOrThrow(meta, { type: 'put', trans, values: metas }).then(() =>
                  mutateOrThrow(outbox, { type: 'put', trans, values: items }),
                );
              }),
            ),
          ),
        );
      };

      return {
        transaction: (stores, mode, txOptions) =>
          down.transaction(
            mode === 'readwrite' && stores.some(isSyncedTable) ? [...new Set([...stores, ...SIDE_TABLES])] : stores,
            mode,
            txOptions,
          ),
        table: (name) => {
          const table = down.table(name);
          if (!isSyncedTable(name)) return table;
          const mutate = (req: DBCoreMutateRequest): Promise<DBCoreMutateResponse> => {
            if (!isCaptured(req.trans)) return table.mutate(req);
            const trans = req.trans;
            const then = (res: DBCoreMutateResponse, keys: readonly unknown[], deleted: boolean) =>
              record(trans, name, keys, deleted).then(() => res);
            if (req.type === 'delete') {
              // Only records that existed get a tombstone; a delete of nothing leaves none.
              return table.getMany({ trans, keys: req.keys }).then((before) =>
                table.mutate(req).then((res) =>
                  then(res, req.keys.filter((_, i) => before[i] !== undefined && !(i in res.failures)), true),
                ),
              );
            }
            if (req.type === 'deleteRange') {
              // clear() and range deletes: read the keys before they go.
              return table
                .query({ trans, values: false, query: { index: table.schema.primaryKey, range: req.range } })
                .then(({ result: keys }) => table.mutate(req).then((res) => then(res, keys, true)));
            }
            return table
              .mutate(req)
              .then((res) => then(res, (res.results ?? []).filter((_, i) => !(i in res.failures)), false));
          };
          return { ...table, mutate } satisfies DBCoreTable;
        },
      };

      function isCaptured(trans: DBCoreTransaction): boolean {
        // Schema upgrades run in the versionchange transaction: migrated data
        // gets its meta on the first sync (updatedAt 0), not here.
        if ((trans as Partial<IDBTransaction>).mode === 'versionchange') return false;
        return !syncEngineTransactions.has(trans);
      }
    },
  };
}

function mutateOrThrow(table: DBCoreTable, req: DBCoreMutateRequest): Promise<void> {
  return table.mutate(req).then((res) => {
    if (res.numFailures > 0) throw Object.values(res.failures)[0] ?? new Error(`Write to ${table.name} failed`);
  });
}

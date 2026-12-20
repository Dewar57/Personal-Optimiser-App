// Change capture for sync (D28, plan 2026-12-19-m3s-sync §2): a Dexie DBCore
// middleware, so no write path can forget it. Every write to a synced table
// also writes the record's sync meta and an outbox row, in the same
// transaction. Decisions (Kuba, 2026-12-20, commit 4):
// - writes are captured always, signed in to sync or not, so nothing written
//   while signed out is lost to sync;
// - the device id is made lazily by the first captured write;
// - updatedAt comes from an injected wall clock until the hybrid clock
//   (commit 5) replaces `stamp` below.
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
  OutboxItemSchema,
  SYNC_STATE_ID,
  SYNCED_TABLES,
  SyncMetaSchema,
  SyncStateSchema,
  type OutboxItem,
  type SyncedTable,
  type SyncMeta,
  type SyncState,
} from '../schema/sync.ts';
import { parseOrThrow } from '../validation.ts';

export interface ChangeCaptureOptions {
  /** Wall clock, ms. */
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
      // at once); they share one device id lookup, so a new device gets one id.
      const deviceIds = new WeakMap<DBCoreTransaction, Promise<string>>();

      // No async/await below: Dexie's lower layers read its zone (PSD), which
      // survives `.then` on Dexie's promises but not a native await here.
      const deviceIdFor = (trans: DBCoreTransaction): Promise<string> => {
        const cached = deviceIds.get(trans);
        if (cached !== undefined) return cached;
        const id = state.get({ trans, key: SYNC_STATE_ID }).then((stored: unknown) => {
          if (stored !== undefined) return parseOrThrow(SyncStateSchema, stored, 'Sync state').deviceId;
          const created: SyncState = parseOrThrow(
            SyncStateSchema,
            {
              id: SYNC_STATE_ID,
              serverUrl: null,
              deviceId: options.newDeviceId(),
              token: null,
              pullCursor: null,
              lastSyncAt: null,
              lastError: null,
              clock: 0,
            },
            'Sync state',
          );
          return mutateOrThrow(state, { type: 'put', trans, values: [created] }).then(() => created.deviceId);
        });
        deviceIds.set(trans, id);
        return id;
      };

      /** The clock value of a local write. Commit 5: the hybrid clock. */
      const stamp = (): number => options.now();

      const record = (
        trans: DBCoreTransaction,
        table: SyncedTable,
        keys: readonly unknown[],
        deleted: boolean,
      ): Promise<void> => {
        if (keys.length === 0) return Promise.resolve();
        return deviceIdFor(trans).then((deviceId) => {
          const updatedAt = stamp();
          const metas: SyncMeta[] = [];
          const items: OutboxItem[] = [];
          for (const key of keys) {
            metas.push(parseOrThrow(SyncMetaSchema, { table, key, updatedAt, deviceId, deleted }, `Sync meta ${table}`));
            items.push(parseOrThrow(OutboxItemSchema, { table, key, updatedAt }, `Outbox ${table}`));
          }
          return mutateOrThrow(meta, { type: 'put', trans, values: metas }).then(() =>
            mutateOrThrow(outbox, { type: 'put', trans, values: items }),
          );
        });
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

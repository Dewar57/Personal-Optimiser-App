// Change capture for sync (plan `docs/plans/2026-12-19-m3s-sync.md` §2): a
// Dexie DBCore middleware, so no write path can forget it (repositories,
// imports, backup restore, seeding, update() and modify()). Every write to a
// synced table also writes the record's sync meta and an outbox row, in the
// same transaction: if the write rolls back, so do they.
import type {
  DBCore,
  DBCoreMutateRequest,
  DBCoreMutateResponse,
  DBCoreTable,
  DBCoreTransaction,
  Middleware,
  Transaction,
} from 'dexie';
import { isSyncedTable, SYNC_STATE_ID, type OutboxItem, type SyncedTable, type SyncMeta, type SyncState } from '../schema/sync.ts';
import { nextStamp, observeStamp } from './clock.ts';

/** Stores every capturing transaction needs besides the synced table. */
const SIDE_STORES = ['syncMeta', 'outbox', 'syncState'] as const;

/**
 * Who is writing. `local`: the owner's edit (the default). `seed`: built-in
 * defaults (the seeded exercise library), stamped 0 so any real edit on any
 * device beats them. `sync`: the sync engine applying remote data, which
 * writes its own meta and must not echo it back to the server. `recompute`:
 * a recipe computed again because a food changed (M3d Q57, Q62), queued like an
 * edit but stamped just after the version it corrects, not with the current
 * time: it is not the owner's edit, so one made on another device still wins.
 * The same goes for the new values of a database food imported again (M3d §5).
 */
export type WriteOrigin = 'local' | 'seed' | 'sync' | 'recompute';

const ORIGIN = Symbol('poe.writeOrigin');
type Marked = { [ORIGIN]?: WriteOrigin };

/** Marks a Dexie transaction's writes, from here on, as not the owner's edits. */
export function markTransaction(tx: Transaction, origin: Exclude<WriteOrigin, 'local'>): void {
  (tx.idbtrans as unknown as Marked)[ORIGIN] = origin;
}

/** Runs only `write` under `origin`: the transaction's other writes keep theirs. */
export async function writeAs(tx: Transaction, origin: WriteOrigin, write: () => PromiseLike<unknown>): Promise<void> {
  const marked = tx.idbtrans as unknown as Marked;
  const before = marked[ORIGIN] ?? 'local';
  marked[ORIGIN] = origin;
  try {
    await write();
  } finally {
    marked[ORIGIN] = before;
  }
}

function originOf(trans: DBCoreTransaction): WriteOrigin {
  return (trans as Marked)[ORIGIN] ?? 'local';
}

/** Schema upgrades are migrations, not edits: the first sync gives their records meta. */
function isUpgrade(trans: DBCoreTransaction): boolean {
  return (trans as Partial<IDBTransaction>).mode === 'versionchange';
}

export interface CaptureOptions {
  /** Wall clock, ms. */
  nowMs?: () => number;
  /** New device id, used once per device. */
  newDeviceId?: () => string;
}

/** A fresh sync state for a device that has none yet. */
export function initialSyncState(deviceId: string): SyncState {
  return {
    id: SYNC_STATE_ID,
    deviceId,
    serverUrl: null,
    userId: null,
    email: null,
    token: null,
    pullCursor: null,
    lastSyncAt: null,
    lastError: null,
    skippedAtSchema: null,
    unread: [],
    clock: 0,
  };
}

interface Change {
  key: string;
  deleted: boolean;
}

/** Synced tables have string keys (dates and ids). */
const stringKeys = (keys: readonly unknown[]): string[] => keys.filter((k) => typeof k === 'string');

export function createCaptureMiddleware({
  nowMs = () => Date.now(),
  newDeviceId = () => crypto.randomUUID(),
}: CaptureOptions = {}): Middleware<DBCore> {
  return {
    stack: 'dbcore',
    name: 'SyncCapture',
    // Above Dexie's own middlewares, so the meta and outbox writes go through
    // them too and live queries of the outbox update.
    level: 10,
    create(down) {
      const names = new Set(down.schema.tables.map((t) => t.name));
      // A database opened at a schema older than v4 (migration tests) has no side tables.
      if (!SIDE_STORES.every((s) => names.has(s))) return down;

      async function record(trans: DBCoreTransaction, table: SyncedTable, origin: WriteOrigin, changes: Change[]) {
        const stateTable = down.table('syncState');
        const metaTable = down.table('syncMeta');
        const outboxTable = down.table('outbox');
        const stored = (await stateTable.get({ trans, key: SYNC_STATE_ID })) as SyncState | undefined;
        const state = stored ?? initialSyncState(newDeviceId());
        const stamp = nextStamp(state.clock, nowMs());
        const keys = changes.map((c) => [table, c.key]);
        const known = (await metaTable.getMany({ trans, keys })) as (SyncMeta | undefined)[];
        const queued = (await outboxTable.getMany({ trans, keys })) as (OutboxItem | undefined)[];
        const stampFor = (before: SyncMeta | undefined): number => {
          if (origin === 'recompute') return (before?.updatedAt ?? 0) + 1;
          // A seed is stamped 0 only the first time this device sees the key.
          return origin === 'seed' && before === undefined ? 0 : stamp;
        };
        const metas: SyncMeta[] = changes.map((c, i) => ({
          table,
          key: c.key,
          updatedAt: stampFor(known[i]),
          deviceId: state.deviceId,
          deleted: c.deleted,
        }));
        const clock = metas.reduce((latest, m) => observeStamp(latest, m.updatedAt), state.clock);
        const outbox: OutboxItem[] = metas.map(({ key, updatedAt }, i) => {
          // The first unsent edit records the version it was made on; later ones keep it.
          const before = known[i];
          const base = queued[i] ? (queued[i].base ?? null) : before ? { updatedAt: before.updatedAt, deviceId: before.deviceId } : null;
          return { table, key, updatedAt, base };
        });
        await metaTable.mutate({ trans, type: 'put', values: metas });
        await outboxTable.mutate({ trans, type: 'put', values: outbox });
        if (clock !== state.clock || stored === undefined) {
          await stateTable.mutate({ trans, type: 'put', values: [{ ...state, clock }] });
        }
      }

      async function capture(name: SyncedTable, table: DBCoreTable, req: DBCoreMutateRequest): Promise<DBCoreMutateResponse> {
        const { trans } = req;
        const origin = originOf(trans);
        if (origin === 'sync' || isUpgrade(trans)) return table.mutate(req);

        // Deletes: only keys that exist become tombstones.
        let deletedKeys: unknown[] = [];
        if (req.type === 'deleteRange') {
          const found = await table.query({ trans, values: false, query: { index: table.schema.primaryKey, range: req.range } });
          deletedKeys = found.result;
        } else if (req.type === 'delete') {
          const found = await table.getMany({ trans, keys: req.keys });
          deletedKeys = req.keys.filter((_, i) => found[i] !== undefined);
        }

        const res = await table.mutate(req);

        let changes: Change[];
        if (req.type === 'add' || req.type === 'put') {
          const extract = table.schema.primaryKey.extractKey;
          const keys: unknown[] = res.results ?? req.keys ?? req.values.map((v): unknown => extract?.(v));
          const stored = keys.filter((_, i) => !(i in res.failures));
          changes = stringKeys(stored).map((key) => ({ key, deleted: false }));
        } else if (req.type === 'delete') {
          const failed = new Set(Object.keys(res.failures).map((i): unknown => req.keys[Number(i)]));
          changes = stringKeys(deletedKeys.filter((k) => !failed.has(k))).map((key) => ({ key, deleted: true }));
        } else {
          changes = res.numFailures > 0 ? [] : stringKeys(deletedKeys).map((key) => ({ key, deleted: true }));
        }
        if (changes.length > 0) await record(trans, name, origin, changes);
        return res;
      }

      return {
        ...down,
        transaction(stores, mode, options) {
          const writesSynced = mode === 'readwrite' && stores.some(isSyncedTable);
          return down.transaction(writesSynced ? [...new Set([...stores, ...SIDE_STORES])] : stores, mode, options);
        },
        table(name) {
          const table = down.table(name);
          if (!isSyncedTable(name)) return table;
          return {
            ...table,
            mutate: (req) => capture(name, table, req),
          };
        },
      };
    },
  };
}

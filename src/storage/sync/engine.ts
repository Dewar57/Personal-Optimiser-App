// The sync client (plan `docs/plans/2026-12-19-m3s-sync.md` §4): sign in,
// then on each sync refresh the token, pull (and apply) what changed on the
// server, compute the recipes again from the foods now here (M3d Q57), and
// push the outbox. Local logging never waits for it: every step
// works on IndexedDB first, and a failed sync leaves the outbox for the next.
import type { PoeDb } from '../db.ts';
import { DB_SCHEMA_VERSION } from '../migrations.ts';
import { SYNC_STATE_ID, SYNCED_TABLES, type OutboxItem, type SyncMeta, type SyncState, type UnreadRecord } from '../schema/sync.ts';
import { normalizeServerUrl } from './probe.ts';
import {
  authRefresh,
  authWithPassword,
  AuthError,
  defaultSleep,
  listRecords,
  OfflineError,
  pushBatch,
  pushOne,
  recordId,
  type ApiOptions,
  type PullFrom,
  type RecordBody,
  type ServerRecord,
} from './api.ts';
import { applyRemote, sortForApply, type ApplySummary, type RemoteRecord } from './apply.ts';
import { initialSyncState, markTransaction } from './capture.ts';
import { recomputeRecipes } from './recipes.ts';
import { syncedTable } from './records.ts';

export interface SyncDeps {
  fetchFn: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  /** New random id, for conflicts. */
  newId?: () => string;
  timeoutMs?: number;
  /** Records per pull page. */
  pageSize?: number;
  /** Records per push batch. */
  batchSize?: number;
}

export type SyncOutcome =
  /** `unread`: server records this app cannot read, from this sync or an earlier one. */
  | { status: 'ok'; pulled: number; pushed: number; conflicts: number; unread: number; problems: string[] }
  | { status: 'signedOut' }
  | { status: 'authExpired' }
  | { status: 'offline'; message: string }
  | { status: 'error'; message: string };

const PAGE_SIZE = 200;
const BATCH_SIZE = 20;
/** Pulls start this much before the cursor: rows can commit out of `updated` order. */
export const PULL_OVERLAP_MS = 5_000;

export const OFFLINE_TEXT = 'Server not reachable. Is Tailscale on and the Pi running?';
export const SIGN_IN_AGAIN_TEXT = 'Sign in again: the sign-in has expired.';

export const MADE_UP_TEXT =
  'This browser holds made-up data, so sync cannot be set up here: the made-up data would reach your server and every device. Restore a real backup first, or use another browser profile.';

const newRandomId = (): string => crypto.randomUUID();

export async function readSyncState(db: PoeDb): Promise<SyncState | null> {
  return (await db.syncState.get(SYNC_STATE_ID)) ?? null;
}

async function updateState(db: PoeDb, patch: Partial<Omit<SyncState, 'id'>>): Promise<void> {
  await db.syncState.update(SYNC_STATE_ID, patch);
}

/** The cursor moved back by the overlap, in the server's timestamp format. */
export function overlapStart(cursor: string): string | null {
  const ms = Date.parse(cursor.replace(' ', 'T'));
  if (Number.isNaN(ms)) return null;
  return new Date(ms - PULL_OVERLAP_MS).toISOString().replace('T', ' ');
}

/** A server row as a record to apply, or null if it is malformed. */
export function toRemote(row: ServerRecord): RemoteRecord | null {
  const ok =
    typeof row.tbl === 'string' &&
    typeof row.key === 'string' &&
    Number.isInteger(row.updatedAt) &&
    row.updatedAt >= 0 &&
    typeof row.deviceId === 'string' &&
    typeof row.deleted === 'boolean' &&
    Number.isInteger(row.baseUpdatedAt) &&
    row.baseUpdatedAt >= 0 &&
    typeof row.baseDeviceId === 'string';
  if (!ok) return null;
  return {
    table: row.tbl,
    key: row.key,
    data: row.deleted ? null : row.data,
    updatedAt: row.updatedAt,
    deviceId: row.deviceId,
    deleted: row.deleted,
    base: row.baseDeviceId === '' ? null : { updatedAt: row.baseUpdatedAt, deviceId: row.baseDeviceId },
  };
}

/**
 * Queues every record for the server, for a new account or server: records
 * from before sync get meta stamped 0 (any real edit anywhere beats them,
 * plan §4), and every record with meta, tombstones included, gets an outbox
 * row. Returns the number queued.
 */
export function prepareAccount(db: PoeDb): Promise<number> {
  return queueAll(db, 'fresh');
}

/**
 * After the server was restored from a backup, it lacks what changed since:
 * sends every record again and pulls everything. A re-sent version is no
 * new edit, so it carries its own stamp as base (no conflicts on the other
 * devices), and changes still waiting keep theirs.
 */
export async function resendAll(db: PoeDb): Promise<number> {
  const queued = await queueAll(db, 'resend');
  await updateState(db, { pullCursor: null });
  return queued;
}

async function queueAll(db: PoeDb, mode: 'fresh' | 'resend'): Promise<number> {
  const tables = [...SYNCED_TABLES.map((t) => syncedTable(db, t)), db.syncMeta, db.outbox, db.syncState];
  return db.transaction('rw', tables, async (tx) => {
    markTransaction(tx, 'sync');
    const state = (await db.syncState.get(SYNC_STATE_ID)) ?? initialSyncState(db.newDeviceId());
    await db.syncState.put(state);
    for (const table of SYNCED_TABLES) {
      const keys = await syncedTable(db, table).toCollection().primaryKeys();
      const metas = await db.syncMeta.bulkGet(keys.map((key) => [table, key] as [typeof table, string]));
      const missing: SyncMeta[] = keys
        .filter((_, i) => metas[i] === undefined)
        .map((key) => ({ table, key, updatedAt: 0, deviceId: state.deviceId, deleted: false }));
      await db.syncMeta.bulkPut(missing);
    }
    const all = await db.syncMeta.toArray();
    if (mode === 'fresh') {
      // Nothing from this server has been seen yet: every queued change is on no base.
      await db.outbox.bulkPut(all.map(({ table, key, updatedAt }) => ({ table, key, updatedAt, base: null })));
      return all.length;
    }
    const queued = await db.outbox.bulkGet(all.map(({ table, key }) => [table, key] as [typeof table, string]));
    const resend = all.filter((_, i) => queued[i] === undefined);
    await db.outbox.bulkPut(resend.map(({ table, key, updatedAt, deviceId }) => ({ table, key, updatedAt, base: { updatedAt, deviceId } })));
    return all.length;
  });
}

export type SignInResult = { ok: true; queued: number } | { ok: false; message: string };

/**
 * Signs in with email and password. Only the token is kept, never the
 * password. A different account or server than last time starts afresh:
 * pull everything, push everything. Refused while this device holds made-up
 * data (roadmap `x-19`).
 */
export async function signIn(
  db: PoeDb,
  deps: SyncDeps,
  input: { serverUrl: string; email: string; password: string },
): Promise<SignInResult> {
  const baseUrl = normalizeServerUrl(input.serverUrl);
  if (baseUrl === null) return { ok: false, message: 'Enter the server address, starting with https://.' };
  // Before the password goes out, and again below: a restore can run meanwhile.
  if ((await readSyncState(db))?.madeUp) return { ok: false, message: MADE_UP_TEXT };
  let session;
  try {
    session = await authWithPassword(apiOptions(deps, baseUrl, null), input.email.trim(), input.password);
  } catch (error) {
    return { ok: false, message: describeError(error) };
  }
  const { token, userId, email } = session;
  const fresh = await db.transaction('rw', db.syncState, async () => {
    const state = (await db.syncState.get(SYNC_STATE_ID)) ?? initialSyncState(db.newDeviceId());
    if (state.madeUp) return null;
    const same = state.serverUrl === baseUrl && state.userId === userId;
    await db.syncState.put({
      ...state,
      serverUrl: baseUrl,
      userId,
      email,
      token,
      lastError: null,
      ...(same ? {} : { pullCursor: null, lastSyncAt: null, skippedAtSchema: null, unread: [] }),
    });
    return !same;
  });
  if (fresh === null) return { ok: false, message: MADE_UP_TEXT };
  const queued = fresh ? await prepareAccount(db) : 0;
  return { ok: true, queued };
}

/** Forgets the token. Data, server address and sync progress stay. */
export async function signOut(db: PoeDb): Promise<void> {
  await updateState(db, { token: null });
}

function apiOptions(deps: SyncDeps, baseUrl: string, token: string | null): ApiOptions {
  return {
    fetchFn: deps.fetchFn,
    baseUrl,
    token,
    sleep: deps.sleep ?? defaultSleep,
    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
  };
}

function describeError(error: unknown): string {
  if (error instanceof OfflineError) return OFFLINE_TEXT;
  if (error instanceof AuthError) return error.message;
  return error instanceof Error ? error.message : String(error);
}

const running = new WeakMap<PoeDb, Promise<SyncOutcome>>();

/** One sync: refresh token, pull, recompute recipes, push. Only one runs at a time per database. */
export function syncNow(db: PoeDb, deps: SyncDeps): Promise<SyncOutcome> {
  const current = running.get(db);
  if (current) return current;
  const run = syncOnce(db, deps).finally(() => {
    running.delete(db);
  });
  running.set(db, run);
  return run;
}

async function syncOnce(db: PoeDb, deps: SyncDeps): Promise<SyncOutcome> {
  const state = await readSyncState(db);
  if (state?.serverUrl == null || state.userId === null || state.token === null) return { status: 'signedOut' };
  const opts = apiOptions(deps, state.serverUrl, state.token);
  const newId = deps.newId ?? newRandomId;
  try {
    const session = await authRefresh(opts);
    opts.token = session.token;
    await updateState(db, { token: session.token, email: session.email || state.email });

    const pulled = await pull(db, opts, state, deps.pageSize ?? PAGE_SIZE, newId);
    // With records it could not read, this app may hold outdated foods: it leaves
    // the recipes to the newer app, or the two would correct each other forever.
    const recipeProblems = pulled.unread.size === 0 ? await recomputeRecipes(db) : [];
    const pushed = await push(db, opts, state.userId, deps.batchSize ?? BATCH_SIZE, pulled.unread, newId);
    const problems = [...recipeProblems, ...pushed.problems];
    await updateState(db, {
      ...unreadState(pulled.unread),
      lastSyncAt: db.nowMs(),
      lastError: problems.length > 0 ? problems.join(' ') : null,
    });
    return {
      status: 'ok',
      pulled: pulled.applied,
      pushed: pushed.accepted,
      conflicts: pulled.conflicts + pushed.conflicts,
      unread: pulled.unread.size,
      problems,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      await updateState(db, { token: null, lastError: SIGN_IN_AGAIN_TEXT });
      return { status: 'authExpired' };
    }
    const message = describeError(error);
    await updateState(db, { lastError: message });
    return error instanceof OfflineError ? { status: 'offline', message } : { status: 'error', message };
  }
}

/** The server records this app cannot read, by their id on the server. */
type Unread = Map<string, UnreadRecord>;

/** What `syncState` keeps of them: an app with a newer schema pulls everything again. */
const unreadState = (unread: Unread): Pick<SyncState, 'unread' | 'skippedAtSchema'> => ({
  unread: [...unread.values()],
  skippedAtSchema: unread.size === 0 ? null : DB_SCHEMA_VERSION,
});

/** Applies server rows; those that cannot be read join `unread`, and those that can be read again leave it. */
async function applyRows(db: PoeDb, rows: readonly ServerRecord[], unread: Unread, newId: () => string): Promise<ApplySummary> {
  const text = (value: unknown): string => (typeof value === 'string' ? value : '');
  const skip = ({ id, tbl, key }: ServerRecord) => unread.set(id, { id, table: text(tbl), key: text(key) });
  const records: RemoteRecord[] = [];
  for (const row of rows) {
    const record = toRemote(row);
    if (record === null) {
      skip(row);
      continue;
    }
    unread.delete(row.id);
    records.push(record);
  }
  const summary = await applyRemote(db, records, { newId });
  const skipped = new Set(summary.skipped.map(({ table, key }) => `${table}/${key}`));
  for (const row of rows) if (skipped.has(`${row.tbl}/${row.key}`)) skip(row);
  return summary;
}

interface PullTotals {
  applied: number;
  conflicts: number;
  /** Skipped now or in an earlier sync. */
  unread: Unread;
}

async function pull(db: PoeDb, opts: ApiOptions, state: SyncState, pageSize: number, newId: () => string): Promise<PullTotals> {
  // An older app skipped records it could not read; this one may: pull all again.
  const isUpdated = state.skippedAtSchema !== null && state.skippedAtSchema < DB_SCHEMA_VERSION;
  let cursor = isUpdated ? null : state.pullCursor;
  if (isUpdated) await updateState(db, { pullCursor: null, skippedAtSchema: null, unread: [] });
  // Pulling everything finds the unreadable ones again, and forgets those the server no longer has.
  const unread: Unread = new Map(cursor === null ? [] : state.unread.map((r) => [r.id, r]));
  const totals: PullTotals = { applied: 0, conflicts: 0, unread };
  const since = cursor === null ? null : overlapStart(cursor);
  let from: PullFrom = since === null ? { kind: 'all' } : { kind: 'since', updated: since };
  for (;;) {
    const rows = await listRecords(opts, from, pageSize);
    const last = rows.at(-1);
    if (last === undefined) break;
    const summary = await applyRows(db, rows, unread, newId);
    totals.applied += summary.applied;
    totals.conflicts += summary.conflicts;
    if (cursor === null || last.updated > cursor) cursor = last.updated;
    await updateState(db, { pullCursor: cursor, ...unreadState(unread) });
    if (rows.length < pageSize) break;
    from = { kind: 'after', updated: last.updated, id: last.id };
  }
  return totals;
}

interface PushItem {
  row: OutboxItem;
  body: RecordBody;
}

interface PushTotals {
  accepted: number;
  conflicts: number;
  problems: string[];
}

/** Reads the outbox rows' records as they are now, ready to send. */
async function readItems(db: PoeDb, owner: string, rows: readonly OutboxItem[]): Promise<PushItem[]> {
  const tables = [...SYNCED_TABLES.map((t) => syncedTable(db, t)), db.syncMeta, db.outbox];
  const read = await db.transaction('rw', tables, async () => {
    const out: { row: OutboxItem; meta: SyncMeta; data: object | null }[] = [];
    for (const row of rows) {
      const meta = await db.syncMeta.get([row.table, row.key]);
      const queued = await db.outbox.get([row.table, row.key]);
      if (queued === undefined) continue;
      if (meta === undefined) {
        // Nothing to send without meta; the row is left over.
        await db.outbox.delete([row.table, row.key]);
        continue;
      }
      const data = meta.deleted ? null : ((await syncedTable(db, row.table).get(row.key)) ?? null);
      out.push({ row: { ...queued, updatedAt: meta.updatedAt }, meta, data });
    }
    return out;
  });
  const items: PushItem[] = [];
  for (const { row, meta, data } of read) {
    items.push({
      row,
      body: {
        id: await recordId(owner, row.table, row.key),
        owner,
        tbl: row.table,
        key: row.key,
        data,
        updatedAt: meta.updatedAt,
        deviceId: meta.deviceId,
        deleted: data === null,
        baseUpdatedAt: row.base?.updatedAt ?? 0,
        baseDeviceId: row.base?.deviceId ?? '',
      },
    });
  }
  return items;
}

/** The server has these versions: drop their outbox rows unless changed since (plan §4). */
async function settle(db: PoeDb, items: readonly PushItem[]): Promise<void> {
  await db.transaction('rw', db.outbox, async () => {
    for (const { row } of items) {
      const current = await db.outbox.get([row.table, row.key]);
      if (current?.updatedAt === row.updatedAt) await db.outbox.delete([row.table, row.key]);
    }
  });
}

async function push(
  db: PoeDb,
  opts: ApiOptions,
  owner: string,
  batchSize: number,
  unread: Unread,
  newId: () => string,
): Promise<PushTotals> {
  const totals: PushTotals = { accepted: 0, conflicts: 0, problems: [] };
  // Table order, so references reach the server (and the other devices) first.
  const rows = sortForApply(await db.outbox.toArray());
  let batches = true;

  const accepted = async (items: readonly PushItem[]) => {
    await settle(db, items);
    totals.accepted += items.length;
    // The server now has our version, which this app can read.
    for (const { body } of items) unread.delete(body.id);
  };
  const single = async (item: PushItem) => {
    const result = await pushOne(opts, item.body);
    if (result.kind === 'accepted') {
      await accepted([item]);
      return;
    }
    if (result.kind === 'stale') {
      // The server keeps a newer version: take it, and keep ours as a conflict.
      // One this app cannot read leaves ours waiting until the app is updated.
      totals.conflicts += (await applyRows(db, [result.server], unread, newId)).conflicts;
      return;
    }
    totals.problems.push(`The server refused ${item.row.table} ${item.row.key} (${result.message}); it stays queued here.`);
  };

  for (let i = 0; i < rows.length; i += batchSize) {
    let pending = await readItems(db, owner, rows.slice(i, i + batchSize));
    while (pending.length > 0) {
      if (!batches) {
        for (const item of pending) await single(item);
        break;
      }
      const result = await pushBatch(
        opts,
        pending.map((p) => p.body),
      );
      if (result.kind === 'accepted') {
        await accepted(pending);
        break;
      }
      if (result.kind === 'unavailable') {
        batches = false;
        continue;
      }
      // A batch is all or nothing: the failed ones go one by one, the rest again as a batch.
      const failed = new Set(result.indexes);
      for (const index of failed) {
        const item = pending[index];
        if (item !== undefined) await single(item);
      }
      pending = pending.filter((_, index) => !failed.has(index));
    }
  }
  return totals;
}

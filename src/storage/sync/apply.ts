// Applying records pulled from the sync server (plan
// `docs/plans/2026-12-19-m3s-sync.md` §4). Record-level last-write-wins on
// the hybrid clock; the losing side of a conflict is kept in `syncConflicts`,
// never dropped silently. One Dexie transaction per page, tables in reference
// order, so a page is applied whole or not at all. Re-applying a page is a
// no-op, so pulls may overlap.
import type { PoeDb } from '../db.ts';
import { differOnlyInValues } from '../recipeUpdate.ts';
import { exerciseNameKey } from '../repos/exerciseRepo.ts';
import type { Food } from '../schema/food.ts';
import type { Exercise } from '../schema/strength.ts';
import type { Supplement } from '../schema/supplement.ts';
import {
  isSyncedTable,
  SYNC_STATE_ID,
  SYNCED_TABLES,
  type SyncConflict,
  type SyncedTable,
  type SyncMeta,
  type SyncState,
} from '../schema/sync.ts';
import { SEED_EXERCISES } from '../seed/exercises.ts';
import { initialSyncState, markTransaction } from './capture.ts';
import { compareStamps, nextStamp, observeStamp, type Stamp } from './clock.ts';
import { checkRecord, sameRecord, syncedTable } from './records.ts';

/** A record as the server holds it. `table` may be one this app does not know. */
export interface RemoteRecord {
  table: string;
  key: string;
  /** The record; null when deleted. */
  data: unknown;
  updatedAt: number;
  deviceId: string;
  deleted: boolean;
  /** The version the writer edited; null for a new record (or a first sync). */
  base: Stamp | null;
}

export interface SkippedRecord {
  table: string;
  key: string;
  reason: string;
}

export interface ApplySummary {
  /** Remote versions written here. */
  applied: number;
  /** Remote versions older than the local one (the local one is pushed). */
  keptLocal: number;
  /** Conflicts stored for Settings → Sync. */
  conflicts: number;
  /** Records this app cannot read (e.g. made by a newer app version). */
  skipped: SkippedRecord[];
}

export interface ApplyContext {
  /** New random id, for conflicts. */
  newId: () => string;
}

const MAX_NAME_LENGTH = 80;
/** Position in `SYNCED_TABLES`, unknown tables last; a recipe comes half a step after the foods it is made of. */
function order({ table, data }: { table: string; data?: unknown }): number {
  if (!isSyncedTable(table)) return SYNCED_TABLES.length;
  const isRecipe = table === 'foods' && (data as { kind?: unknown } | null | undefined)?.kind === 'recipe';
  return SYNCED_TABLES.indexOf(table) + (isRecipe ? 0.5 : 0);
}

/** Fixed ids of seeded and imported foods, the same on every device (M3d plan §2, M3g plan §4.2). */
const FIXED_FOOD_ID = /^(fdc|ndb|drink)-/;

/**
 * A seed exactly as shipped: losing it loses nothing. Exercises are compared
 * with the seed library. A food with a fixed id is as shipped while its stamp
 * is 0: no app version could edit foods before their changes were captured,
 * so every edit has a real stamp.
 */
function isPristineSeed(table: SyncedTable, record: unknown, updatedAt: number): boolean {
  if (record === null || typeof record !== 'object') return false;
  const id = (record as { id?: unknown }).id;
  if (table === 'foods') return updatedAt === 0 && typeof id === 'string' && FIXED_FOOD_ID.test(id);
  if (table !== 'exercises') return false;
  const seed = SEED_EXERCISES.find((s) => s.id === id);
  return seed !== undefined && sameRecord(seed, record);
}

const sameStamp = (a: Stamp, b: Stamp): boolean => a.updatedAt === b.updatedAt && a.deviceId === b.deviceId;

/** The writer of a version edited on `base` had seen `local` (or a later one). */
const hadSeen = (base: Stamp | null, local: Stamp): boolean =>
  base !== null && (sameStamp(base, local) || compareStamps(base, local) > 0);

/** `Name (2)`, `Name (3)`, … the first one not taken. */
export function freeName(name: string, taken: ReadonlySet<string>): string {
  for (let i = 2; ; i += 1) {
    const suffix = ` (${String(i)})`;
    const candidate = `${name.slice(0, MAX_NAME_LENGTH - suffix.length).trimEnd()}${suffix}`;
    if (!taken.has(exerciseNameKey(candidate))) return candidate;
  }
}

/** Records in table order (`SYNCED_TABLES`, unknown tables last), foods before recipes, else stable within a table. */
export function sortForApply<T extends { table: string; data?: unknown }>(records: readonly T[]): T[] {
  return records
    .map((r, i) => ({ r, i }))
    .sort((a, b) => order(a.r) - order(b.r) || a.i - b.i)
    .map(({ r }) => r);
}

export async function applyRemote(db: PoeDb, records: readonly RemoteRecord[], ctx: ApplyContext): Promise<ApplySummary> {
  const sorted = sortForApply(records);
  const tables = [
    ...SYNCED_TABLES.map((t) => syncedTable(db, t)),
    db.drafts,
    db.syncMeta,
    db.outbox,
    db.syncState,
    db.syncConflicts,
  ];
  return db.transaction('rw', tables, async (tx) => {
    markTransaction(tx, 'sync');
    const summary: ApplySummary = { applied: 0, keptLocal: 0, conflicts: 0, skipped: [] };
    const state: SyncState = (await db.syncState.get(SYNC_STATE_ID)) ?? initialSyncState(db.newDeviceId());
    let clock = state.clock;
    const own = (): Stamp => {
      clock = nextStamp(clock, db.nowMs());
      return { updatedAt: clock, deviceId: state.deviceId };
    };

    const conflict = async (c: Omit<SyncConflict, 'id' | 'detectedAt' | 'resolvedAt'>) => {
      await db.syncConflicts.put({ id: ctx.newId(), ...c, detectedAt: db.nowMs(), resolvedAt: null });
      summary.conflicts += 1;
    };

    /**
     * Whether `kept` replacing `lost` drops an edit, which then goes to the
     * conflict list. Not one: a seed as shipped, and a recipe that differs only
     * in the values computed from its foods, which are computed again after the
     * pull (M3d Q57).
     */
    const dropsEdit = async (table: SyncedTable, lost: object | null, lostUpdatedAt: number, kept: object | null): Promise<boolean> => {
      if (sameRecord(lost, kept) || isPristineSeed(table, lost, lostUpdatedAt)) return false;
      if (table !== 'foods' || lost === null || kept === null) return true;
      return !(await differOnlyInValues(db, lost as Food, kept as Food));
    };

    /**
     * Writes a record (null deletes it) with its meta. `queue` null: the
     * server has this version, so the outbox row goes. Otherwise it is a
     * local edit made on top of `queue.base`, to push.
     */
    const write = async (table: SyncedTable, key: string, data: object | null, stamp: Stamp, queue: { base: Stamp } | null) => {
      const store = syncedTable(db, table);
      if (data === null) await store.delete(key);
      else await store.put(data);
      const meta: SyncMeta = { table, key, updatedAt: stamp.updatedAt, deviceId: stamp.deviceId, deleted: data === null };
      await db.syncMeta.put(meta);
      if (queue === null) await db.outbox.delete([table, key]);
      else await db.outbox.put({ table, key, updatedAt: stamp.updatedAt, base: queue.base });
    };
    const stampOf = (r: Stamp): Stamp => ({ updatedAt: r.updatedAt, deviceId: r.deviceId });

    interface Winner {
      table: SyncedTable;
      key: string;
      data: object | null;
      remote: RemoteRecord;
      local: object | null;
      /** Stamp of the local version. */
      localUpdatedAt: number;
      /** The local version was made without seeing this remote one, or this one without seeing it. */
      concurrent: boolean;
    }

    /** The remote version wins: write it; keep the local one if it held concurrent changes. */
    const accept = async ({ table, key, data, remote, local, localUpdatedAt, concurrent }: Winner) => {
      if (concurrent && (await dropsEdit(table, local, localUpdatedAt, data))) {
        await conflict({ table, key, local, remote: data, kept: 'remote', reason: 'concurrentEdit' });
      }
      await write(table, key, data, remote, null);
      summary.applied += 1;
    };

    /**
     * A record deleted elsewhere but still used here is archived instead, so
     * the rule "in use → archive only" holds across devices (M3s plan §4,
     * M3d and M3g plans §2). The archiving is a local edit, to push.
     */
    const archiveInstead = async ({ table, key, local, remote }: Winner) => {
      await write(table, key, { ...(local as Exercise | Food | Supplement), archived: true }, own(), { base: stampOf(remote) });
      await conflict({ table, key, local, remote: null, kept: 'local', reason: 'referencedDelete' });
    };

    const exerciseDeletes: Winner[] = [];
    const foodDeletes: Winner[] = [];
    const supplementDeletes: Winner[] = [];
    /** Tables whose records others use: a delete is decided after the records that may use it are in (below). */
    const deletesOf: Partial<Record<SyncedTable, Winner[]>> = {
      exercises: exerciseDeletes,
      foods: foodDeletes,
      supplements: supplementDeletes,
    };
    /** Exercises written from remote in this page, with their remote stamps. */
    const writtenExercises = new Map<string, Stamp>();

    for (const remote of sorted) {
      clock = observeStamp(clock, remote.updatedAt);
      const { table, key } = remote;
      if (!isSyncedTable(table)) {
        summary.skipped.push({ table, key, reason: 'unknown table (made by a newer app?)' });
        continue;
      }
      let data: object | null = null;
      if (!remote.deleted) {
        const checked = checkRecord(table, key, remote.data);
        if (!checked.ok) {
          summary.skipped.push({ table, key, reason: checked.reason });
          continue;
        }
        data = checked.value;
      }
      const meta = await db.syncMeta.get([table, key]);
      const local = (await syncedTable(db, table).get(key)) ?? null;
      const outboxRow = await db.outbox.get([table, key]);
      // A record without meta predates sync here: stamp 0, not yet on the server.
      const localStamp: Stamp | null = meta ?? (local === null ? null : { updatedAt: 0, deviceId: state.deviceId });
      const base = outboxRow?.base ?? null;
      // A row queued again after a server restore (base = its own stamp) is no edit.
      const resend = base !== null && meta !== undefined && sameStamp(base, meta);
      const pending = (outboxRow !== undefined && !resend) || (meta === undefined && local !== null);
      // An unsent edit is concurrent with every remote version but the one it was made on.
      const concurrent = pending && !(base !== null && sameStamp(base, remote));

      if (localStamp === null) {
        await write(table, key, data, remote, null);
        summary.applied += 1;
        if (table === 'exercises' && data !== null) writtenExercises.set(key, stampOf(remote));
        continue;
      }
      const cmp = compareStamps(remote, localStamp);
      if (cmp < 0) {
        // The local edit is newer and will be pushed. If it was made without
        // seeing this version, that version loses: keep it as a conflict.
        summary.keptLocal += 1;
        if (concurrent) {
          if (await dropsEdit(table, data, remote.updatedAt, local)) {
            await conflict({ table, key, local, remote: data, kept: 'local', reason: 'concurrentEdit' });
          }
          // Seen now: pulling the same version again is no new conflict.
          if (outboxRow !== undefined) await db.outbox.put({ ...outboxRow, base: stampOf(remote) });
        }
        continue;
      }
      if (cmp === 0 && remote.deviceId === localStamp.deviceId) {
        // The same write, seen again (overlap window, or our own push). The
        // server has exactly this version, so nothing is left to send.
        if (outboxRow?.updatedAt === remote.updatedAt) await db.outbox.delete([table, key]);
        continue;
      }
      // Remote is newer, or both are pre-sync data (0): the server copy stays.
      // A local version already on the server whose replacement was written
      // without seeing it (two pushes raced) is kept as a conflict too.
      const overwritten = !pending && meta !== undefined && !hadSeen(remote.base, meta);
      const winner: Winner = {
        table,
        key,
        data,
        remote,
        local,
        localUpdatedAt: localStamp.updatedAt,
        concurrent: concurrent || overwritten,
      };
      const deletes = deletesOf[table];
      if (deletes !== undefined && data === null && local !== null) {
        deletes.push(winner);
        continue;
      }
      await accept(winner);
      if (table === 'exercises' && data !== null) writtenExercises.set(key, stampOf(remote));
    }

    for (const winner of exerciseDeletes) {
      const { key } = winner;
      const uses = (e: { exerciseId: string }) => e.exerciseId === key;
      const used =
        (await db.workouts.filter((w) => w.entries.some(uses)).count()) > 0 ||
        (await db.routines.filter((r) => r.items.some(uses)).count()) > 0 ||
        (await db.drafts.filter((d) => d.entries.some(uses)).count()) > 0;
      await (used ? archiveInstead(winner) : accept(winner));
    }

    for (const winner of supplementDeletes) {
      const used = (await db.supplementEntries.where('supplementId').equals(winner.key).count()) > 0;
      await (used ? archiveInstead(winner) : accept(winner));
    }

    // Foods are used by entries and by recipes. A recipe deleted in this page
    // frees its ingredients, so go on until no more can be deleted.
    if (foodDeletes.length > 0) {
      const logged = new Set<string>();
      for (const { key } of foodDeletes) {
        if ((await db.foodEntries.where('foodId').equals(key).count()) > 0) logged.add(key);
      }
      const ingredients = new Map<string, string[]>();
      await db.foods.each((f) => {
        if (f.recipe !== undefined) ingredients.set(f.id, f.recipe.ingredients.map((i) => i.foodId));
      });
      let waiting = foodDeletes;
      for (;;) {
        const inRecipes = new Set([...ingredients.values()].flat());
        const isUsed = ({ key }: Winner) => logged.has(key) || inRecipes.has(key);
        const unused = waiting.filter((w) => !isUsed(w));
        if (unused.length === 0) break;
        for (const winner of unused) {
          await accept(winner);
          ingredients.delete(winner.key);
        }
        waiting = waiting.filter(isUsed);
      }
      for (const winner of waiting) await archiveInstead(winner);
    }

    // Names stay unique: an incoming exercise whose name is taken here is
    // renamed "Name (2)"; both are kept (plan §4). The rename is a local edit,
    // so it reaches the server and the other devices.
    if (writtenExercises.size > 0) {
      const all = await db.exercises.toArray();
      const taken = new Set(all.map((e) => exerciseNameKey(e.name)));
      // Incoming ones in id order, so every device renames the same ones.
      for (const [id, received] of [...writtenExercises].sort(([a], [b]) => (a < b ? -1 : 1))) {
        const incoming = all.find((e) => e.id === id);
        if (incoming === undefined) continue;
        const nameKey = exerciseNameKey(incoming.name);
        const holder = all.find(
          (e) => e.id !== id && exerciseNameKey(e.name) === nameKey && (!writtenExercises.has(e.id) || e.id < id),
        );
        if (holder === undefined) continue;
        const original = { ...incoming };
        const renamed: Exercise = { ...incoming, name: freeName(incoming.name, taken) };
        taken.add(exerciseNameKey(renamed.name));
        incoming.name = renamed.name;
        await write('exercises', id, renamed, own(), { base: received });
        await conflict({ table: 'exercises', key: id, local: { ...holder }, remote: original, kept: 'local', reason: 'nameClash' });
      }
    }

    await db.syncState.put({ ...state, clock });
    return summary;
  });
}

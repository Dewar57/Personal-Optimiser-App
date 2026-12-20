// Applying a page of remote records (D28, plan 2026-12-19-m3s-sync §4; rules
// decided by Kuba on 2026-12-20, plan §10 commit 5). One Dexie transaction per
// page, marked as the sync engine's, so nothing applied here is captured and
// pushed back; the few local changes apply makes itself (a rename after a name
// clash, an archive instead of a delete) are stamped and queued for push here.
//
// Per record, against the local meta and outbox row:
// - not pending locally: a newer remote version is written, an older or equal
//   one has been seen and is ignored (the pull overlap re-delivers records);
// - pending, same data: no conflict, the server's version is adopted;
// - pending, remote wins (newer, or both at clock 0: the server copy stays):
//   remote is written, the local version goes to the conflict list, unless it
//   is a seed exactly as shipped;
// - pending, local wins: local stays and is pushed later; the remote version
//   goes to the conflict list unless this device wrote it or had already seen
//   it (the outbox row's base).
// In every conflict the record left in its table is the winner.
import type { PoeDb } from '../db.ts';
import { exerciseNameKey } from '../repos/exerciseRepo.ts';
import { DRAFT_ID, ExerciseSchema, type Exercise } from '../schema/strength.ts';
import {
  initialSyncState,
  OutboxItemSchema,
  RemoteRecordSchema,
  SYNC_STATE_ID,
  SyncConflictSchema,
  SyncMetaSchema,
  SyncStateSchema,
  type SyncConflict,
  type SyncedTable,
  type SyncState,
  type SyncVersion,
} from '../schema/sync.ts';
import { parseOrThrow, toIssues } from '../validation.ts';
import { isSyncedTable, markSyncEngineTransaction } from './capture.ts';
import { compareVersions, nextClock, observeClock, outboxBase, versionOf } from './clock.ts';
import { DELETE_ORDER, isUntouchedSeed, parseRecord, PUT_ORDER, sameData, type SyncedRecord } from './records.ts';

export interface ApplyOptions {
  /** Id of a new conflict (random UUID). */
  newId?: () => string;
}

export interface SkippedRecord {
  table: string;
  key: string;
  message: string;
}

export interface ApplyResult {
  /** Remote records written on this device: a put or a delete. */
  applied: number;
  /** Conflicts stored by this page. */
  conflicts: SyncConflict[];
  /** Records not applied (invalid data, or a table this app version lacks); the sync client reports them. */
  skipped: SkippedRecord[];
}

interface Incoming {
  table: SyncedTable;
  key: string;
  version: SyncVersion;
  /** The validated record; null when deleted. */
  record: SyncedRecord | null;
}

const NAME_MAX = 80;

/**
 * Applies one page of remote records, all or nothing, and raises the hybrid
 * clock to every remote clock in it. Idempotent: applying a page again changes
 * nothing. Puts go in table order settings → exercises → routines → workouts
 * → dayLogs, so references resolve; deletes go in the reverse order.
 */
export async function applyRemotePage(
  db: PoeDb,
  page: readonly unknown[],
  options: ApplyOptions = {},
): Promise<ApplyResult> {
  const newId = options.newId ?? (() => crypto.randomUUID());
  const { incoming, skipped, maxClock } = validatePage(page);
  const rank = (r: Incoming) =>
    r.record === null ? PUT_ORDER.length + DELETE_ORDER.indexOf(r.table) : PUT_ORDER.indexOf(r.table);
  const ordered = incoming.map((r, i) => ({ r, i })).sort((a, b) => rank(a.r) - rank(b.r) || a.i - b.i);

  const scope = [
    db.settings,
    db.exercises,
    db.routines,
    db.workouts,
    db.dayLogs,
    db.drafts,
    db.syncMeta,
    db.outbox,
    db.syncConflicts,
    db.syncState,
  ];
  return db.transaction('rw', scope, async (tx) => {
    markSyncEngineTransaction(tx);
    const stored = await db.syncState.get(SYNC_STATE_ID);
    const state: SyncState =
      stored === undefined ? initialSyncState(db.syncClock.newDeviceId()) : parseOrThrow(SyncStateSchema, stored, 'Sync state');
    // Seen first, so a local change made below is stamped above every remote one.
    state.clock = observeClock(state.clock, maxClock);
    const own = state.deviceId;
    const conflicts: SyncConflict[] = [];
    let applied = 0;

    const table = (name: SyncedTable) => db.table<SyncedRecord, string>(name);

    const putMeta = (r: Incoming) =>
      db.syncMeta.put(
        parseOrThrow(SyncMetaSchema, { table: r.table, key: r.key, ...r.version, deleted: r.record === null }, 'Sync meta'),
      );

    const addConflict = async (
      name: SyncedTable,
      key: string,
      local: unknown,
      remote: unknown,
      reason: SyncConflict['reason'],
    ) => {
      const conflict = parseOrThrow(
        SyncConflictSchema,
        { id: newId(), table: name, key, local: local ?? null, remote: remote ?? null, resolvedAt: null, reason },
        'Sync conflict',
      );
      await db.syncConflicts.add(conflict);
      conflicts.push(conflict);
    };

    /** A change apply makes on this device: stamped by the hybrid clock and queued for push, like a captured write. */
    const stampLocal = async (name: SyncedTable, key: string) => {
      const updatedAt = nextClock(db.syncClock.now(), state.clock);
      state.clock = updatedAt;
      const base = outboxBase(await db.outbox.get([name, key]), await db.syncMeta.get([name, key]));
      await db.syncMeta.put(
        parseOrThrow(SyncMetaSchema, { table: name, key, updatedAt, deviceId: own, deleted: false }, 'Sync meta'),
      );
      await db.outbox.put(parseOrThrow(OutboxItemSchema, { table: name, key, updatedAt, base }, 'Outbox'));
    };

    /** Used by a workout, a routine or the workout in progress on this device. */
    const inUse = async (exerciseId: string): Promise<boolean> => {
      const uses = (list: readonly { exerciseId: string }[]) => list.some((e) => e.exerciseId === exerciseId);
      if ((await db.workouts.filter((w) => uses(w.entries)).count()) > 0) return true;
      if ((await db.routines.filter((r) => uses(r.items)).count()) > 0) return true;
      const draft = await db.drafts.get(DRAFT_ID);
      return draft !== undefined && uses(draft.entries);
    };

    /**
     * An incoming exercise whose name another exercise has (case-insensitive):
     * both are kept and the later write of the two is renamed "Name (2)", on
     * whichever device sees the clash first; the rename is pushed, so every
     * device ends with the same names.
     */
    const putExercise = async (r: Incoming, incoming: Exercise) => {
      const all = await db.exercises.toArray();
      const nameKey = exerciseNameKey(incoming.name);
      const clash = all.find((e) => e.id !== incoming.id && exerciseNameKey(e.name) === nameKey);
      if (clash === undefined) {
        await db.exercises.put(incoming);
        await putMeta(r);
        return;
      }
      const clashMeta = await db.syncMeta.get(['exercises', clash.id]);
      const order = compareVersions(r.version, clashMeta === undefined ? { updatedAt: 0, deviceId: own } : versionOf(clashMeta));
      const taken = new Set(all.filter((e) => e.id !== incoming.id).map((e) => exerciseNameKey(e.name)));
      if (order > 0 || (order === 0 && incoming.id > clash.id)) {
        await db.exercises.put(parseOrThrow(ExerciseSchema, { ...incoming, name: freeName(incoming.name, taken) }, 'Exercise'));
        await putMeta(r);
        await stampLocal('exercises', incoming.id);
      } else {
        await db.exercises.put(parseOrThrow(ExerciseSchema, { ...clash, name: freeName(clash.name, taken) }, 'Exercise'));
        await stampLocal('exercises', clash.id);
        await db.exercises.put(incoming);
        await putMeta(r);
      }
      await addConflict('exercises', incoming.id, clash, incoming, 'nameClash');
    };

    /** Writes the remote version; an exercise still in use is archived instead of deleted. */
    const writeRemote = async (r: Incoming, local: SyncedRecord | undefined): Promise<'applied' | 'archived'> => {
      if (r.record === null) {
        if (r.table === 'exercises' && local !== undefined && (await inUse(r.key))) {
          await db.exercises.put(parseOrThrow(ExerciseSchema, { ...local, archived: true }, 'Exercise'));
          await putMeta(r);
          await stampLocal('exercises', r.key);
          await addConflict('exercises', r.key, local, null, 'referencedDelete');
          return 'archived';
        }
        await table(r.table).delete(r.key);
        await putMeta(r);
      } else if (r.table === 'exercises') {
        await putExercise(r, parseOrThrow(ExerciseSchema, r.record, 'Exercise'));
      } else {
        await table(r.table).put(r.record);
        await putMeta(r);
      }
      applied += 1;
      return 'applied';
    };

    for (const { r } of ordered) {
      const known = await db.syncMeta.get([r.table, r.key]);
      const row = await db.outbox.get([r.table, r.key]);
      const local = await table(r.table).get(r.key);
      if (known === undefined && local === undefined) {
        await writeRemote(r, undefined);
        continue;
      }
      // A record without meta is from before schema v4, not yet prepared for
      // sync: a pending change at clock 0, which any remote version beats.
      const localVersion = known === undefined ? { updatedAt: 0, deviceId: own } : versionOf(known);
      const pending = row !== undefined || known === undefined;
      const order = compareVersions(r.version, localVersion);
      if (!pending) {
        if (order > 0) await writeRemote(r, local);
        continue;
      }
      if (sameData(local, r.record)) {
        await putMeta(r);
        if (row !== undefined) await db.outbox.delete([r.table, r.key]);
        continue;
      }
      const bothAtZero = r.version.updatedAt === 0 && localVersion.updatedAt === 0;
      if (order > 0 || (bothAtZero && r.version.deviceId !== localVersion.deviceId)) {
        if (row !== undefined) await db.outbox.delete([r.table, r.key]);
        const outcome = await writeRemote(r, local);
        if (outcome === 'applied' && !isUntouchedSeed(r.table, r.key, local)) {
          await addConflict(r.table, r.key, local, r.record, 'concurrentEdit');
        }
        continue;
      }
      if (order === 0) continue; // the same write
      const base = row?.base ?? null;
      if (r.version.deviceId === own || (base !== null && compareVersions(r.version, base) <= 0)) continue;
      await addConflict(r.table, r.key, local, r.record, 'concurrentEdit');
      if (row !== undefined) await db.outbox.put({ ...row, base: versionOf(r.version) });
    }

    await db.syncState.put(parseOrThrow(SyncStateSchema, state, 'Sync state'));
    return { applied, conflicts, skipped };
  });
}

function validatePage(page: readonly unknown[]): { incoming: Incoming[]; skipped: SkippedRecord[]; maxClock: number } {
  const incoming: Incoming[] = [];
  const skipped: SkippedRecord[] = [];
  let maxClock = 0;
  for (const raw of page) {
    const envelope = RemoteRecordSchema.safeParse(raw);
    if (!envelope.success) {
      const field = (name: string): string => {
        const value: unknown = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>)[name] : undefined;
        return typeof value === 'string' ? value : '?';
      };
      const message = toIssues(envelope.error).map((i) => `${i.path || '(root)'}: ${i.message}`).join('; ');
      skipped.push({ table: field('table'), key: field('key'), message });
      continue;
    }
    const { table, key, data, updatedAt, deviceId, deleted } = envelope.data;
    maxClock = Math.max(maxClock, updatedAt);
    if (!isSyncedTable(table)) {
      skipped.push({ table, key, message: 'unknown table; made by a newer app version?' });
      continue;
    }
    const version = { updatedAt, deviceId };
    if (deleted) {
      incoming.push({ table, key, version, record: null });
      continue;
    }
    const parsed = parseRecord(table, key, data);
    if (parsed.ok) incoming.push({ table, key, version, record: parsed.record });
    else skipped.push({ table, key, message: parsed.message });
  }
  return { incoming, skipped, maxClock };
}

/** The first "Name (n)", n ≥ 2, that no other exercise has; shortened to fit the name limit. */
function freeName(name: string, taken: ReadonlySet<string>): string {
  for (let n = 2; ; n += 1) {
    const suffix = ` (${n})`;
    const candidate = `${name.slice(0, NAME_MAX - suffix.length).trimEnd()}${suffix}`;
    if (!taken.has(exerciseNameKey(candidate))) return candidate;
  }
}

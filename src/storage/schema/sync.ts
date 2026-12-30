// Sync side tables (M3s, spec D28, plan `docs/plans/2026-12-19-m3s-sync.md`
// §2). They hold metadata only: the domain records and their schemas do not
// change. Device-local: never synced, and in a JSON backup only the open
// conflicts, because the losing version exists nowhere else (roadmap `y-5`).
import { z } from 'zod';

/**
 * Tables whose records are synced, in apply order: a record's references
 * (exercise ids in routines and workouts, food ids in food entries, supplement
 * ids in supplement entries) resolve before the record itself. New tables need a Dexie version bump: an app
 * without them skips their records and pulls them again only once its schema
 * version is higher (`SyncState.skippedAtSchema`).
 * Not synced: `drafts` (device-local, M3c Q5) and the sync tables.
 */
export const SYNCED_TABLES = [
  'settings',
  'exercises',
  'routines',
  'workouts',
  'dayLogs',
  'foods',
  'foodEntries',
  'foodDays',
  'energyGoals',
  'bodyMeasurements',
  'supplements',
  'supplementEntries',
] as const;
export type SyncedTable = (typeof SYNCED_TABLES)[number];

export const SyncedTableSchema = z.enum(SYNCED_TABLES);
export const isSyncedTable = (name: string): name is SyncedTable => (SYNCED_TABLES as readonly string[]).includes(name);

/** A record's primary key: a date for day logs, food days, goals and measurements, an id for the rest. */
const RecordKeySchema = z.string().min(1).max(64);
/** Hybrid clock value, ms; 0 marks data that existed before sync (plan §4). */
const UpdatedAtSchema = z.number().int().min(0);
const DeviceIdSchema = z.string().min(1).max(64);

/** One row per synced record ever seen, deleted ones included (tombstones). */
export const SyncMetaSchema = z.strictObject({
  table: SyncedTableSchema,
  key: RecordKeySchema,
  updatedAt: UpdatedAtSchema,
  /** Device of the write that produced this version. */
  deviceId: DeviceIdSchema,
  deleted: z.boolean(),
});
export type SyncMeta = z.infer<typeof SyncMetaSchema>;

/** A version of a record: when (hybrid clock) and on which device it was written. */
export const StampSchema = z.strictObject({ updatedAt: UpdatedAtSchema, deviceId: DeviceIdSchema });

/** A local change the server has not accepted yet; at most one per record. */
export const OutboxItemSchema = z.strictObject({
  table: SyncedTableSchema,
  key: RecordKeySchema,
  updatedAt: UpdatedAtSchema,
  /**
   * The version this change was made on: the record's stamp before the first
   * unsent edit (null for a new record). A remote version other than this one
   * is a concurrent edit, and whichever side loses becomes a conflict.
   */
  base: StampSchema.nullable(),
});
export type OutboxItem = z.infer<typeof OutboxItemSchema>;

export const CONFLICT_REASONS = ['concurrentEdit', 'nameClash', 'referencedDelete'] as const;
export type ConflictReason = (typeof CONFLICT_REASONS)[number];

/**
 * The losing side of a conflict, kept so nothing is dropped silently.
 * `local` and `remote` are whole records as they were; null means deleted.
 */
export const SyncConflictSchema = z.strictObject({
  id: z.string().min(1).max(64),
  table: SyncedTableSchema,
  key: RecordKeySchema,
  local: z.unknown().nullable(),
  remote: z.unknown().nullable(),
  /** Which side was applied: the other one is the copy kept here. */
  kept: z.enum(['local', 'remote']),
  reason: z.enum(CONFLICT_REASONS),
  detectedAt: z.number().int().min(0),
  resolvedAt: z.number().int().min(0).nullable(),
});
export type SyncConflict = z.infer<typeof SyncConflictSchema>;

/**
 * A server record this app cannot read, usually made by a newer app version.
 * It stays on the server; `table` and `key` are '' when even those cannot be read.
 */
export const UnreadRecordSchema = z.strictObject({
  /** The record's id on the server. */
  id: z.string(),
  table: z.string(),
  key: z.string(),
});
export type UnreadRecord = z.infer<typeof UnreadRecordSchema>;

export const SYNC_STATE_ID = 'sync';

/** Device-local sync settings and progress; one row. */
export const SyncStateSchema = z.strictObject({
  id: z.literal(SYNC_STATE_ID),
  /** Random UUID, made once per device. */
  deviceId: DeviceIdSchema,
  serverUrl: z.string().max(300).nullable(),
  /** The account signed in: its id owns the server records. */
  userId: z.string().max(64).nullable(),
  email: z.string().max(300).nullable(),
  /** PocketBase auth token; the password is never stored. */
  token: z.string().max(4000).nullable(),
  /** Server `updated` of the last pulled record; null before the first pull. */
  pullCursor: z.string().max(40).nullable(),
  /** Last successful sync, epoch ms. */
  lastSyncAt: z.number().int().min(0).nullable(),
  /** Last problem, in plain words; null after a clean sync. */
  lastError: z.string().max(1000).nullable(),
  /**
   * Schema version of the app that skipped remote records it could not read
   * (made by a newer app). Once this app is newer, it pulls everything again.
   */
  skippedAtSchema: z.number().int().min(1).nullable(),
  /** The records skipped and still not readable (roadmap `y-2`); empty when `skippedAtSchema` is null. */
  unread: z.array(UnreadRecordSchema),
  /** Highest updatedAt seen here or remotely (hybrid clock). */
  clock: z.number().int().min(0),
  /** This device holds restored made-up data (roadmap `x-19`), so it cannot be set up for sync; absent otherwise. */
  madeUp: z.literal(true).optional(),
});
export type SyncState = z.infer<typeof SyncStateSchema>;

// Sync side tables (D28, plan 2026-12-19-m3s-sync §2). Sync metadata lives
// here, not in the domain records, so the domain schemas, backups and engines
// stay unchanged. None of these tables is synced or backed up.
import { z } from 'zod';

/** Tables whose records sync. Drafts are device-local (M3c Q5). */
export const SYNCED_TABLES = ['dayLogs', 'settings', 'exercises', 'workouts', 'routines'] as const;
export const SyncedTableSchema = z.enum(SYNCED_TABLES);
export type SyncedTable = z.infer<typeof SyncedTableSchema>;

/**
 * Primary key of a synced record: a day log's date, a settings id or a record
 * id. Record ids are lowercase, but settings ids are not ('hevyNames'), so
 * letters of either case are allowed.
 */
export const SyncKeySchema = z.string().regex(/^[A-Za-z0-9-]{1,64}$/, 'expected a record key');

/** Random UUID, made once per device. */
export const DeviceIdSchema = z.uuid();

/** Hybrid clock value, ms; 0 marks a record that existed before its first sync. */
export const ClockMsSchema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);

/**
 * A write's place in the last-write-wins order: compared by `updatedAt`, then
 * by `deviceId` (src/storage/sync/clock.ts).
 */
export const SyncVersionSchema = z.strictObject({
  updatedAt: ClockMsSchema,
  deviceId: DeviceIdSchema,
});
export type SyncVersion = z.infer<typeof SyncVersionSchema>;

/** One row per synced record ever seen, keyed by [table+key]. */
export const SyncMetaSchema = z.strictObject({
  table: SyncedTableSchema,
  key: SyncKeySchema,
  updatedAt: ClockMsSchema,
  /** Device of the winning write. */
  deviceId: DeviceIdSchema,
  /** Tombstone; kept forever (rows are tiny). */
  deleted: z.boolean(),
});
export type SyncMeta = z.infer<typeof SyncMetaSchema>;

/** A local change not yet accepted by the server; one per record. */
export const OutboxItemSchema = z.strictObject({
  table: SyncedTableSchema,
  key: SyncKeySchema,
  updatedAt: ClockMsSchema,
  /**
   * The server version this change replaced: the record's meta when the change
   * began, kept through further local edits; null when the server had none.
   * Apply uses it to tell a record it has already seen from a concurrent edit
   * (plan §10, commit 5). Optional: rows captured before commit 5 have none,
   * which means null, as nothing had synced yet.
   */
  base: SyncVersionSchema.nullable().optional(),
});
export type OutboxItem = z.infer<typeof OutboxItemSchema>;

export const CONFLICT_REASONS = ['concurrentEdit', 'nameClash', 'referencedDelete'] as const;

/**
 * The losing side of a conflict; nothing is dropped silently. `local` and
 * `remote` are the whole records, null when that side deleted it.
 */
export const SyncConflictSchema = z.strictObject({
  id: z.uuid(),
  table: SyncedTableSchema,
  key: SyncKeySchema,
  local: z.unknown(),
  remote: z.unknown(),
  /** ms; null while open. Null is not indexed, so list open conflicts with a filter. */
  resolvedAt: ClockMsSchema.nullable(),
  reason: z.enum(CONFLICT_REASONS),
});
export type SyncConflict = z.infer<typeof SyncConflictSchema>;

/**
 * A record as the server holds it (plan §3), mapped to client names by the
 * sync client. `table` is any string, so a table of a newer app version can be
 * reported and skipped; `data` is validated by the table's own schema on apply.
 */
export const RemoteRecordSchema = z.strictObject({
  table: z.string().min(1).max(64),
  key: SyncKeySchema,
  /** The whole record; null (or ignored) when deleted. */
  data: z.unknown(),
  updatedAt: ClockMsSchema,
  deviceId: DeviceIdSchema,
  deleted: z.boolean(),
});
export type RemoteRecord = z.infer<typeof RemoteRecordSchema>;

export const SYNC_STATE_ID = 'sync';

/** Device-local sync settings and progress; one row, id 'sync'. */
export const SyncStateSchema = z.strictObject({
  id: z.literal(SYNC_STATE_ID),
  serverUrl: z.url({ protocol: /^https?$/ }).nullable(),
  deviceId: DeviceIdSchema,
  /** PocketBase auth token; the password is never stored. */
  token: z.string().min(1).nullable(),
  /** Server `updated` of the last pulled record. */
  pullCursor: z.string().min(1).nullable(),
  lastSyncAt: ClockMsSchema.nullable(),
  lastError: z.string().nullable(),
  /** Highest updatedAt seen, for the hybrid clock. */
  clock: ClockMsSchema,
});
export type SyncState = z.infer<typeof SyncStateSchema>;

/** The sync state of a device that has not synced: a new device id, clock 0, everything else empty. */
export function initialSyncState(deviceId: string): SyncState {
  return SyncStateSchema.parse({
    id: SYNC_STATE_ID,
    serverUrl: null,
    deviceId,
    token: null,
    pullCursor: null,
    lastSyncAt: null,
    lastError: null,
    clock: 0,
  });
}

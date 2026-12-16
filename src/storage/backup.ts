// JSON backup: export, validate, restore (spec §3 Data, D4). A backup is a
// snapshot, so restore replaces everything. Backups contain personal health
// data: never commit them (spec §11; .gitignore covers backup*.json).
import type { PoeDb } from './db.ts';
import { DB_SCHEMA_VERSION } from './migrations.ts';
import { splitLegacyStrength } from './legacyStrength.ts';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  BackupSchema,
  BackupV1Schema,
  BackupV2Schema,
  type Backup,
  type BackupV1,
  type BackupV2,
} from './schema/backup.ts';
import { parseOrThrow, ValidationError } from './validation.ts';

export async function createBackup(db: PoeDb, now: Date): Promise<Backup> {
  return db.transaction('r', [db.dayLogs, db.settings, db.exercises, db.workouts, db.routines], async () => ({
    format: BACKUP_FORMAT,
    backupVersion: BACKUP_VERSION,
    dbSchemaVersion: DB_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    tables: {
      dayLogs: await db.dayLogs.orderBy('date').toArray(),
      settings: await db.settings.orderBy('id').toArray(),
      exercises: await db.exercises.orderBy('id').toArray(),
      workouts: await db.workouts.orderBy('id').toArray(),
      routines: await db.routines.orderBy('id').toArray(),
    },
  }));
}

export async function exportBackup(db: PoeDb, now: Date): Promise<string> {
  return `${JSON.stringify(await createBackup(db, now), null, 2)}\n`;
}

/** Parses and validates a backup file; throws ValidationError, never writes. */
export function parseBackup(text: string): Backup {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ValidationError('Backup', [{ path: '', message: 'not valid JSON' }]);
  }
  const field = (key: string): unknown =>
    typeof json === 'object' && json !== null && key in json ? (json as Record<string, unknown>)[key] : null;
  const dbVersion = field('dbSchemaVersion');
  const backupVersion = field('backupVersion');
  if (
    (typeof dbVersion === 'number' && dbVersion > DB_SCHEMA_VERSION) ||
    (typeof backupVersion === 'number' && backupVersion > BACKUP_VERSION)
  ) {
    throw new ValidationError('Backup', [
      {
        path: 'dbSchemaVersion',
        message: `made by a newer app (schema ${String(dbVersion)}, this app has ${DB_SCHEMA_VERSION}); update the app first`,
      },
    ]);
  }
  if (backupVersion === 1) return upgradeV1(parseOrThrow(BackupV1Schema, json, 'Backup'));
  if (backupVersion === 2) return upgradeV2(parseOrThrow(BackupV2Schema, json, 'Backup'));
  return parseOrThrow(BackupSchema, json, 'Backup');
}

/** Version 1 → current: DayLog.strength moves into exercises and workouts. */
function upgradeV1(v1: BackupV1): Backup {
  const split = splitLegacyStrength(v1.tables.dayLogs, [], () => crypto.randomUUID());
  return parseOrThrow(
    BackupSchema,
    {
      format: BACKUP_FORMAT,
      backupVersion: BACKUP_VERSION,
      dbSchemaVersion: DB_SCHEMA_VERSION,
      exportedAt: v1.exportedAt,
      tables: {
        dayLogs: split.dayLogs,
        settings: v1.tables.settings,
        exercises: split.exercises,
        workouts: split.workouts,
        routines: [],
      },
    },
    'Backup',
  );
}

/** Version 2 → current: no routines or strength settings yet. */
function upgradeV2(v2: BackupV2): Backup {
  return parseOrThrow(
    BackupSchema,
    {
      format: BACKUP_FORMAT,
      backupVersion: BACKUP_VERSION,
      dbSchemaVersion: DB_SCHEMA_VERSION,
      exportedAt: v2.exportedAt,
      tables: { ...v2.tables, routines: [] },
    },
    'Backup',
  );
}

/**
 * Replaces all data with the backup, in one transaction. A workout in progress
 * is discarded too: it may name exercises the backup does not have.
 */
export async function restoreBackup(db: PoeDb, backup: Backup): Promise<void> {
  const valid = parseOrThrow(BackupSchema, backup, 'Backup');
  await db.transaction('rw', [db.dayLogs, db.settings, db.exercises, db.workouts, db.routines, db.drafts], async () => {
    await Promise.all([
      db.drafts.clear(),
      db.dayLogs.clear(),
      db.settings.clear(),
      db.exercises.clear(),
      db.workouts.clear(),
      db.routines.clear(),
    ]);
    await db.dayLogs.bulkPut(valid.tables.dayLogs);
    await db.settings.bulkPut(valid.tables.settings);
    await db.exercises.bulkPut(valid.tables.exercises);
    await db.workouts.bulkPut(valid.tables.workouts);
    await db.routines.bulkPut(valid.tables.routines);
  });
}

/** `backup-YYYY-MM-DD.json`, matched by .gitignore. */
export function backupFileName(now: Date): string {
  return `backup-${now.toISOString().slice(0, 10)}.json`;
}

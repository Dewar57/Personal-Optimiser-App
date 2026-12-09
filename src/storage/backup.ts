// JSON backup: export, validate, restore (spec §3 Data, D4). A backup is a
// snapshot, so restore replaces everything. Backups contain personal health
// data: never commit them (spec §11; .gitignore covers backup*.json).
import type { PoeDb } from './db.ts';
import { DB_SCHEMA_VERSION } from './migrations.ts';
import { BACKUP_FORMAT, BACKUP_VERSION, BackupSchema, type Backup } from './schema/backup.ts';
import { parseOrThrow, ValidationError } from './validation.ts';

export async function createBackup(db: PoeDb, now: Date): Promise<Backup> {
  return db.transaction('r', db.dayLogs, db.settings, async () => ({
    format: BACKUP_FORMAT,
    backupVersion: BACKUP_VERSION,
    dbSchemaVersion: DB_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    tables: {
      dayLogs: await db.dayLogs.orderBy('date').toArray(),
      settings: await db.settings.orderBy('id').toArray(),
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
  const version = typeof json === 'object' && json !== null && 'dbSchemaVersion' in json ? json.dbSchemaVersion : null;
  if (typeof version === 'number' && version > DB_SCHEMA_VERSION) {
    throw new ValidationError('Backup', [
      {
        path: 'dbSchemaVersion',
        message: `made by a newer app (schema ${version}, this app has ${DB_SCHEMA_VERSION}); update the app first`,
      },
    ]);
  }
  const backup = parseOrThrow(BackupSchema, json, 'Backup');
  if (backup.dbSchemaVersion < DB_SCHEMA_VERSION) {
    // No older schema exists yet; data migrations for backups come with v2.
    throw new ValidationError('Backup', [
      { path: 'dbSchemaVersion', message: `schema ${backup.dbSchemaVersion} cannot be restored yet` },
    ]);
  }
  return backup;
}

/** Replaces all data with the backup, in one transaction. */
export async function restoreBackup(db: PoeDb, backup: Backup): Promise<void> {
  const valid = parseOrThrow(BackupSchema, backup, 'Backup');
  await db.transaction('rw', db.dayLogs, db.settings, async () => {
    await db.dayLogs.clear();
    await db.settings.clear();
    await db.dayLogs.bulkPut(valid.tables.dayLogs);
    await db.settings.bulkPut(valid.tables.settings);
  });
}

/** `backup-YYYY-MM-DD.json`, matched by .gitignore. */
export function backupFileName(now: Date): string {
  return `backup-${now.toISOString().slice(0, 10)}.json`;
}

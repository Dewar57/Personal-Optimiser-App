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
  BackupV3Schema,
  type Backup,
  type BackupV1,
  type BackupV2,
  type BackupV3,
} from './schema/backup.ts';
import { isStarterFoodId, type Food } from './schema/food.ts';
import { upgradeLibrary } from './seed/foodsV11.ts';
import { parseOrThrow, ValidationError } from './validation.ts';

/** Tables a backup holds, in restore order. */
const backupTables = (db: PoeDb) => [
  db.dayLogs,
  db.settings,
  db.exercises,
  db.workouts,
  db.routines,
  db.foods,
  db.foodEntries,
  db.foodDays,
];

/** Ids of the starter foods deleted here. */
async function deletedStarterFoods(db: PoeDb): Promise<string[]> {
  const metas = await db.syncMeta.where('[table+key]').between(['foods', 'fdc-'], ['foods', 'fdc-\uffff']).toArray();
  return metas.filter((m) => m.deleted && isStarterFoodId(m.key)).map((m) => m.key);
}

export async function createBackup(db: PoeDb, now: Date): Promise<Backup> {
  return db.transaction('r', [...backupTables(db), db.syncMeta], async () => ({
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
      // All foods, seeded `fdc-…` ones too (M3d Q17).
      foods: await db.foods.orderBy('id').toArray(),
      foodEntries: await db.foodEntries.orderBy('id').toArray(),
      foodDays: await db.foodDays.orderBy('date').toArray(),
    },
    deletedStarterFoods: await deletedStarterFoods(db),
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
  if (backupVersion === 3) return upgradeV3(parseOrThrow(BackupV3Schema, json, 'Backup'));
  return parseOrThrow(BackupSchema, json, 'Backup');
}

/** Empty food tables for a backup made before M3d. */
const NO_FOOD = { foods: [], foodEntries: [], foodDays: [] } as const;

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
        ...NO_FOOD,
      },
    },
    'Backup',
  );
}

/** Version 2 → current: no routines, strength settings or food yet. */
function upgradeV2(v2: BackupV2): Backup {
  return parseOrThrow(
    BackupSchema,
    {
      format: BACKUP_FORMAT,
      backupVersion: BACKUP_VERSION,
      dbSchemaVersion: DB_SCHEMA_VERSION,
      exportedAt: v2.exportedAt,
      tables: { ...v2.tables, routines: [], ...NO_FOOD },
    },
    'Backup',
  );
}

/** Version 3 → current: no food tables or food settings yet. */
function upgradeV3(v3: BackupV3): Backup {
  return parseOrThrow(
    BackupSchema,
    {
      format: BACKUP_FORMAT,
      backupVersion: BACKUP_VERSION,
      dbSchemaVersion: DB_SCHEMA_VERSION,
      exportedAt: v3.exportedAt,
      tables: { ...v3.tables, ...NO_FOOD },
    },
    'Backup',
  );
}

/** What a backup holds, for the restore prompt and the import summary. */
export interface BackupSummary {
  days: number;
  workouts: number;
  foods: number;
  foodEntries: number;
  /** Entries whose food is not in the backup; imported with their snapshot (M3d Q16). */
  entriesWithMissingFood: number;
  /** Recipes with an ingredient not in the backup; imported with their nutrients (M3d Q20). */
  recipesWithMissingFood: number;
}

export function summarizeBackup(backup: Backup): BackupSummary {
  const { dayLogs, workouts, foods, foodEntries } = backup.tables;
  const foodIds = new Set(foods.map((f) => f.id));
  const missing = (id: string | null): boolean => id !== null && !foodIds.has(id);
  return {
    days: dayLogs.length,
    workouts: workouts.length,
    foods: foods.length,
    foodEntries: foodEntries.length,
    entriesWithMissingFood: foodEntries.filter((e) => missing(e.foodId)).length,
    recipesWithMissingFood: foods.filter((f) => f.recipe?.ingredients.some((i) => missing(i.foodId)) === true).length,
  };
}

/**
 * Replaces the food library with the backup's. A starter food that the backup
 * neither has nor lists as deleted came with a later app version, so it stays
 * as it is here: deleting it would look like the owner's own delete, here and
 * on every synced device (M3d Q79). One deleted here stays deleted.
 */
async function restoreFoods(db: PoeDb, foods: Food[], deletedInBackup: readonly string[]): Promise<void> {
  const restored = new Set(foods.map((f) => f.id));
  const deleted = new Set(deletedInBackup.filter((id) => !restored.has(id)));
  const here = await db.foods.toCollection().primaryKeys();
  const isKept = (id: string): boolean => restored.has(id) || (isStarterFoodId(id) && !deleted.has(id));

  // A food never seen here has to exist for its delete to be recorded, or the
  // next visit to the Food tab would add it.
  const known = new Set([...here, ...(await deletedStarterFoods(db))]);
  const unseen = [...deleted].filter((id) => !known.has(id));
  await db.foods.bulkPut(unseen.map((id) => ({ id }) as Food));

  await db.foods.bulkDelete([...here.filter((id) => !isKept(id)), ...unseen]);
  await db.foods.bulkPut(foods);
}

/**
 * Replaces all data with the backup, in one transaction; only starter foods
 * newer than the backup stay. A workout in progress is discarded too: it may
 * name exercises the backup does not have.
 */
export async function restoreBackup(db: PoeDb, backup: Backup): Promise<void> {
  const valid = parseOrThrow(BackupSchema, backup, 'Backup');
  const { foods } = valid.tables;
  await db.transaction('rw', [...backupTables(db), db.drafts, db.syncMeta], async () => {
    await Promise.all([db.drafts, ...backupTables(db)].filter((t) => t !== db.foods).map((t) => t.clear()));
    await db.dayLogs.bulkPut(valid.tables.dayLogs);
    await db.settings.bulkPut(valid.tables.settings);
    await db.exercises.bulkPut(valid.tables.exercises);
    await db.workouts.bulkPut(valid.tables.workouts);
    await db.routines.bulkPut(valid.tables.routines);
    await restoreFoods(db, valid.dbSchemaVersion < 11 ? upgradeLibrary(foods) : foods, valid.deletedStarterFoods ?? []);
    await db.foodEntries.bulkPut(valid.tables.foodEntries);
    await db.foodDays.bulkPut(valid.tables.foodDays);
  });
}

/** `backup-YYYY-MM-DD.json`, matched by .gitignore. */
export function backupFileName(now: Date): string {
  return `backup-${now.toISOString().slice(0, 10)}.json`;
}

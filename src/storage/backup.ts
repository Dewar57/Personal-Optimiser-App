// JSON backup: export, validate, restore (spec §3 Data, D4). A backup is a
// snapshot, so restore replaces everything. Backups contain personal health
// data: never commit them (spec §11; .gitignore covers backup*.json).
import type { Transaction } from 'dexie';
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
  BackupV4Schema,
  type Backup,
  type BackupV1,
  type BackupV4,
} from './schema/backup.ts';
import { isStarterFoodId, type Food } from './schema/food.ts';
import { SYNC_STATE_ID } from './schema/sync.ts';
import { upgradeLibrary } from './seed/foodsV11.ts';
import { initialSyncState, writeAs } from './sync/capture.ts';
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
  db.energyGoals,
  db.bodyMeasurements,
  db.supplements,
  db.supplementEntries,
];

/** Ids of the starter foods and generic drinks deleted here, in order. */
async function deletedStarterFoods(db: PoeDb): Promise<string[]> {
  const metas = await db.syncMeta
    .where('[table+key]')
    .inAnyRange(['drink-', 'fdc-'].map((prefix) => [['foods', prefix], ['foods', `${prefix}\uffff`]]))
    .toArray();
  return metas.filter((m) => m.deleted && isStarterFoodId(m.key)).map((m) => m.key);
}

export async function createBackup(db: PoeDb, now: Date): Promise<Backup> {
  return db.transaction('r', [...backupTables(db), db.syncMeta, db.syncConflicts, db.syncState], async () => ({
    format: BACKUP_FORMAT,
    backupVersion: BACKUP_VERSION,
    dbSchemaVersion: DB_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    // Or made-up data could reach the server through its own backup.
    ...((await db.syncState.get(SYNC_STATE_ID))?.madeUp && { madeUp: true as const }),
    tables: {
      dayLogs: await db.dayLogs.orderBy('date').toArray(),
      settings: await db.settings.orderBy('id').toArray(),
      exercises: await db.exercises.orderBy('id').toArray(),
      workouts: await db.workouts.orderBy('id').toArray(),
      routines: await db.routines.orderBy('id').toArray(),
      // All foods, seeded `fdc-…` and `drink-…` ones too (M3d Q17).
      foods: await db.foods.orderBy('id').toArray(),
      foodEntries: await db.foodEntries.orderBy('id').toArray(),
      foodDays: await db.foodDays.orderBy('date').toArray(),
      energyGoals: await db.energyGoals.orderBy('date').toArray(),
      bodyMeasurements: await db.bodyMeasurements.orderBy('date').toArray(),
      supplements: await db.supplements.orderBy('id').toArray(),
      supplementEntries: await db.supplementEntries.orderBy('id').toArray(),
    },
    deletedStarterFoods: await deletedStarterFoods(db),
    openConflicts: await db.syncConflicts.orderBy('id').filter((c) => c.resolvedAt === null).toArray(),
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
  if (backupVersion === 2 || backupVersion === 3) {
    const { exportedAt, tables } = parseOrThrow(backupVersion === 2 ? BackupV2Schema : BackupV3Schema, json, 'Backup');
    return asCurrent(exportedAt, tables);
  }
  if (backupVersion === 4) return upgradeV4(parseOrThrow(BackupV4Schema, json, 'Backup'));
  return parseOrThrow(BackupSchema, json, 'Backup');
}

/** Tables that older versions did not have yet. */
const LATER_TABLES = {
  routines: [],
  foods: [],
  foodEntries: [],
  foodDays: [],
  energyGoals: [],
  bodyMeasurements: [],
  supplements: [],
  supplementEntries: [],
} as const;

/** An older backup as this app writes it; tables it did not have are empty, and it lists no conflicts. */
const asCurrent = (exportedAt: string, tables: object, rest: Partial<Pick<Backup, 'deletedStarterFoods'>> = {}): Backup =>
  parseOrThrow(
    BackupSchema,
    {
      format: BACKUP_FORMAT,
      backupVersion: BACKUP_VERSION,
      dbSchemaVersion: DB_SCHEMA_VERSION,
      exportedAt,
      tables: { ...LATER_TABLES, ...tables },
      openConflicts: [],
      ...rest,
    },
    'Backup',
  );

/** Version 1 → current: DayLog.strength moves into exercises and workouts. */
function upgradeV1({ exportedAt, tables }: BackupV1): Backup {
  const { dayLogs, exercises, workouts } = splitLegacyStrength(tables.dayLogs, [], () => crypto.randomUUID());
  return asCurrent(exportedAt, { dayLogs, settings: tables.settings, exercises, workouts });
}

/** Version 4 → current: starter foods from before schema 11 are brought up to date, as the migration does (M3d Q80, Q81). */
function upgradeV4({ exportedAt, dbSchemaVersion, tables, deletedStarterFoods }: BackupV4): Backup {
  const foods = dbSchemaVersion < 11 ? upgradeLibrary(tables.foods) : tables.foods;
  return asCurrent(exportedAt, { ...tables, foods }, deletedStarterFoods === undefined ? {} : { deletedStarterFoods });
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

/** Why a backup cannot be restored on this device, or null. Signed out counts as set up: a later sign-in would send everything. */
export async function restoreRefusal(db: PoeDb, backup: Backup): Promise<string | null> {
  if (backup.madeUp !== true) return null;
  const state = await db.syncState.get(SYNC_STATE_ID);
  if (state === undefined || (state.serverUrl === null && state.userId === null)) return null;
  return 'This file holds made-up data, and sync is set up on this device: the next sync would replace your real data with it on the server and on every device. Open it in a separate browser profile without sync. Nothing was changed.';
}

/**
 * Before real data replaces made-up data, the made-up data goes without a
 * trace: its deletes, newer than any real record, would otherwise reach the
 * server once sync is set up. Not an async function: one more promise around
 * `writeAs` makes Dexie end the transaction too early.
 */
const forgetMadeUp = (db: PoeDb, tx: Transaction): Promise<void> =>
  writeAs(tx, 'sync', () => Promise.all([db.drafts, ...backupTables(db), db.syncMeta, db.outbox].map((t) => t.clear())));

/**
 * Replaces all data with the backup, in one transaction; only starter foods
 * newer than the backup stay. A workout in progress is discarded too: it may
 * name exercises the backup does not have. Conflicts open in the backup are
 * open again; ones found here since stay, because the version not in use
 * exists nowhere else. Throws, and changes nothing, for made-up data on a
 * device where sync is set up (roadmap `x-19`).
 */
export async function restoreBackup(db: PoeDb, backup: Backup): Promise<void> {
  const valid = parseOrThrow(BackupSchema, backup, 'Backup');
  await db.transaction('rw', [...backupTables(db), db.drafts, db.syncMeta, db.syncConflicts, db.outbox, db.syncState], async (tx) => {
    const refusal = await restoreRefusal(db, valid);
    if (refusal !== null) throw new Error(refusal);
    const { madeUp, ...state } = (await db.syncState.get(SYNC_STATE_ID)) ?? initialSyncState(db.newDeviceId());
    if (valid.madeUp) {
      await db.syncState.put({ ...state, madeUp: true });
    } else if (madeUp) {
      await forgetMadeUp(db, tx);
      await db.syncState.put(state);
    }
    await Promise.all([db.drafts, ...backupTables(db)].filter((t) => t !== db.foods).map((t) => t.clear()));
    await db.dayLogs.bulkPut(valid.tables.dayLogs);
    await db.settings.bulkPut(valid.tables.settings);
    await db.exercises.bulkPut(valid.tables.exercises);
    await db.workouts.bulkPut(valid.tables.workouts);
    await db.routines.bulkPut(valid.tables.routines);
    await restoreFoods(db, valid.tables.foods, valid.deletedStarterFoods ?? []);
    await db.foodEntries.bulkPut(valid.tables.foodEntries);
    await db.foodDays.bulkPut(valid.tables.foodDays);
    await db.energyGoals.bulkPut(valid.tables.energyGoals);
    await db.bodyMeasurements.bulkPut(valid.tables.bodyMeasurements);
    await db.supplements.bulkPut(valid.tables.supplements);
    await db.supplementEntries.bulkPut(valid.tables.supplementEntries);
    await db.syncConflicts.bulkPut(valid.openConflicts);
  });
}

/** `backup-YYYY-MM-DD.json`, matched by .gitignore. */
export function backupFileName(now: Date): string {
  return `backup-${now.toISOString().slice(0, 10)}.json`;
}

import { z } from 'zod';
import { BodyMeasurementSchema } from './body.ts';
import { DayLogSchema, DayLogV1Schema } from './dayLog.ts';
import { EnergyGoalSchema } from './energyGoal.ts';
import { FoodDaySchema, FoodEntrySchema, FoodSchema, isStarterFoodId } from './food.ts';
import { AnySettingsSchema, EnergySettingsSchema, HevyNamesSchema, StrengthSettingsSchema } from './settings.ts';
import { ExerciseSchema, RoutineSchema, WorkoutSchema } from './strength.ts';
import { SupplementEntrySchema, SupplementSchema } from './supplement.ts';
import { SyncConflictSchema } from './sync.ts';

export const BACKUP_FORMAT = 'poe-backup';
/**
 * 2 adds the strength tables (M3b); 3 adds routines and strength settings
 * (M3c); 4 adds the food tables and food settings (M3d); 5 adds goals, body
 * measurements, supplements with their entries, and the open sync conflicts
 * (M3g commit 6, roadmap `y-5`). Versions 1 to 4 are still read. The workout
 * draft is never backed up (M3c Q5).
 * An optional field needs no new version, such as caffeine and alcohol per food
 * (Dexie schema 6, D33) or `deletedStarterFoods` (Dexie schema 11, M3d Q79) in
 * version 4, or the caffeine per gram of leaf (Dexie schema 14, D36) in version
 * 5: `dbSchemaVersion` makes an older app refuse the file. `madeUp` (roadmap
 * `x-19`) came without a new schema: an older app refuses it as an unknown key.
 */
export const BACKUP_VERSION = 5;

const nameKey = (name: string): string => name.trim().toLocaleLowerCase('en');

/** Version 1: Dexie schema 1, day logs and settings only. */
export const BackupV1Schema = z.strictObject({
  format: z.literal(BACKUP_FORMAT),
  backupVersion: z.literal(1),
  dbSchemaVersion: z.literal(1),
  exportedAt: z.iso.datetime(),
  tables: z.strictObject({
    dayLogs: z.array(DayLogV1Schema).refine((logs) => new Set(logs.map((l) => l.date)).size === logs.length, {
      error: 'duplicate dates in dayLogs',
    }),
    settings: z.array(EnergySettingsSchema),
  }),
});

export type BackupV1 = z.infer<typeof BackupV1Schema>;

/** Version 2: Dexie schema 2, strength tables without routines. */
export const BackupV2Schema = z.strictObject({
  format: z.literal(BACKUP_FORMAT),
  backupVersion: z.literal(2),
  dbSchemaVersion: z.literal(2),
  exportedAt: z.iso.datetime(),
  tables: z.strictObject({
    dayLogs: z.array(DayLogSchema),
    settings: z.array(EnergySettingsSchema),
    exercises: z.array(ExerciseSchema),
    workouts: z.array(WorkoutSchema),
  }),
});

export type BackupV2 = z.infer<typeof BackupV2Schema>;

type CustomIssue = (path: (string | number)[], message: string) => void;

const tableIssue =
  (ctx: z.RefinementCtx): CustomIssue =>
  (path, message) => {
    ctx.addIssue({ code: 'custom', path: ['tables', ...path], message });
  };

/** Reports records that share a primary key. */
function checkUnique(table: string, key: 'id' | 'date', what: string, records: readonly object[], issue: CustomIssue): void {
  const seen = new Set<unknown>();
  records.forEach((record, i) => {
    const value = (record as Record<string, unknown>)[key];
    if (seen.has(value)) issue([table, i, key], `duplicate ${what} ${String(value)} in ${table}`);
    seen.add(value);
  });
}

/** Checks shared by versions 3 to 5: unique keys, exercise references. */
function checkCoreTables(
  tables: {
    dayLogs: { date: string }[];
    settings: { id: string }[];
    exercises: { id: string; name: string }[];
    workouts: { id: string; entries: { exerciseId: string }[] }[];
    routines: { id: string; items: { exerciseId: string }[] }[];
  },
  issue: CustomIssue,
): void {
  if (new Set(tables.dayLogs.map((l) => l.date)).size !== tables.dayLogs.length) {
    issue(['dayLogs'], 'duplicate dates in dayLogs');
  }
  const exerciseIds = new Set<string>();
  const names = new Set<string>();
  tables.exercises.forEach((e, i) => {
    if (exerciseIds.has(e.id)) issue(['exercises', i, 'id'], `duplicate exercise id ${e.id}`);
    if (names.has(nameKey(e.name))) issue(['exercises', i, 'name'], `duplicate exercise name ${e.name}`);
    exerciseIds.add(e.id);
    names.add(nameKey(e.name));
  });
  if (new Set(tables.settings.map((st) => st.id)).size !== tables.settings.length) {
    issue(['settings'], 'duplicate settings ids');
  }
  const workoutIds = new Set<string>();
  tables.workouts.forEach((w, i) => {
    if (workoutIds.has(w.id)) issue(['workouts', i, 'id'], `duplicate workout id ${w.id}`);
    workoutIds.add(w.id);
    w.entries.forEach((entry, j) => {
      if (!exerciseIds.has(entry.exerciseId)) {
        issue(['workouts', i, 'entries', j, 'exerciseId'], `unknown exercise ${entry.exerciseId}`);
      }
    });
  });
  const routineIds = new Set<string>();
  tables.routines.forEach((r, i) => {
    if (routineIds.has(r.id)) issue(['routines', i, 'id'], `duplicate routine id ${r.id}`);
    routineIds.add(r.id);
    r.items.forEach((item, j) => {
      if (!exerciseIds.has(item.exerciseId)) {
        issue(['routines', i, 'items', j, 'exerciseId'], `unknown exercise ${item.exerciseId}`);
      }
    });
  });
}

/** Version 3: Dexie schema 3 or 4, routines and strength settings, no food. */
export const BackupV3Schema = z
  .strictObject({
    format: z.literal(BACKUP_FORMAT),
    backupVersion: z.literal(3),
    dbSchemaVersion: z.number().int().min(3).max(4),
    exportedAt: z.iso.datetime(),
    tables: z.strictObject({
      dayLogs: z.array(DayLogSchema),
      // Food settings did not exist yet.
      settings: z.array(z.union([EnergySettingsSchema, StrengthSettingsSchema, HevyNamesSchema])),
      exercises: z.array(ExerciseSchema),
      workouts: z.array(WorkoutSchema),
      routines: z.array(RoutineSchema),
    }),
  })
  .superRefine(({ tables }, ctx) => {
    checkCoreTables(tables, tableIssue(ctx));
  });

export type BackupV3 = z.infer<typeof BackupV3Schema>;

/** The tables of version 4; version 5 adds to them. */
const V4_TABLES = {
  dayLogs: z.array(DayLogSchema),
  settings: z.array(AnySettingsSchema),
  exercises: z.array(ExerciseSchema),
  workouts: z.array(WorkoutSchema),
  routines: z.array(RoutineSchema),
  foods: z.array(FoodSchema),
  foodEntries: z.array(FoodEntrySchema),
  foodDays: z.array(FoodDaySchema),
};

/**
 * USDA starter foods, and generic drinks since schema 14, that the owner
 * deleted. Any other one that is not in `foods` came with a later app version.
 * Absent before schema 11.
 */
const DeletedStarterFoodsSchema = z.array(z.string().max(64).refine(isStarterFoodId, { error: 'not a starter food' })).optional();

/** Checks shared by versions 4 and 5. */
function checkFoodTables(tables: { foods: object[]; foodEntries: object[]; foodDays: object[] }, issue: CustomIssue): void {
  checkUnique('foods', 'id', 'food id', tables.foods, issue);
  checkUnique('foodEntries', 'id', 'food entry id', tables.foodEntries, issue);
  checkUnique('foodDays', 'date', 'date', tables.foodDays, issue);
}

/** Version 4: Dexie schema 5 to 12, food tables, no goals, measurements or supplements. */
export const BackupV4Schema = z
  .strictObject({
    format: z.literal(BACKUP_FORMAT),
    backupVersion: z.literal(4),
    dbSchemaVersion: z.number().int().min(5).max(12),
    exportedAt: z.iso.datetime(),
    tables: z.strictObject(V4_TABLES),
    deletedStarterFoods: DeletedStarterFoodsSchema,
  })
  .superRefine(({ tables }, ctx) => {
    const issue = tableIssue(ctx);
    checkCoreTables(tables, issue);
    checkFoodTables(tables, issue);
  });

export type BackupV4 = z.infer<typeof BackupV4Schema>;

/**
 * Full-fidelity JSON backup (D4). Every food is included, seeded `fdc-…` and
 * `drink-…` ones too (M3d Q17). A food entry or recipe ingredient whose food is not in the
 * backup is valid: entries keep their snapshot, recipes their nutrients, and
 * the import summary counts them (M3d Q16, Q20). A supplement entry is a
 * snapshot too, so it is valid without its supplement.
 */
export const BackupSchema = z
  .strictObject({
    format: z.literal(BACKUP_FORMAT),
    backupVersion: z.literal(BACKUP_VERSION),
    dbSchemaVersion: z.number().int().min(13),
    exportedAt: z.iso.datetime(),
    /** Made-up data, such as the demo year (roadmap `x-19`); absent in a real backup. */
    madeUp: z.literal(true).optional(),
    tables: z.strictObject({
      ...V4_TABLES,
      energyGoals: z.array(EnergyGoalSchema),
      bodyMeasurements: z.array(BodyMeasurementSchema),
      supplements: z.array(SupplementSchema),
      supplementEntries: z.array(SupplementEntrySchema),
    }),
    deletedStarterFoods: DeletedStarterFoodsSchema,
    /** Conflicts not resolved yet: the version not in use exists nowhere else (roadmap `y-5`). */
    openConflicts: z.array(SyncConflictSchema.refine((c) => c.resolvedAt === null, { error: 'already resolved', path: ['resolvedAt'] })),
  })
  .superRefine(({ tables, openConflicts }, ctx) => {
    const issue = tableIssue(ctx);
    checkCoreTables(tables, issue);
    checkFoodTables(tables, issue);
    checkUnique('energyGoals', 'date', 'date', tables.energyGoals, issue);
    checkUnique('bodyMeasurements', 'date', 'date', tables.bodyMeasurements, issue);
    checkUnique('supplements', 'id', 'supplement id', tables.supplements, issue);
    checkUnique('supplementEntries', 'id', 'supplement entry id', tables.supplementEntries, issue);
    if (new Set(openConflicts.map((c) => c.id)).size !== openConflicts.length) {
      ctx.addIssue({ code: 'custom', path: ['openConflicts'], message: 'duplicate conflict ids' });
    }
  });

export type Backup = z.infer<typeof BackupSchema>;

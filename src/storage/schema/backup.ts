import { z } from 'zod';
import { DayLogSchema, DayLogV1Schema } from './dayLog.ts';
import { FoodDaySchema, FoodEntrySchema, FoodSchema, isStarterFoodId } from './food.ts';
import { AnySettingsSchema, EnergySettingsSchema, HevyNamesSchema, StrengthSettingsSchema } from './settings.ts';
import { ExerciseSchema, RoutineSchema, WorkoutSchema } from './strength.ts';

export const BACKUP_FORMAT = 'poe-backup';
/**
 * 2 adds the strength tables (M3b); 3 adds routines and strength settings
 * (M3c); 4 adds the food tables and food settings (M3d). Versions 1 to 3 are
 * still read. The workout draft is never backed up (M3c Q5).
 * Caffeine and alcohol per food (Dexie schema 6, D33) are optional fields, so
 * the format stays 4; `dbSchemaVersion` makes an older app refuse the file.
 * The same goes for `deletedStarterFoods` (Dexie schema 11, M3d Q79).
 */
export const BACKUP_VERSION = 4;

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

/** Checks shared by versions 3 and 4: unique keys, exercise references. */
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

/**
 * Full-fidelity JSON backup (D4). Every food is included, seeded `fdc-…` ones
 * too (M3d Q17). A food entry or recipe ingredient whose food is not in the
 * backup is valid: entries keep their snapshot, recipes their nutrients, and
 * the import summary counts them (M3d Q16, Q20).
 */
export const BackupSchema = z
  .strictObject({
    format: z.literal(BACKUP_FORMAT),
    backupVersion: z.literal(BACKUP_VERSION),
    dbSchemaVersion: z.number().int().min(5),
    exportedAt: z.iso.datetime(),
    tables: z.strictObject({
      dayLogs: z.array(DayLogSchema),
      settings: z.array(AnySettingsSchema),
      exercises: z.array(ExerciseSchema),
      workouts: z.array(WorkoutSchema),
      routines: z.array(RoutineSchema),
      foods: z.array(FoodSchema),
      foodEntries: z.array(FoodEntrySchema),
      foodDays: z.array(FoodDaySchema),
    }),
    /**
     * USDA starter foods the owner deleted. Any other one that is not in
     * `foods` came with a later app version. Absent before schema 11.
     */
    deletedStarterFoods: z.array(z.string().max(64).refine(isStarterFoodId, { error: 'not a starter food' })).optional(),
  })
  .superRefine(({ tables }, ctx) => {
    const issue = tableIssue(ctx);
    checkCoreTables(tables, issue);
    const foodIds = new Set<string>();
    tables.foods.forEach((f, i) => {
      if (foodIds.has(f.id)) issue(['foods', i, 'id'], `duplicate food id ${f.id}`);
      foodIds.add(f.id);
    });
    const entryIds = new Set<string>();
    tables.foodEntries.forEach((e, i) => {
      if (entryIds.has(e.id)) issue(['foodEntries', i, 'id'], `duplicate food entry id ${e.id}`);
      entryIds.add(e.id);
    });
    if (new Set(tables.foodDays.map((d) => d.date)).size !== tables.foodDays.length) {
      issue(['foodDays'], 'duplicate dates in foodDays');
    }
  });

export type Backup = z.infer<typeof BackupSchema>;

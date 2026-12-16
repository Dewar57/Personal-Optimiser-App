import { z } from 'zod';
import { DayLogSchema, DayLogV1Schema } from './dayLog.ts';
import { AnySettingsSchema, EnergySettingsSchema } from './settings.ts';
import { ExerciseSchema, RoutineSchema, WorkoutSchema } from './strength.ts';

export const BACKUP_FORMAT = 'poe-backup';
/**
 * 2 adds the strength tables (M3b); 3 adds routines and strength settings
 * (M3c). Versions 1 and 2 are still read. The workout draft is never backed
 * up (M3c Q5).
 */
export const BACKUP_VERSION = 3;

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

/** Full-fidelity JSON backup (D4). */
export const BackupSchema = z
  .strictObject({
    format: z.literal(BACKUP_FORMAT),
    backupVersion: z.literal(BACKUP_VERSION),
    dbSchemaVersion: z.number().int().min(3),
    exportedAt: z.iso.datetime(),
    tables: z.strictObject({
      dayLogs: z.array(DayLogSchema),
      settings: z.array(AnySettingsSchema),
      exercises: z.array(ExerciseSchema),
      workouts: z.array(WorkoutSchema),
      routines: z.array(RoutineSchema),
    }),
  })
  .superRefine(({ tables }, ctx) => {
    const issue = (path: (string | number)[], message: string) => {
      ctx.addIssue({ code: 'custom', path: ['tables', ...path], message });
    };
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
  });

export type Backup = z.infer<typeof BackupSchema>;

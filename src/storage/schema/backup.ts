import { z } from 'zod';
import { DayLogSchema, DayLogV1Schema } from './dayLog.ts';
import { EnergySettingsSchema } from './settings.ts';
import { ExerciseSchema, WorkoutSchema } from './strength.ts';

export const BACKUP_FORMAT = 'poe-backup';
/** 2 adds the strength tables (M3b). Version 1 backups are still read. */
export const BACKUP_VERSION = 2;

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

/** Full-fidelity JSON backup (D4). */
export const BackupSchema = z
  .strictObject({
    format: z.literal(BACKUP_FORMAT),
    backupVersion: z.literal(BACKUP_VERSION),
    dbSchemaVersion: z.number().int().min(2),
    exportedAt: z.iso.datetime(),
    tables: z.strictObject({
      dayLogs: z.array(DayLogSchema),
      settings: z.array(EnergySettingsSchema),
      exercises: z.array(ExerciseSchema),
      workouts: z.array(WorkoutSchema),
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
  });

export type Backup = z.infer<typeof BackupSchema>;

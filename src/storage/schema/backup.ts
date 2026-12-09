import { z } from 'zod';
import { DayLogSchema } from './dayLog.ts';
import { EnergySettingsSchema } from './settings.ts';

export const BACKUP_FORMAT = 'poe-backup';
export const BACKUP_VERSION = 1;

/** Full-fidelity JSON backup (D4). */
export const BackupSchema = z.strictObject({
  format: z.literal(BACKUP_FORMAT),
  backupVersion: z.literal(BACKUP_VERSION),
  dbSchemaVersion: z.number().int().min(1),
  exportedAt: z.iso.datetime(),
  tables: z.strictObject({
    dayLogs: z.array(DayLogSchema).refine((logs) => new Set(logs.map((l) => l.date)).size === logs.length, {
      error: 'duplicate dates in dayLogs',
    }),
    settings: z.array(EnergySettingsSchema),
  }),
});

export type Backup = z.infer<typeof BackupSchema>;

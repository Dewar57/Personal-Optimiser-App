import { getDb, type PoeDb } from '../storage/db.ts';
import { createDayLogRepo } from '../storage/repos/dayLogRepo.ts';
import { createSettingsRepo } from '../storage/repos/settingsRepo.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { EnergySettings } from '../storage/schema/settings.ts';
import { useLiveQuery, type LiveResult } from './useLiveQuery.ts';

/** All day logs, ascending by date, kept live. */
export function useDayLogs(db: PoeDb = getDb()): LiveResult<DayLog[]> {
  return useLiveQuery(() => createDayLogRepo(db).all(), `dayLogs:${db.name}`);
}

/** Stored energy settings (or defaults), kept live. */
export function useEnergySettings(db: PoeDb = getDb()): LiveResult<EnergySettings> {
  return useLiveQuery(() => createSettingsRepo(db).getEnergy(), `settings:${db.name}`);
}

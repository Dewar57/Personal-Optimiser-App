import type { PoeDb } from '../db.ts';
import { DEFAULT_ENERGY_SETTINGS, EnergySettingsSchema, type EnergySettings } from '../schema/settings.ts';
import { parseOrThrow } from '../validation.ts';

export interface SettingsRepo {
  /** Stored energy settings, or the defaults if none are stored. */
  getEnergy(): Promise<EnergySettings>;
  saveEnergy(settings: EnergySettings): Promise<void>;
}

export function createSettingsRepo(db: PoeDb): SettingsRepo {
  return {
    getEnergy: async () => {
      const stored = await db.settings.get('energy');
      return stored === undefined
        ? structuredClone(DEFAULT_ENERGY_SETTINGS)
        : parseOrThrow(EnergySettingsSchema, stored, 'Stored energy settings');
    },
    saveEnergy: async (settings) => {
      await db.settings.put(parseOrThrow(EnergySettingsSchema, settings, 'Energy settings'));
    },
  };
}

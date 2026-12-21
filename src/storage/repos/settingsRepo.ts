import type { PoeDb } from '../db.ts';
import { DEFAULT_FOOD_SETTINGS, FoodSettingsSchema, type FoodSettings } from '../schema/food.ts';
import {
  DEFAULT_ENERGY_SETTINGS,
  DEFAULT_STRENGTH_SETTINGS,
  EnergySettingsSchema,
  StrengthSettingsSchema,
  type EnergySettings,
  type StrengthSettings,
} from '../schema/settings.ts';
import { parseOrThrow } from '../validation.ts';

export interface SettingsRepo {
  /** Stored energy settings, or the defaults if none are stored. */
  getEnergy(): Promise<EnergySettings>;
  saveEnergy(settings: EnergySettings): Promise<void>;
  /** Stored strength settings, or the defaults if none are stored. */
  getStrength(): Promise<StrengthSettings>;
  saveStrength(settings: StrengthSettings): Promise<void>;
  /** Stored food settings (meals, M3d), or the defaults if none are stored. */
  getFood(): Promise<FoodSettings>;
  saveFood(settings: FoodSettings): Promise<void>;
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
    getStrength: async () => {
      const stored = await db.settings.get('strength');
      return stored === undefined
        ? structuredClone(DEFAULT_STRENGTH_SETTINGS)
        : parseOrThrow(StrengthSettingsSchema, stored, 'Stored strength settings');
    },
    saveStrength: async (settings) => {
      await db.settings.put(parseOrThrow(StrengthSettingsSchema, settings, 'Strength settings'));
    },
    getFood: async () => {
      const stored = await db.settings.get('food');
      return stored === undefined
        ? structuredClone(DEFAULT_FOOD_SETTINGS)
        : parseOrThrow(FoodSettingsSchema, stored, 'Stored food settings');
    },
    saveFood: async (settings) => {
      await db.settings.put(parseOrThrow(FoodSettingsSchema, settings, 'Food settings'));
    },
  };
}

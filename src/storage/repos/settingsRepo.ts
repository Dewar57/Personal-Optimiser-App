import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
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
  /** With `edit`, fails when the settings are no longer the ones edited (`ChangedMeanwhileError`). */
  saveEnergy(settings: EnergySettings, edit?: EditBase<EnergySettings>): Promise<void>;
  /** Stored strength settings, or the defaults if none are stored. */
  getStrength(): Promise<StrengthSettings>;
  /** As `saveEnergy`. */
  saveStrength(settings: StrengthSettings, edit?: EditBase<StrengthSettings>): Promise<void>;
  /** Stored food settings (meals, M3d), or the defaults if none are stored. */
  getFood(): Promise<FoodSettings>;
  saveFood(settings: FoodSettings): Promise<void>;
}

export function createSettingsRepo(db: PoeDb): SettingsRepo {
  const getEnergy = async () => {
    const stored = await db.settings.get('energy');
    return stored === undefined
      ? structuredClone(DEFAULT_ENERGY_SETTINGS)
      : parseOrThrow(EnergySettingsSchema, stored, 'Stored energy settings');
  };
  const getStrength = async () => {
    const stored = await db.settings.get('strength');
    return stored === undefined
      ? structuredClone(DEFAULT_STRENGTH_SETTINGS)
      : parseOrThrow(StrengthSettingsSchema, stored, 'Stored strength settings');
  };
  return {
    getEnergy,
    saveEnergy: async (settings, edit) => {
      const valid = parseOrThrow(EnergySettingsSchema, settings, 'Energy settings');
      await db.transaction('rw', db.settings, db.syncConflicts, async () => {
        if (edit !== undefined) await checkEdit(db, 'settings', valid.id, { mine: valid, stored: await getEnergy(), edit });
        await db.settings.put(valid);
      });
    },
    getStrength,
    saveStrength: async (settings, edit) => {
      const valid = parseOrThrow(StrengthSettingsSchema, settings, 'Strength settings');
      await db.transaction('rw', db.settings, db.syncConflicts, async () => {
        if (edit !== undefined) await checkEdit(db, 'settings', valid.id, { mine: valid, stored: await getStrength(), edit });
        await db.settings.put(valid);
      });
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

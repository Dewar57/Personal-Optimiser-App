import { z } from 'zod';
import { FoodSettingsSchema } from './food.ts';
import { boundedNumber } from './primitives.ts';

export const SETTINGS_SCHEMA_VERSION = 1;

/** Overrides of the legacy energy config; absent keys use the defaults. */
export const LegacyConfigOverridesSchema = z
  .strictObject({
    baselineCals: boundedNumber(1000, 6000, 'kcal'),
    calFloor: z.number().int().min(800).max(3000),
    alpha: boundedNumber(0.01, 1, ''),
    outlierThreshold: boundedNumber(0.001, 0.2, ''),
    baseFatPerKg: boundedNumber(0.3, 2.5, 'g/kg'),
    minFatPerKg: boundedNumber(0.3, 2.5, 'g/kg'),
    bulkFatPerKg: boundedNumber(0.3, 2.5, 'g/kg'),
    bulkTrainFatPerKg: boundedNumber(0.3, 2.5, 'g/kg'),
    energyDensity: boundedNumber(3000, 9000, 'kcal/kg'),
  })
  .partial();

/** Daily kcal offset from TDEE; > 0 means bulking, as in Trenda. */
export const GoalOffsetKcalSchema = z.number().int().min(-1500).max(1500);
export const ProteinGPerKgRangeSchema = z
  .tuple([boundedNumber(0.8, 3.5, 'g/kg'), boundedNumber(0.8, 3.5, 'g/kg')])
  .refine(([low, high]) => low <= high, 'protein range must be ascending');

/** Energy settings Trenda kept in localStorage (decision C5). */
export const EnergySettingsSchema = z.strictObject({
  id: z.literal('energy'),
  goalOffsetKcal: GoalOffsetKcalSchema,
  proteinGPerKgRange: ProteinGPerKgRangeSchema,
  legacyConfig: LegacyConfigOverridesSchema,
  schemaVersion: z.literal(SETTINGS_SCHEMA_VERSION),
});

export type EnergySettings = z.infer<typeof EnergySettingsSchema>;

/** Trenda defaults: goal −550 kcal; protein 1.6–2.0 g/kg (spec D13). */
export const DEFAULT_ENERGY_SETTINGS: EnergySettings = {
  id: 'energy',
  goalOffsetKcal: -550,
  proteinGPerKgRange: [1.6, 2.0],
  legacyConfig: {},
  schemaVersion: SETTINGS_SCHEMA_VERSION,
};

// ---- Strength settings (M3c) -------------------------------------------------

export const STRENGTH_SETTINGS_SCHEMA_VERSION = 1;

/** Load stepper choices, kg (M3c Q8): 1.25 kg is the smallest. */
export const LOAD_STEPS_KG = [1.25, 2.5, 5] as const;

export const StrengthSettingsSchema = z.strictObject({
  id: z.literal('strength'),
  /** Effort chips in the logger (M3c Q3). Stored sets keep the kind typed. */
  effortInput: z.enum(['rir', 'rpe']),
  /** A set at this RIR or less counts as hard (M3b Q1; a convention). */
  hardSetMaxRir: boundedNumber(0, 10, 'RIR'),
  loadStepKg: z.union(LOAD_STEPS_KG.map((v) => z.literal(v))),
  /** Rest timer default (singer-2024, low; M3c Q7). */
  defaultRestSec: z.number().int().min(15).max(900),
  schemaVersion: z.literal(STRENGTH_SETTINGS_SCHEMA_VERSION),
});

export type StrengthSettings = z.infer<typeof StrengthSettingsSchema>;

export const DEFAULT_STRENGTH_SETTINGS: StrengthSettings = {
  id: 'strength',
  effortInput: 'rir',
  hardSetMaxRir: 4,
  loadStepKg: 2.5,
  defaultRestSec: 120,
  schemaVersion: STRENGTH_SETTINGS_SCHEMA_VERSION,
};

/** Hevy exercise name → library exercise id, remembered between imports (M3c §5). */
export const HevyNamesSchema = z.strictObject({
  id: z.literal('hevyNames'),
  names: z.record(z.string().min(1).max(200), z.string().regex(/^[a-z0-9-]{1,64}$/)),
  schemaVersion: z.literal(1),
});

export type HevyNames = z.infer<typeof HevyNamesSchema>;

/** Any settings document; the `settings` table holds one of each id. */
export const AnySettingsSchema = z.union([EnergySettingsSchema, StrengthSettingsSchema, HevyNamesSchema, FoodSettingsSchema]);
export type AnySettings = z.infer<typeof AnySettingsSchema>;

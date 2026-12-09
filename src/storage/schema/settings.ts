import { z } from 'zod';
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

/** Energy settings Trenda kept in localStorage (decision C5). */
export const EnergySettingsSchema = z
  .strictObject({
    id: z.literal('energy'),
    /** Daily kcal offset from TDEE; > 0 means bulking, as in Trenda. */
    goalOffsetKcal: z.number().int().min(-1500).max(1500),
    proteinGPerKgRange: z.tuple([boundedNumber(0.8, 3.5, 'g/kg'), boundedNumber(0.8, 3.5, 'g/kg')]),
    legacyConfig: LegacyConfigOverridesSchema,
    schemaVersion: z.literal(SETTINGS_SCHEMA_VERSION),
  })
  .refine((s) => s.proteinGPerKgRange[0] <= s.proteinGPerKgRange[1], {
    error: 'protein range must be ascending',
    path: ['proteinGPerKgRange'],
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

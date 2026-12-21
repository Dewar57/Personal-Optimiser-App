import { LEGACY_DEFAULT_CONFIG } from '../../engines/energy/legacy-ewma-v0/config.ts';
import type { LegacyConfig } from '../../engines/energy/legacy-ewma-v0/types.ts';
import { EnergySettingsSchema, type EnergySettings } from '../../storage/schema/settings.ts';
import { parseDecimal } from '../log/parseNumber.ts';

export type ConfigKey = keyof LegacyConfig;

/** Advanced legacy-ewma-v0 constants, in the order shown. */
export const CONFIG_FIELDS: readonly { key: ConfigKey; label: string; unit: string; help: string }[] = [
  { key: 'alpha', label: 'Trend smoothing (alpha)', unit: '', help: 'Weight of each new day in the trend; higher reacts faster.' },
  {
    key: 'outlierThreshold',
    label: 'Outlier threshold',
    unit: 'fraction of trend weight',
    help: 'A day-to-day swing above this is damped (alpha 0.02).',
  },
  { key: 'energyDensity', label: 'Energy per kg of weight change', unit: 'kcal/kg', help: 'An approximation; 7700 is the common rule of thumb.' },
  { key: 'baselineCals', label: 'Fallback intake', unit: 'kcal', help: 'Used to fill in intake when no earlier intake exists.' },
  { key: 'calFloor', label: 'Calorie target app floor (convention)', unit: 'kcal', help: 'The daily target is never set below this. An app convention, not a safety threshold.' },
  { key: 'baseFatPerKg', label: 'Fat, cut or maintain, rest day', unit: 'g/kg', help: 'Trenda default (convention). The 0.8 g/kg minimum is a nutritional constraint, not a hormone target.' },
  { key: 'minFatPerKg', label: 'Fat, cut or maintain, training day', unit: 'g/kg', help: 'Trenda default (convention). The 0.8 g/kg minimum is a nutritional constraint, not a hormone target.' },
  { key: 'bulkFatPerKg', label: 'Fat, bulk, rest day', unit: 'g/kg', help: 'Trenda default (convention). The 0.8 g/kg minimum is a nutritional constraint, not a hormone target.' },
  { key: 'bulkTrainFatPerKg', label: 'Fat, bulk, training day', unit: 'g/kg', help: 'Trenda default (convention). The 0.8 g/kg minimum is a nutritional constraint, not a hormone target.' },
];

/** Nutritional minimum for fat (AGENTS rule 7), a constraint; the day-type values are conventions. */
export const FAT_MINIMUM_G_PER_KG = 0.8;

const FAT_KEYS: readonly ConfigKey[] = ['baseFatPerKg', 'minFatPerKg', 'bulkFatPerKg', 'bulkTrainFatPerKg'];

/**
 * Fat fields whose value (the entered override, else the default) is below the
 * 0.8 g/kg nutritional minimum. A note only: nothing is clamped or rejected.
 */
export function fatKeysBelowMinimum(form: SettingsForm): ConfigKey[] {
  return FAT_KEYS.filter((key) => {
    const v = parseDecimal(form.overrides[key]);
    const effective = typeof v === 'number' ? v : v === null ? LEGACY_DEFAULT_CONFIG[key] : undefined;
    return effective !== undefined && effective < FAT_MINIMUM_G_PER_KG;
  });
}

export interface SettingsForm {
  goalOffsetKcal: number;
  proteinLow: string;
  proteinHigh: string;
  /** '' means "use the default". */
  overrides: Record<ConfigKey, string>;
}

const EMPTY_OVERRIDES = Object.fromEntries(CONFIG_FIELDS.map((f) => [f.key, ''])) as Record<ConfigKey, string>;

export function formFromSettings(s: EnergySettings): SettingsForm {
  const overrides = { ...EMPTY_OVERRIDES };
  for (const f of CONFIG_FIELDS) {
    const v = s.legacyConfig[f.key];
    if (v !== undefined) overrides[f.key] = String(v);
  }
  return {
    goalOffsetKcal: s.goalOffsetKcal,
    proteinLow: String(s.proteinGPerKgRange[0]),
    proteinHigh: String(s.proteinGPerKgRange[1]),
    overrides,
  };
}

/** The form with every advanced value back at its default. */
export function resetOverrides(form: SettingsForm): SettingsForm {
  return { ...form, overrides: { ...EMPTY_OVERRIDES } };
}

/** True when the field holds a valid number that differs from the default. */
export function isCustom(form: SettingsForm, key: ConfigKey): boolean {
  const v = parseDecimal(form.overrides[key]);
  return typeof v === 'number' && v !== LEGACY_DEFAULT_CONFIG[key];
}

export type BuildResult = { ok: true; settings: EnergySettings } | { ok: false; errors: Record<string, string> };

/** Parses and validates the form. Values equal to a default are not stored as overrides. */
export function buildSettings(form: SettingsForm, base: EnergySettings): BuildResult {
  const errors: Record<string, string> = {};
  const num = (field: string, input: string): number | undefined => {
    const v = parseDecimal(input);
    if (v === 'invalid') errors[field] = 'Enter a number, e.g. 1.6';
    else if (v === null) errors[field] = 'Required';
    else return v;
    return undefined;
  };
  const low = num('proteinGPerKgRange.0', form.proteinLow);
  const high = num('proteinGPerKgRange.1', form.proteinHigh);

  const legacyConfig: Partial<LegacyConfig> = {};
  for (const f of CONFIG_FIELDS) {
    const v = parseDecimal(form.overrides[f.key]);
    if (v === 'invalid') errors[`legacyConfig.${f.key}`] = 'Enter a number, or leave empty for the default';
    else if (v !== null && v !== LEGACY_DEFAULT_CONFIG[f.key]) legacyConfig[f.key] = v;
  }
  if (Object.keys(errors).length > 0 || low === undefined || high === undefined) return { ok: false, errors };

  const parsed = EnergySettingsSchema.safeParse({
    ...base,
    goalOffsetKcal: form.goalOffsetKcal,
    proteinGPerKgRange: [low, high],
    legacyConfig,
  });
  if (parsed.success) return { ok: true, settings: parsed.data };
  for (const issue of parsed.error.issues) {
    const path = issue.path.join('.');
    errors[path] ??= issue.message;
  }
  return { ok: false, errors };
}

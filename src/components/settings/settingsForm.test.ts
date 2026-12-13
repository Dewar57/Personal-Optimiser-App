import { describe, expect, it } from 'vitest';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { buildSettings, formFromSettings, isCustom, resetOverrides } from './settingsForm.ts';

const base = DEFAULT_ENERGY_SETTINGS;

describe('settings form', () => {
  it('round-trips the defaults', () => {
    expect(buildSettings(formFromSettings(base), base)).toEqual({ ok: true, settings: base });
  });

  it('accepts a decimal comma and stores only values that differ from the default', () => {
    const form = formFromSettings(base);
    const result = buildSettings(
      { ...form, proteinLow: '1,8', overrides: { ...form.overrides, calFloor: '1600', alpha: '0.1' } },
      base,
    );
    expect(result).toEqual({
      ok: true,
      settings: { ...base, proteinGPerKgRange: [1.8, 2.0], legacyConfig: { calFloor: 1600 } },
    });
  });

  it('marks custom fields and resets them', () => {
    const form = formFromSettings({ ...base, legacyConfig: { energyDensity: 7000 } });
    expect(isCustom(form, 'energyDensity')).toBe(true);
    expect(isCustom(form, 'alpha')).toBe(false);
    const reset = resetOverrides(form);
    expect(isCustom(reset, 'energyDensity')).toBe(false);
    expect(buildSettings(reset, base)).toEqual({ ok: true, settings: base });
  });

  it('reports unparsable input by field', () => {
    const form = formFromSettings(base);
    const result = buildSettings({ ...form, proteinHigh: '', overrides: { ...form.overrides, alpha: 'fast' } }, base);
    expect(result).toEqual({
      ok: false,
      errors: { 'proteinGPerKgRange.1': 'Required', 'legacyConfig.alpha': 'Enter a number, or leave empty for the default' },
    });
  });

  it('reports schema bounds and a descending protein range', () => {
    const form = formFromSettings(base);
    const bounds = buildSettings({ ...form, overrides: { ...form.overrides, calFloor: '1500.5', energyDensity: '100' } }, base);
    expect(bounds.ok).toBe(false);
    if (!bounds.ok) expect(Object.keys(bounds.errors).sort()).toEqual(['legacyConfig.calFloor', 'legacyConfig.energyDensity']);

    const descending = buildSettings({ ...form, proteinLow: '2.2', proteinHigh: '1.6' }, base);
    expect(descending).toEqual({ ok: false, errors: { proteinGPerKgRange: 'protein range must be ascending' } });
  });
});

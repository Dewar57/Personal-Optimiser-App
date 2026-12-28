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
      { overrides: { ...form.overrides, calFloor: '1600', alpha: '0,2', baseFatPerKg: '1' } },
      { ...base, goalOffsetKcal: 275, proteinGPerKgRange: [1.8, 2.2] },
    );
    // The goal before the first dated change is not this form's to write.
    expect(result).toEqual({
      ok: true,
      settings: { ...base, goalOffsetKcal: 275, proteinGPerKgRange: [1.8, 2.2], legacyConfig: { calFloor: 1600, alpha: 0.2 } },
    });
  });

  it('has no field for the outlier threshold and the fallback intake, and leaves stored ones as they are', () => {
    const stored = { ...base, legacyConfig: { outlierThreshold: 0.2, baselineCals: 3000, alpha: 0.2 } };
    const form = formFromSettings(stored);
    expect(Object.keys(form.overrides)).not.toContain('outlierThreshold');
    expect(Object.keys(form.overrides)).not.toContain('baselineCals');
    expect(buildSettings(form, stored)).toEqual({ ok: true, settings: stored });
    expect(buildSettings(resetOverrides(form), stored)).toEqual({
      ok: true,
      settings: { ...base, legacyConfig: { outlierThreshold: 0.2, baselineCals: 3000 } },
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
    const result = buildSettings({ overrides: { ...form.overrides, alpha: 'fast' } }, base);
    expect(result).toEqual({
      ok: false,
      errors: { 'legacyConfig.alpha': 'Enter a number, or leave empty for the default' },
    });
  });

  it('reports schema bounds', () => {
    const form = formFromSettings(base);
    const bounds = buildSettings({ overrides: { ...form.overrides, calFloor: '1500.5', energyDensity: '100' } }, base);
    expect(bounds.ok).toBe(false);
    if (!bounds.ok) expect(Object.keys(bounds.errors).sort()).toEqual(['legacyConfig.calFloor', 'legacyConfig.energyDensity']);
  });
});

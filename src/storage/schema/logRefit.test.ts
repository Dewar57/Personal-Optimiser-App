import { describe, expect, it } from 'vitest';
import { focusPill, focusSkipped, focusTaken, maintain, tapeDay } from '../../test/logRefitFixtures.ts';
import { SITE_KEYS } from '../../types/body.ts';
import { BodyMeasurementSchema } from './body.ts';
import { EnergyGoalSchema } from './energyGoal.ts';
import { DEFAULT_ENERGY_SETTINGS, EnergySettingsSchema } from './settings.ts';
import { dailyEntryId, SupplementEntrySchema, SupplementSchema } from './supplement.ts';

const ok = (schema: { safeParse: (v: unknown) => { success: boolean } }, value: unknown) => schema.safeParse(value).success;

describe('EnergyGoalSchema', () => {
  it('has the same limits as the energy settings', () => {
    const patches = [
      {},
      { goalOffsetKcal: -1500 },
      { goalOffsetKcal: -1501 },
      { goalOffsetKcal: 1501 },
      { goalOffsetKcal: 0.5 },
      { proteinGPerKgRange: [2, 1.6] },
      { proteinGPerKgRange: [0.7, 2] },
      { proteinGPerKgRange: [0.8, 3.5] },
      { proteinGPerKgRange: [2, 2] },
    ];
    const goals = patches.map((p) => ok(EnergyGoalSchema, { ...maintain, ...p }));
    expect(goals).toEqual([true, true, false, false, false, false, false, true, true]);
    expect(patches.map((p) => ok(EnergySettingsSchema, { ...DEFAULT_ENERGY_SETTINGS, ...p }))).toEqual(goals);
  });

  it('needs a real date and knows no other fields', () => {
    expect(ok(EnergyGoalSchema, { ...maintain, date: '2026-02-30' })).toBe(false);
    expect(ok(EnergyGoalSchema, { ...maintain, legacyConfig: {} })).toBe(false);
  });
});

describe('BodyMeasurementSchema', () => {
  const withSite = (site: string, ...readingsCm: number[]) => ({
    ...tapeDay,
    sites: { [site]: { readingsCm, quality: 'measured', source: 'manual' } },
  });

  it('takes one or two readings', () => {
    expect(BodyMeasurementSchema.parse(tapeDay)).toEqual(tapeDay);
    expect(ok(BodyMeasurementSchema, withSite('waist'))).toBe(false);
    expect(ok(BodyMeasurementSchema, withSite('waist', 84, 85))).toBe(true);
    expect(ok(BodyMeasurementSchema, withSite('waist', 84, 85, 86))).toBe(false);
  });

  it.each(SITE_KEYS)('bounds both readings of %s', (site) => {
    const [min, max] = ['waist', 'chest', 'shoulders'].includes(site) ? [40, 200] : [10, 100];
    expect(ok(BodyMeasurementSchema, withSite(site, min, max))).toBe(true);
    expect(ok(BodyMeasurementSchema, withSite(site, min - 0.1))).toBe(false);
    expect(ok(BodyMeasurementSchema, withSite(site, min, max + 0.1))).toBe(false);
  });

  it('names the reading that is out of bounds', () => {
    const issue = BodyMeasurementSchema.safeParse(withSite('calfLeft', 38, 380)).error?.issues[0];
    expect(issue).toMatchObject({ path: ['sites', 'calfLeft', 'readingsCm', 1], message: 'must be at most 100 cm' });
  });

  it('needs a site, and knows no other ones', () => {
    expect(ok(BodyMeasurementSchema, { ...tapeDay, sites: {} })).toBe(false);
    expect(ok(BodyMeasurementSchema, withSite('neck', 38))).toBe(false);
  });

  it('takes a day without a note, but not an empty or very long one', () => {
    const { note, ...rest } = tapeDay;
    expect(note).toBeDefined();
    expect(ok(BodyMeasurementSchema, rest)).toBe(true);
    expect(ok(BodyMeasurementSchema, { ...tapeDay, note: ' ' })).toBe(false);
    expect(ok(BodyMeasurementSchema, { ...tapeDay, note: 'x'.repeat(501) })).toBe(false);
  });
});

describe('SupplementSchema', () => {
  it('leaves caffeine and ingredients not known when absent', () => {
    expect(SupplementSchema.parse(focusPill)).toEqual(focusPill);
    const { caffeineMgPerUnit, ingredients, ...plain } = focusPill;
    expect([caffeineMgPerUnit, ingredients]).not.toContain(undefined);
    expect(SupplementSchema.parse(plain)).toEqual(plain);
    expect(ok(SupplementSchema, { ...focusPill, caffeineMgPerUnit: null })).toBe(true);
    // An empty list would claim that there is nothing else in it.
    expect(ok(SupplementSchema, { ...focusPill, ingredients: [] })).toBe(false);
  });

  it('refuses a dose of 0, an unknown unit and an assumed dose', () => {
    expect(ok(SupplementSchema, { ...focusPill, usualDose: 0 })).toBe(false);
    expect(ok(SupplementSchema, { ...focusPill, doseUnit: 'scoop' })).toBe(false);
    expect(ok(SupplementSchema, { ...focusPill, doseQuality: 'assumed' })).toBe(false);
  });

  it('refuses an ingredient listed twice', () => {
    const [theanine] = focusPill.ingredients ?? [];
    expect(ok(SupplementSchema, { ...focusPill, ingredients: [theanine, { ...theanine, name: 'l-THEANIN' }] })).toBe(false);
  });

  it('refuses a usual dose that could not be logged', () => {
    expect(ok(SupplementSchema, { ...focusPill, usualDose: 10 })).toBe(true);
    expect(ok(SupplementSchema, { ...focusPill, usualDose: 11 })).toBe(false);
    expect(ok(SupplementSchema, { ...focusPill, ingredients: [{ name: 'X', perUnit: 50_001, unit: 'mg' }] })).toBe(false);
  });

  it('keeps ids short enough for the entry of a day to be synced (64 characters)', () => {
    const longest = 'x'.repeat(53);
    expect(ok(SupplementSchema, { ...focusPill, id: longest })).toBe(true);
    expect(dailyEntryId('2026-12-20', longest)).toHaveLength(64);
    expect(ok(SupplementSchema, { ...focusPill, id: `${longest}x` })).toBe(false);
  });
});

describe('SupplementEntrySchema', () => {
  it('takes a taken and a skipped entry', () => {
    expect(SupplementEntrySchema.parse(focusTaken)).toEqual(focusTaken);
    expect(SupplementEntrySchema.parse(focusSkipped)).toEqual(focusSkipped);
  });

  it('a skipped entry has no dose, time or caffeine, not even an unknown one', () => {
    for (const extra of [{ dose: 2 }, { time: null }, { caffeineMg: null }, { quality: 'measured' }]) {
      expect(ok(SupplementEntrySchema, { ...focusSkipped, ...extra })).toBe(false);
    }
  });

  it('a taken entry says when caffeine or time is not known', () => {
    expect(ok(SupplementEntrySchema, { ...focusTaken, time: null, caffeineMg: null })).toBe(true);
    const { caffeineMg, ...silent } = focusTaken;
    expect(caffeineMg).toBe(200);
    expect(ok(SupplementEntrySchema, silent)).toBe(false);
  });

  it('has the fixed id of its day and supplement, or a UUID; a skipped one only the fixed id', () => {
    const uuid = '6c1f5a2e-3b4d-4e5f-8a9b-0c1d2e3f4a5b';
    expect(ok(SupplementEntrySchema, { ...focusTaken, id: uuid })).toBe(true);
    expect(ok(SupplementEntrySchema, { ...focusSkipped, id: uuid })).toBe(false);
    expect(ok(SupplementEntrySchema, { ...focusTaken, id: focusSkipped.id })).toBe(false);
    expect(ok(SupplementEntrySchema, { ...focusTaken, supplementId: 'other' })).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { calculateMacros } from '../energy/legacy-ewma-v0/calculateMacros.ts';
import { LEGACY_DEFAULT_CONFIG } from '../energy/legacy-ewma-v0/config.ts';
import {
  calculateNutritionTargets,
  NUTRITION_TARGETS_DEFAULT_CONFIG,
  type NutritionTargetsInput,
} from './targets-v1.ts';

const cfg = NUTRITION_TARGETS_DEFAULT_CONFIG;
const base: NutritionTargetsInput = { weightKg: 80, targetKcal: 2100, isBulking: false, isTrainingDay: true };

describe('calculateNutritionTargets (nutrition-targets-v1)', () => {
  it('computes protein, fat and carb ranges from the legacy split at 1.6 and 2.0 g/kg', () => {
    const t = calculateNutritionTargets(base, cfg);
    // 1.6 g/kg: p 128, f 64 (0.8 g/kg training day), c (2100 − 512 − 576) / 4 = 253
    // 2.0 g/kg: p 160, f 64, c (2100 − 640 − 576) / 4 = 221
    expect(t.proteinG).toMatchObject({ value: 128, range: [128, 160], confidence: 'moderate' });
    expect(t.fatG).toMatchObject({ value: 64, range: [64, 64], confidence: 'low' });
    expect(t.carbsG).toMatchObject({ value: 253, range: [221, 253], confidence: 'low' });
  });

  it('matches legacy calculateMacros at each end of the protein range', () => {
    for (const isBulking of [false, true]) {
      for (const isTrainingDay of [false, true]) {
        for (const targetKcal of [1200, 1800, 2600, 3400]) {
          const input = { weightKg: 92.5, targetKcal, isBulking, isTrainingDay };
          const t = calculateNutritionTargets(input, cfg);
          const lo = calculateMacros(92.5, targetKcal, isBulking, isTrainingDay, 1.6, LEGACY_DEFAULT_CONFIG);
          const hi = calculateMacros(92.5, targetKcal, isBulking, isTrainingDay, 2.0, LEGACY_DEFAULT_CONFIG);
          expect(t.proteinG.value).toBe(lo.p);
          expect(t.proteinG.range).toEqual([Math.min(lo.p, hi.p), Math.max(lo.p, hi.p)]);
          expect(t.fatG.range).toEqual([Math.min(lo.f, hi.f), Math.max(lo.f, hi.f)]);
          expect(t.carbsG.range).toEqual([Math.min(lo.c, hi.c), Math.max(lo.c, hi.c)]);
        }
      }
    }
  });

  it('notes when a low kcal target squeezes fat but leaves protein intact', () => {
    // 95 kg, 1500 kcal, rest day. At 2.0 g/kg: p 190, fat cut to (1500 − 760) / 9 = 82 g, carbs 0.
    const t = calculateNutritionTargets({ ...base, weightKg: 95, targetKcal: 1500, isTrainingDay: false }, cfg);
    expect(t.proteinG).toMatchObject({ value: 152, range: [152, 190] });
    expect(t.carbsG).toMatchObject({ value: 9, range: [0, 9] });
    expect(t.fatG).toMatchObject({ value: 95, range: [82, 95] });
    expect(t.fatG.basis).toMatch(/fat reduced toward its minimum/);
    expect(t.proteinG.basis).not.toMatch(/reduced/);
  });

  it('notes when protein itself is reduced by the kcal target', () => {
    // 95 kg, 2.4 g/kg: fat hits its 76 g minimum, protein becomes (1500 − 684) / 4 = 204 g.
    const t = calculateNutritionTargets(
      { ...base, weightKg: 95, targetKcal: 1500, isTrainingDay: false },
      { ...cfg, proteinGPerKgRange: [1.6, 2.4] },
    );
    expect(t.proteinG.range).toEqual([152, 204]);
    expect(t.proteinG.basis).toMatch(/reduced by the kcal target/);
  });

  it('uses Trenda fibre: 14 g per 1000 kcal', () => {
    const t = calculateNutritionTargets(base, cfg);
    expect(t.fibreG.value).toBeCloseTo(29.4, 10);
    expect(t.fibreG.range).toBeUndefined();
    expect(t.fibreG.confidence).toBe('moderate');
    // Trenda displayed Math.round((targetCals / 1000) * 14).
    expect(Math.round(t.fibreG.value)).toBe(29);
  });

  it('uses Trenda water: 35–45 ml per kg', () => {
    const t = calculateNutritionTargets(base, cfg);
    expect(t.waterL.value).toBeCloseTo(2.8, 10);
    expect(t.waterL.range?.[0]).toBeCloseTo(2.8, 10);
    expect(t.waterL.range?.[1]).toBeCloseTo(3.6, 10);
    expect(t.waterL.confidence).toBe('low');
  });

  it('labels every target as assumed, versioned and explained', () => {
    const t = calculateNutritionTargets(base, cfg);
    for (const estimate of [t.proteinG, t.fatG, t.carbsG, t.fibreG, t.waterL]) {
      expect(estimate.quality).toBe('assumed');
      expect(estimate.algorithmVersion).toBe('nutrition-targets-v1');
      expect(estimate.basis.length).toBeGreaterThan(0);
    }
  });

  it('never makes hormone claims in its basis text (AGENTS rule 7)', () => {
    const t = calculateNutritionTargets(base, cfg);
    expect(t.fatG.basis).not.toMatch(/testosterone/i);
  });

  it('rejects invalid input and config', () => {
    expect(() => calculateNutritionTargets({ ...base, weightKg: 0 }, cfg)).toThrow(RangeError);
    expect(() => calculateNutritionTargets({ ...base, targetKcal: Number.NaN }, cfg)).toThrow(RangeError);
    expect(() => calculateNutritionTargets(base, { ...cfg, proteinGPerKgRange: [2.0, 1.6] })).toThrow(RangeError);
  });
});

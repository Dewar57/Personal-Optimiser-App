import { describe, expect, it } from 'vitest';
import { calculateMacros } from '../energy/legacy-ewma-v0/calculateMacros.ts';
import { LEGACY_DEFAULT_CONFIG } from '../energy/legacy-ewma-v0/config.ts';
import {
  calculateNutritionTargets,
  NUTRITION_TARGETS_DEFAULT_CONFIG,
  PROTEIN_CUT_NOTE,
  trendWeightConfidence,
  type NutritionTargetsInput,
} from './targets-v7.ts';

const cfg = NUTRITION_TARGETS_DEFAULT_CONFIG;
const base: NutritionTargetsInput = {
  weightKg: 80,
  targetKcal: 2100,
  isBulking: false,
  isCutting: true,
  isTrainingDay: true,
  tdeeConfidence: 'low',
  lastWeighInDate: '2026-12-18',
  today: '2026-12-20',
};

describe('calculateNutritionTargets (nutrition-targets-v7)', () => {
  it('computes protein, fat and carb ranges from the legacy split at 1.6 and 2.0 g/kg', () => {
    const t = calculateNutritionTargets(base, cfg);
    // 1.6 g/kg: p 128, f 64 (0.8 g/kg training day), c (2100 − 512 − 576) / 4 = 253
    // 2.0 g/kg: p 160, f 64, c (2100 − 640 − 576) / 4 = 221
    expect(t.proteinG).toMatchObject({ value: 128, range: [128, 160], rangeKind: 'target', evidence: 'moderate' });
    expect(t.fatG).toMatchObject({ value: 64, range: [64, 64], evidence: 'low' });
    expect(t.carbsG).toMatchObject({ value: 253, range: [221, 253], evidence: 'unknown' });
  });

  it('matches legacy calculateMacros at each end of the protein range', () => {
    for (const isBulking of [false, true]) {
      for (const isTrainingDay of [false, true]) {
        for (const targetKcal of [1200, 1800, 2600, 3400]) {
          const input = { ...base, weightKg: 92.5, targetKcal, isBulking, isCutting: !isBulking, isTrainingDay };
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
    expect(t.fibreG.rangeKind).toBeUndefined();
    expect(t.fibreG.evidence).toBe('moderate');
    // Trenda displayed Math.round((targetCals / 1000) * 14).
    expect(Math.round(t.fibreG.value)).toBe(29);
    expect(t.fibreG.basis).toContain('EFSA');
    expect(t.fibreG.basis).toContain('25 g/day');
  });

  it('uses Trenda water: 35–45 ml per kg', () => {
    const t = calculateNutritionTargets(base, cfg);
    expect(t.waterL.value).toBeCloseTo(2.8, 10);
    expect(t.waterL.range?.[0]).toBeCloseTo(2.8, 10);
    expect(t.waterL.range?.[1]).toBeCloseTo(3.6, 10);
    expect(t.waterL.basis).toMatch(/2\.5 L\/day for men, 2\.0 L\/day for women, counting water in food/);
    expect(t.waterL.evidence).toBe('low');
  });

  it('labels every target as assumed, versioned and explained', () => {
    const t = calculateNutritionTargets(base, cfg);
    for (const estimate of [t.proteinG, t.fatG, t.carbsG, t.fibreG, t.waterL]) {
      expect(estimate.quality).toBe('assumed');
      expect(estimate.algorithmVersion).toBe('nutrition-targets-v7');
      expect(estimate.basis.length).toBeGreaterThan(0);
    }
  });

  it('fat basis separates the 0.8 g/kg minimum from the day-type convention, values unchanged', () => {
    const cases: [boolean, boolean, number, number][] = [
      [false, true, 0.8, 64],
      [false, false, 1, 80],
      [true, true, 1, 80],
      [true, false, 1.2, 96],
    ];
    for (const [isBulking, isTrainingDay, perKg, grams] of cases) {
      const t = calculateNutritionTargets({ ...base, isBulking, isCutting: !isBulking, isTrainingDay, targetKcal: 4000 }, cfg);
      expect(t.fatG.value).toBe(grams);
      expect(t.fatG.basis).toContain(
        `0.8 g/kg minimum (nutritional constraint); ${perKg} g/kg on this day type is a Trenda default (convention)`,
      );
      expect(t.fatG.basis).toContain(`${isBulking ? 'bulk' : 'cut/maintain'}, ${isTrainingDay ? 'training' : 'rest'} day`);
    }
  });

  it('protein basis carries the owner-decision wording; values unchanged', () => {
    const t = calculateNutritionTargets(base, cfg);
    expect(t.proteinG.basis).toContain(
      '1.6 g/kg is where the average benefit levelled off, imprecisely; the range allows for individual variation',
    );
    expect(t.proteinG.evidence).toBe('moderate');
  });

  it('adds the note for a cut to the protein basis in a cut only, and changes nothing else (v7)', () => {
    expect(PROTEIN_CUT_NOTE).toBe('In a cut, aim for the upper part of the range (evidence: low).');
    const cut = calculateNutritionTargets(base, cfg);
    const maintain = calculateNutritionTargets({ ...base, isCutting: false }, cfg);
    const bulk = calculateNutritionTargets({ ...base, isCutting: false, isBulking: true }, cfg);
    expect(cut.proteinG.basis).toContain(`the range allows for individual variation. ${PROTEIN_CUT_NOTE} Confidence: `);
    expect(maintain.proteinG.basis).not.toContain('In a cut');
    expect(bulk.proteinG.basis).not.toContain('In a cut');
    // Values, range, evidence and confidence are those of a day at maintenance.
    expect(cut).toEqual({ ...maintain, proteinG: { ...maintain.proteinG, basis: cut.proteinG.basis } });
  });

  it('keeps the note for a cut when the kcal target reduces protein', () => {
    const t = calculateNutritionTargets(
      { ...base, weightKg: 95, targetKcal: 1500, isTrainingDay: false },
      { ...cfg, proteinGPerKgRange: [1.6, 2.4] },
    );
    expect(t.proteinG.basis).toContain(`; reduced by the kcal target. ${PROTEIN_CUT_NOTE} Confidence: the lower of`);
  });

  it('never makes hormone claims in its basis text (AGENTS rule 7)', () => {
    const t = calculateNutritionTargets(base, cfg);
    expect(t.fatG.basis).not.toMatch(/testosterone/i);
  });

  it('rejects invalid input and config', () => {
    expect(() => calculateNutritionTargets({ ...base, weightKg: 0 }, cfg)).toThrow(RangeError);
    expect(() => calculateNutritionTargets({ ...base, isBulking: true, isCutting: true }, cfg)).toThrow(RangeError);
    expect(() => calculateNutritionTargets({ ...base, targetKcal: Number.NaN }, cfg)).toThrow(RangeError);
    expect(() => calculateNutritionTargets(base, { ...cfg, proteinGPerKgRange: [2.0, 1.6] })).toThrow(RangeError);
    expect(() => calculateNutritionTargets(base, { ...cfg, recentWeighInDays: 0 })).toThrow(RangeError);
    expect(() => calculateNutritionTargets({ ...base, lastWeighInDate: '2026-12-21' }, cfg)).toThrow(RangeError);
  });
});

describe('evidence and confidence of targets (nutrition-targets-v7, Q2)', () => {
  const all = (t: ReturnType<typeof calculateNutritionTargets>) => [t.proteinG, t.fatG, t.carbsG, t.fibreG, t.waterL];

  it('evidence comes from the rule, whatever the inputs', () => {
    for (const tdeeConfidence of ['low', 'moderate'] as const) {
      for (const lastWeighInDate of ['2026-12-20', '2026-11-01']) {
        const t = calculateNutritionTargets({ ...base, tdeeConfidence, lastWeighInDate }, cfg);
        expect(all(t).map((e) => e.evidence)).toEqual(['moderate', 'low', 'unknown', 'moderate', 'low']);
      }
    }
  });

  it('calorie-based targets (carbs, fibre) take the TDEE confidence', () => {
    for (const tdeeConfidence of ['low', 'moderate'] as const) {
      const t = calculateNutritionTargets({ ...base, tdeeConfidence }, cfg);
      expect(t.carbsG.confidence).toBe(tdeeConfidence);
      expect(t.fibreG.confidence).toBe(tdeeConfidence);
      expect(t.fibreG.basis).toContain(`the TDEE estimate's (${tdeeConfidence})`);
    }
  });

  it('weight-based targets (protein, fat floor, water) are moderate with a recent weigh-in, even at low TDEE confidence', () => {
    const t = calculateNutritionTargets({ ...base, tdeeConfidence: 'low', lastWeighInDate: '2026-12-18' }, cfg);
    expect([t.proteinG, t.fatG, t.waterL].map((e) => e.confidence)).toEqual(['moderate', 'moderate', 'moderate']);
    expect(t.proteinG.basis).toContain('based on a weigh-in 2 days ago');
    expect(t.proteinG.basis).toContain('a convention');
  });

  it('weight-based targets are low without a weigh-in in the last 7 days', () => {
    const t = calculateNutritionTargets({ ...base, tdeeConfidence: 'moderate', lastWeighInDate: '2026-12-13' }, cfg);
    expect([t.proteinG, t.fatG, t.waterL].map((e) => e.confidence)).toEqual(['low', 'low', 'low']);
    expect(t.waterL.basis).toContain('7 days ago');
  });

  it('values do not change with the confidence inputs (same as v1)', () => {
    const a = calculateNutritionTargets({ ...base, tdeeConfidence: 'low', lastWeighInDate: '2026-10-01' }, cfg);
    const b = calculateNutritionTargets({ ...base, tdeeConfidence: 'moderate', lastWeighInDate: '2026-12-20' }, cfg);
    expect(all(a).map((e) => [e.value, e.range])).toEqual(all(b).map((e) => [e.value, e.range]));
  });

  it('protein and fat cut by the kcal target take the lower of weight and TDEE confidence', () => {
    // 95 kg, 1500 kcal, rest day: fat is squeezed (see above); 2.4 g/kg also cuts protein.
    const squeezed = { ...base, weightKg: 95, targetKcal: 1500, isTrainingDay: false, lastWeighInDate: '2026-12-20' };
    const t = calculateNutritionTargets(squeezed, { ...cfg, proteinGPerKgRange: [1.6, 2.4] });
    expect(t.fatG.confidence).toBe('low');
    expect(t.proteinG.confidence).toBe('low');
    expect(t.proteinG.basis).toContain('since the kcal target cuts it');
    expect(t.waterL.confidence).toBe('moderate');
    const bothModerate = calculateNutritionTargets({ ...squeezed, tdeeConfidence: 'moderate' }, cfg);
    expect(bothModerate.fatG.confidence).toBe('moderate');
  });
});

describe('trendWeightConfidence', () => {
  it('counts today and the 6 days before as the last 7 days', () => {
    expect(trendWeightConfidence('2026-12-20', '2026-12-20', 7)).toMatchObject({ confidence: 'moderate', daysAgo: 0 });
    expect(trendWeightConfidence('2026-12-14', '2026-12-20', 7)).toMatchObject({ confidence: 'moderate', daysAgo: 6 });
    expect(trendWeightConfidence('2026-12-13', '2026-12-20', 7)).toMatchObject({ confidence: 'low', daysAgo: 7 });
  });

  it('words the age of the weigh-in', () => {
    expect(trendWeightConfidence('2026-12-20', '2026-12-20', 7).basis).toContain('weigh-in today');
    expect(trendWeightConfidence('2026-12-19', '2026-12-20', 7).basis).toContain('weigh-in yesterday');
  });

  it('works across a month and year boundary, independent of the host time zone', () => {
    expect(trendWeightConfidence('2026-12-29', '2027-01-03', 7)).toMatchObject({ confidence: 'moderate', daysAgo: 5 });
  });

  it('uses the window it is given', () => {
    expect(trendWeightConfidence('2026-12-18', '2026-12-20', 2).confidence).toBe('low');
  });
});

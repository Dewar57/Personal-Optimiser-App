import { describe, expect, it } from 'vitest';
import { MISSING, type Reading } from '../../types/quality.ts';
import { amountInDose, amountInOtherDose, amountPerUnit, convertMass, dayCaffeine, supplementCaffeineDoses, type SupplementEntryInput } from './supplements.ts';

describe('supplement math', () => {
  it('divides a label value by the dose and gives it back', () => {
    expect(amountPerUnit(200, 2)).toBe(100);
    expect(amountPerUnit(0, 2)).toBe(0);
    for (const amount of [1, 80, 100, 250, 333.3, 1000]) {
      for (const dose of [0.3, 0.7, 1, 3, 5, 7, 1000]) expect(amountInDose(amountPerUnit(amount, dose), dose)).toBe(amount);
    }
  });

  it('never exceeds a stated share by the noise of binary fractions', () => {
    // Pure caffeine in g: exactly the most that the schema takes per unit.
    for (const g of [0.06, 0.1, 0.15, 0.2, 0.3, 0.7]) expect(amountPerUnit(convertMass(g, 'g', 'mg'), g)).toBe(1000);
  });

  it('converts between units of mass', () => {
    expect(convertMass(400, 'mg', 'g')).toBe(0.4);
    expect(convertMass(0.4, 'g', 'mg')).toBe(400);
    expect(convertMass(25, 'µg', 'mg')).toBe(0.025);
    expect(convertMass(0.1 + 0.2, 'mg', 'mg')).toBe(0.1 + 0.2);
  });

  it('scales an amount to another dose, and leaves it alone for the same one', () => {
    expect(amountInOtherDose(200, 2, 3)).toBe(300);
    expect(amountInOtherDose(100, 3, 1)).toBeCloseTo(33.333333, 5);
    expect(amountInOtherDose(0.1 + 0.2, 3, 3)).toBe(0.1 + 0.2);
  });
});

const taken = (caffeineMg: number | null, time: string | null = '07:30', quality: 'measured' | 'estimated' = 'measured'): SupplementEntryInput => ({
  status: 'taken',
  time,
  caffeineMg,
  quality,
});

describe('supplementCaffeineDoses', () => {
  it('gives a dose for each entry with caffeine, and none for a skipped one, a 0 or one not known', () => {
    expect(supplementCaffeineDoses([taken(200), taken(0), taken(null), { status: 'skipped' }, taken(80, null, 'estimated')])).toEqual([
      { time: '07:30', overMin: null, caffeineMg: { value: 200, quality: 'measured', source: 'supplement-log' } },
      { time: null, overMin: null, caffeineMg: { value: 80, quality: 'estimated', source: 'supplement-log' } },
    ]);
  });

  it('is the same with and without another ingredient (D36)', () => {
    const withTheanine = { ...taken(200), ingredients: [{ name: 'L-theanine', dose: 400, unit: 'mg' }] };
    expect(supplementCaffeineDoses([withTheanine])).toEqual(supplementCaffeineDoses([taken(200)]));
  });
});

describe('dayCaffeine', () => {
  const foods = (value: number, quality: 'estimated' | 'assumed'): Reading<number> => ({ value, quality, source: 'food-log' });

  it('adds both logs, at best estimated and never better than the foods', () => {
    expect(dayCaffeine(foods(90, 'estimated'), [taken(200), taken(100, '12:00')])).toEqual(foods(390, 'estimated'));
    expect(dayCaffeine(foods(90, 'assumed'), [taken(200)])).toEqual(foods(290, 'assumed'));
    expect(dayCaffeine(MISSING, [taken(200)])).toEqual({ value: 200, quality: 'estimated', source: 'supplement-log' });
  });

  it('adds nothing for one that is skipped or not known, and stays missing without any value', () => {
    expect(dayCaffeine(foods(90, 'assumed'), [taken(null), { status: 'skipped' }])).toEqual(foods(90, 'assumed'));
    expect(dayCaffeine(MISSING, [taken(null)])).toBe(MISSING);
    expect(dayCaffeine(MISSING, [])).toBe(MISSING);
  });
});

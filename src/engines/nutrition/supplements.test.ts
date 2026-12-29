import { describe, expect, it } from 'vitest';
import { amountInDose, amountPerUnit, convertMass } from './supplements.ts';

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
});

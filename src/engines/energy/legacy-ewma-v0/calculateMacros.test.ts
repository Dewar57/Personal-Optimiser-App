import { describe, expect, it } from 'vitest';
import { loadGolden } from '../../../test/golden.ts';
import { loadLegacyEngine } from '../../../test/legacyReference.ts';
import { calculateMacros } from './calculateMacros.ts';
import { LEGACY_DEFAULT_CONFIG } from './config.ts';

const golden = loadGolden();
const legacy = loadLegacyEngine().MathEngine;

describe('calculateMacros: golden parity (legacy-ewma-v0)', () => {
  golden.calculateMacros.forEach(({ input, output }, i) => {
    it(`case ${i}: ${JSON.stringify(input)}`, () => {
      const actual = calculateMacros(
        input.weight,
        input.targetCalories,
        input.isBulking,
        input.isTrainingDay,
        input.proteinMultiplier,
        LEGACY_DEFAULT_CONFIG,
      );
      expect(actual).toEqual(output);
    });
  });
});

describe('calculateMacros: differential tests against Trenda source', () => {
  const weights = [55, 80, 95.4, 130];
  const targets = [900, 1500, 1999, 2400, 3300];
  const multipliers = [1.6, 2.0, 2.4];
  for (const weight of weights) {
    for (const target of targets) {
      it(`${weight} kg at ${target} kcal, all goal/day/protein combinations`, () => {
        for (const isBulking of [false, true]) {
          for (const isTrainingDay of [false, true]) {
            for (const pm of multipliers) {
              const args = [weight, target, isBulking, isTrainingDay, pm] as const;
              expect(calculateMacros(...args, LEGACY_DEFAULT_CONFIG), JSON.stringify(args)).toEqual(
                legacy.calculateMacros(...args, { ...LEGACY_DEFAULT_CONFIG }),
              );
            }
          }
        }
      });
    }
  }
});

describe('calculateMacros: behaviour', () => {
  it('cuts fat before protein when the target is too low', () => {
    // 80 kg, 1.6 g/kg protein = 512 kcal; rest-day fat 80 g = 720 kcal; target 1100.
    // Fat drops to (1100 − 512) / 9 = 65.3 g, above the 64 g minimum; protein unchanged.
    expect(calculateMacros(80, 1100, false, false, 1.6, LEGACY_DEFAULT_CONFIG)).toEqual({ p: 128, f: 65, c: 0 });
  });

  it('reduces protein once fat is at its absolute minimum', () => {
    // 95 kg, 2.4 g/kg: fat floor 76 g; protein becomes (1500 − 684) / 4 = 204 g.
    expect(calculateMacros(95, 1500, false, false, 2.4, LEGACY_DEFAULT_CONFIG)).toEqual({ p: 204, f: 76, c: 0 });
  });
});

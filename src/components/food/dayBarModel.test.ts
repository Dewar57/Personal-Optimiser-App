import { describe, expect, it } from 'vitest';
import type { MacroEnergy, MacroPart } from '../../engines/nutrition/macroEnergy.ts';
import { barParts, MIN_PART, PART_GAP } from './dayBarModel.ts';

const split = (parts: Partial<Record<MacroPart, number>>, restKcal = 0): MacroEnergy => {
  const all = { protein: 0, carbs: 0, fat: 0, fibre: 0, ...parts };
  return {
    kcal: Object.values(all).reduce((a, b) => a + b, restKcal),
    parts: all,
    restKcal,
    alcoholKcal: 0,
    quality: 'estimated',
    algorithmVersion: 'macro-energy-v1',
  };
};
const names = (energy: MacroEnergy, height: number) => barParts(energy, height).map((p) => p.part);
/** Of the whole bar, with its gaps. */
const top = (energy: MacroEnergy, height: number) => {
  const last = barParts(energy, height).at(-1);
  return last ? last.bottom + last.height : 0;
};

const usual = split({ protein: 600, carbs: 840, fat: 585, fibre: 60 }, 55);

describe('barParts', () => {
  it('stands protein on the base line, then carbs, fat, fibre and the rest, 1 px apart', () => {
    const drawn = barParts(split({ protein: 500, carbs: 500, fat: 500, fibre: 100 }, 400), 54);
    expect(drawn.map((p) => p.part)).toEqual(['protein', 'carbs', 'fat', 'fibre', 'rest']);
    expect(drawn.map((p) => p.height)).toEqual([12.5, 12.5, 12.5, 2.5, 10]);
    expect(drawn.map((p) => p.bottom)).toEqual([0, 13.5, 27, 40.5, 44]);
  });

  it('draws fibre at least 2 px high, and the largest part gives the difference', () => {
    const drawn = barParts(usual, 44);
    expect(drawn.map((p) => p.part)).toEqual(['protein', 'carbs', 'fat', 'fibre']);
    expect(drawn[3]?.height).toBe(MIN_PART);
    expect(drawn[0]?.height).toBeCloseTo((600 / 2140) * 41, 9);
    expect(top(usual, 44)).toBeCloseTo(44, 9);
  });

  it('does not draw a rest under 2 px', () => {
    expect(names(usual, 44)).not.toContain('rest');
    expect(names(split({ protein: 500 }, 100), 40)).toEqual(['protein', 'rest']);
  });

  it('is all rest without known macros, also when it is very low', () => {
    expect(barParts(split({}, 1500), 30)).toEqual([{ part: 'rest', bottom: 0, height: 30 }]);
    expect(barParts(split({}, 20), 0.5)).toEqual([{ part: 'rest', bottom: 0, height: MIN_PART }]);
  });

  it('draws nothing without energy', () => {
    expect(barParts(split({}), 0)).toEqual([]);
    expect(names(split({ protein: 100, fat: 0.4 }), 20)).toEqual(['protein']);
  });

  it('keeps the height of the kcal at every height, with every part at least 2 px', () => {
    const energies = [usual, split({ protein: 40, carbs: 38, fat: 11, fibre: 11 }), split({ protein: 10, carbs: 10, fat: 10, fibre: 10 }, 10), split({ protein: 1, carbs: 2000, fat: 1, fibre: 1 }, 300)];
    for (const energy of energies) {
      for (let height = MIN_PART; height <= 60; height += 0.7) {
        const drawn = barParts(energy, height);
        expect(top(energy, height), String(height)).toBeCloseTo(height, 6);
        for (const { height: own } of drawn) expect(own).toBeGreaterThanOrEqual(MIN_PART - 1e-9);
        drawn.slice(1).forEach((p, i) => {
          expect(p.bottom - (drawn[i]?.bottom ?? 0) - (drawn[i]?.height ?? 0)).toBeCloseTo(PART_GAP, 9);
        });
      }
    }
  });
});

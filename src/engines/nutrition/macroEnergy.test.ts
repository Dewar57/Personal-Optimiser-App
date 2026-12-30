import { describe, expect, it } from 'vitest';
import type { PresentReading } from '../../types/quality.ts';
import type { EntryInput } from './foodMath.ts';
import { MACRO_ENERGY_VERSION, macroEnergy, type MacroEnergy } from './macroEnergy.ts';

const entry = (nutrients: Partial<EntryInput['nutrients']> & { kcal: number }, quality: EntryInput['quality'] = 'estimated'): EntryInput => ({
  time: null,
  nutrients: { proteinG: null, fatG: null, carbsG: null, fibreG: null, ...nutrients },
  quality,
});
const reading = (value: number, quality: PresentReading<number>['quality'] = 'estimated'): PresentReading<number> => ({ value, quality, source: 'food-log' });
/** Split against the total of the entries. */
const split = (...entries: EntryInput[]) => macroEnergy(entries, reading(entries.reduce((sum, e) => sum + e.nutrients.kcal, 0)));
const sum = ({ parts, restKcal }: MacroEnergy) => Object.values(parts).reduce((a, b) => a + b, restKcal);

const exact = entry({ kcal: 170, proteinG: 10, carbsG: 20, fatG: 5, fibreG: 2.5 });

describe('macroEnergy', () => {
  it('uses 4, 4, 9 and 2 kcal per g, and leaves no rest when they explain it all', () => {
    expect(split(exact)).toEqual({
      kcal: 170,
      parts: { protein: 40, carbs: 80, fat: 45, fibre: 5 },
      restKcal: 0,
      alcoholKcal: 0,
      quality: 'estimated',
      algorithmVersion: MACRO_ENERGY_VERSION,
    });
  });

  it('gives what the macros do not explain as the rest', () => {
    expect(split(entry({ kcal: 200, proteinG: 10, carbsG: 20, fatG: 5, fibreG: 0 }))).toMatchObject({ parts: { protein: 40, carbs: 80, fat: 45, fibre: 0 }, restKcal: 35 });
  });

  it('makes the parts smaller together when they explain more', () => {
    const result = split(entry({ kcal: 85, proteinG: 10, carbsG: 20, fatG: 5, fibreG: 2.5 }));
    expect(result.parts).toEqual({ protein: 20, carbs: 40, fat: 22.5, fibre: 2.5 });
    expect(result.restKcal).toBe(0);
    // A drink of 0 kcal with traces.
    expect(split(entry({ kcal: 0, proteinG: 0.3, carbsG: 0.1, fatG: 0, fibreG: 0 })).parts).toEqual({ protein: 0, carbs: 0, fat: 0, fibre: 0 });
  });

  it('never guesses a macro that is not known: its energy is in the rest', () => {
    expect(split(entry({ kcal: 250, proteinG: 10 }))).toMatchObject({ parts: { protein: 40, carbs: 0, fat: 0, fibre: 0 }, restKcal: 210 });
    expect(split(entry({ kcal: 250 }))).toMatchObject({ restKcal: 250 });
  });

  it('splits each entry by itself, so that one never explains the energy of another', () => {
    const tooMuch = entry({ kcal: 100, proteinG: 50, carbsG: 0, fatG: 0, fibreG: 0 });
    // Over the day 200 kcal of protein would fit into 350 kcal.
    expect(split(tooMuch, entry({ kcal: 250 }))).toMatchObject({ parts: { protein: 100 }, restKcal: 250 });
  });

  it('names known alcohol as a part of the rest, never more than the rest of its entry', () => {
    const beer = entry({ kcal: 210, proteinG: 2, carbsG: 18, fatG: 0, fibreG: 0, alcoholG: 18 });
    expect(split(beer)).toMatchObject({ parts: { protein: 8, carbs: 72 }, restKcal: 130, alcoholKcal: 126 });
    expect(split(entry({ kcal: 100, carbsG: 20, alcoholG: 10 }), entry({ kcal: 300 }))).toMatchObject({ restKcal: 320, alcoholKcal: 20 });
  });

  it('takes the kcal of the day log as the whole, with the logged food at its place (Q14)', () => {
    expect(macroEnergy([exact], reading(1500))).toMatchObject({ kcal: 1500, parts: { protein: 40, carbs: 80, fat: 45, fibre: 5 }, restKcal: 1330 });
    expect(macroEnergy([], reading(1500))).toMatchObject({ kcal: 1500, parts: { protein: 0 }, restKcal: 1500, alcoholKcal: 0 });
    // Less than the food logged: smaller together again.
    expect(macroEnergy([exact], reading(85))).toMatchObject({ parts: { protein: 20, carbs: 40, fat: 22.5, fibre: 2.5 }, restKcal: 0 });
  });

  it('always adds up to the kcal of the day', () => {
    const entries = [exact, entry({ kcal: 117.5, proteinG: 8.5, fatG: 3.75, carbsG: 12.25 }), entry({ kcal: 33.3, proteinG: 9.9 }), entry({ kcal: 250 })];
    const result = split(...entries);
    expect(sum(result)).toBeCloseTo(result.kcal, 9);
    expect(sum(macroEnergy(entries, reading(100)))).toBeCloseTo(100, 9);
  });

  it('has the quality of the weakest value, at best estimated', () => {
    expect(macroEnergy([entry({ kcal: 1 }, 'measured')], reading(1, 'measured')).quality).toBe('estimated');
    expect(split(exact, entry({ kcal: 1 }, 'assumed')).quality).toBe('assumed');
    expect(macroEnergy([], reading(1500, 'assumed')).quality).toBe('assumed');
  });
});

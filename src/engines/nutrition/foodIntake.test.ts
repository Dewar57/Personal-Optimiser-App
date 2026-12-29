import { describe, expect, it } from 'vitest';
import { energyDrinkEntry, mateEntry, milkEntry, quickAdd } from '../../test/foodFixtures.ts';
import { MISSING, type Reading } from '../../types/quality.ts';
import { FOOD_INTAKE_VERSION, foodIntake, isLowDay, LOW_DAY_KCAL, type FoodIntakeInput } from './foodIntake.ts';

const TODAY = '2026-12-21';
const manual: Reading<number> = { value: 2400, quality: 'estimated', source: 'manual' };
/** An entry with this energy, otherwise as the milk. */
const food = (kcal: number, id = 'food') => ({ ...milkEntry, id, nutrients: { ...milkEntry.nutrients, kcal } });
// 487.5 + 112.5 kcal, both `estimated`.
const entries = [food(487.5), energyDrinkEntry];
const foodTotal: Reading<number> = { value: 600, quality: 'estimated', source: 'food-log' };

const intake = (over: Partial<FoodIntakeInput> = {}): Reading<number> =>
  foodIntake({ date: '2026-12-20', today: TODAY, manualKcal: MISSING, entries, status: null, ...over });

describe('foodIntake (food-intake-v3)', () => {
  it('has a version', () => {
    expect(FOOD_INTAKE_VERSION).toBe('food-intake-v3');
  });

  describe('a past day', () => {
    it('uses the food total; no foodDays row counts as complete (rule 1, Q3)', () => {
      expect(intake()).toEqual(foodTotal);
      expect(intake({ status: 'complete' })).toEqual(foodTotal);
    });

    it('takes the quality of the weakest entry (rule 1)', () => {
      expect(intake({ entries: [...entries, quickAdd] })).toEqual({ value: 850, quality: 'assumed', source: 'food-log' });
    });

    it('is missing when marked incomplete, with or without a manual value or entries (rule 2)', () => {
      expect(intake({ status: 'incomplete' })).toEqual(MISSING);
      expect(intake({ status: 'incomplete', manualKcal: manual })).toEqual(MISSING);
      expect(intake({ status: 'incomplete', manualKcal: manual, entries: [] })).toEqual(MISSING);
    });

    it('uses the manual value without food entries, or stays missing (rule 3)', () => {
      expect(intake({ entries: [], manualKcal: manual })).toEqual(manual);
      expect(intake({ entries: [], manualKcal: manual, status: 'complete' })).toEqual(manual);
      expect(intake({ entries: [] })).toEqual(MISSING);
    });

    it('lets the food total win over a manual value (rule 4)', () => {
      expect(intake({ manualKcal: manual })).toEqual(foodTotal);
    });
  });

  describe('the current day (rule 5, Q11)', () => {
    it('is missing while being logged, never a partial total or the manual value', () => {
      expect(intake({ date: TODAY })).toEqual(MISSING);
      expect(intake({ date: TODAY, manualKcal: manual })).toEqual(MISSING);
    });

    it('counts once marked complete', () => {
      expect(intake({ date: TODAY, status: 'complete' })).toEqual(foodTotal);
    });

    it('stays missing when marked incomplete', () => {
      expect(intake({ date: TODAY, status: 'incomplete', manualKcal: manual })).toEqual(MISSING);
    });

    it('counts the next day without a mark', () => {
      expect(intake({ date: TODAY, today: '2026-12-22' })).toEqual(foodTotal);
    });

    it('counts a day logged only by hand as before', () => {
      expect(intake({ date: TODAY, entries: [], manualKcal: manual })).toEqual(manual);
    });
  });

  describe.each(['2026-12-20', TODAY])('a low day, %s (rule 6)', (date) => {
    const drinks = [mateEntry, { ...mateEntry, time: '14:00' }];

    it.each([
      ['only 0 kcal', drinks, 0, 'assumed'],
      ['a coffee with milk', [...drinks, food(15)], 15, 'assumed'],
      ['a breakfast', [food(300)], 300, 'estimated'],
      ['499 kcal in two entries', [food(249.5, 'a'), food(249.5, 'b')], 499, 'estimated'],
    ] as const)('%s: counts like a day without food entries until it is marked complete', (_, low, value, quality) => {
      const logged: Reading<number> = { value, quality, source: 'food-log' };
      expect(intake({ date, entries: low })).toEqual(MISSING);
      expect(intake({ date, entries: low, status: 'complete' })).toEqual(logged);
      expect(intake({ date, entries: low, status: 'incomplete' })).toEqual(MISSING);
      // A value typed into the day log counts until then.
      expect(intake({ date, entries: low, manualKcal: manual })).toEqual(manual);
      expect(intake({ date, entries: low, manualKcal: manual, status: 'complete' })).toEqual(logged);
      expect(intake({ date, entries: low, manualKcal: manual, status: 'incomplete' })).toEqual(MISSING);
    });

    it.each([500, 499.6, 499.5])('%s kcal, which the screens show as 500, is a day like any other', (kcal) => {
      const logged: Reading<number> = { value: kcal, quality: 'estimated', source: 'food-log' };
      expect(intake({ date, entries: [food(kcal)], manualKcal: manual })).toEqual(date === TODAY ? MISSING : logged);
      expect(intake({ date, entries: [food(kcal)], status: 'complete' })).toEqual(logged);
    });
  });
});

describe('isLowDay', () => {
  it('compares the whole kcal of the sum, not of each entry', () => {
    expect(LOW_DAY_KCAL).toBe(500);
    expect([0, 499, 499.4, 499.5, 499.6, 500].map((kcal) => isLowDay([food(kcal)]))).toEqual([true, true, true, false, false, false]);
    // Each shows as 125, the sum as 499.
    expect(isLowDay([1, 2, 3, 4].map((n) => food(124.8, String(n))))).toBe(true);
    expect(isLowDay([])).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { energyDrinkEntry, milkEntry, quickAdd } from '../../test/foodFixtures.ts';
import { MISSING, type Reading } from '../../types/quality.ts';
import { FOOD_INTAKE_VERSION, foodIntake, type FoodIntakeInput } from './foodIntake.ts';

const TODAY = '2026-12-21';
const manual: Reading<number> = { value: 2400, quality: 'estimated', source: 'manual' };
// 117.5 + 112.5 kcal, both `estimated`.
const entries = [milkEntry, energyDrinkEntry];
const foodTotal: Reading<number> = { value: 230, quality: 'estimated', source: 'food-log' };

const intake = (over: Partial<FoodIntakeInput> = {}): Reading<number> =>
  foodIntake({ date: '2026-12-20', today: TODAY, manualKcal: MISSING, entries, status: null, ...over });

describe('foodIntake (food-intake-v1)', () => {
  it('has a version', () => {
    expect(FOOD_INTAKE_VERSION).toBe('food-intake-v1');
  });

  describe('a past day', () => {
    it('uses the food total; no foodDays row counts as complete (rule 1, Q3)', () => {
      expect(intake()).toEqual(foodTotal);
      expect(intake({ status: 'complete' })).toEqual(foodTotal);
    });

    it('takes the quality of the weakest entry (rule 1)', () => {
      expect(intake({ entries: [milkEntry, quickAdd] })).toEqual({ value: 367.5, quality: 'assumed', source: 'food-log' });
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
});

import { describe, expect, it } from 'vitest';
import { DEFAULT_FOOD_SETTINGS, type FoodEntry } from '../../storage/schema/food.ts';
import { quickAdd } from '../../test/foodFixtures.ts';
import { buildQuickAdd, loggedQuickAddForm, newQuickAddForm, type QuickAddForm } from './quickAddModel.ts';

const build = (form: QuickAddForm, logged: FoodEntry | null = null) =>
  buildQuickAdd(quickAdd, form, DEFAULT_FOOD_SETTINGS, logged);
const withValues = (values: Partial<QuickAddForm['values']>, time: string | null = null): QuickAddForm => {
  const form = newQuickAddForm(time, null);
  return { ...form, values: { ...form.values, ...values } };
};

describe('buildQuickAdd', () => {
  it('needs only kcal; an empty macro is not known, a typed 0 is zero (rule 3)', () => {
    expect(build(withValues({ kcal: '250', proteinG: '10' }))).toEqual({ ok: true, entry: quickAdd });
    expect(build(withValues({ kcal: '250,5', fatG: '0' }))).toMatchObject({
      entry: { nutrients: { kcal: 250.5, proteinG: null, fatG: 0, carbsG: null, fibreG: null } },
    });
  });

  it('takes the meal of the time unless one was picked', () => {
    expect(build(withValues({ kcal: '1' }, '12:00'))).toMatchObject({ entry: { time: '12:00', meal: 'lunch' } });
    expect(build({ ...withValues({ kcal: '1' }, '12:00'), meal: 'dinner' })).toMatchObject({ entry: { meal: 'dinner' } });
  });

  it('names each field it cannot save', () => {
    expect(build(withValues({ proteinG: 'x' }))).toEqual({
      ok: false,
      errors: ['Energy: enter the kcal.', 'Protein: enter a number.'],
    });
    expect(build(withValues({ kcal: '10001', fibreG: '1001' }))).toEqual({
      ok: false,
      errors: ['Energy: must be at most 10000 kcal', 'Fibre: must be at most 1000 g'],
    });
  });

  it('gives a logged entry back unchanged, with values that have no field', () => {
    const beer: FoodEntry = {
      ...quickAdd,
      name: 'Pivo',
      time: '19:30',
      meal: 'old-meal',
      nutrients: { kcal: 212.5, proteinG: null, fatG: 0, carbsG: 17.25, fibreG: null, alcoholG: 20 },
    };
    expect(build(loggedQuickAddForm(beer), beer)).toEqual({ ok: true, entry: beer });
    expect(build(loggedQuickAddForm(quickAdd), quickAdd)).toEqual({ ok: true, entry: quickAdd });
  });
});

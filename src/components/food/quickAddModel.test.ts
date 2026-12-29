import { describe, expect, it } from 'vitest';
import { DEFAULT_FOOD_SETTINGS, type FoodEntry } from '../../storage/schema/food.ts';
import { quickAdd } from '../../test/foodFixtures.ts';
import {
  buildQuickAdd,
  convertedAlcoholG,
  loggedQuickAddForm,
  newQuickAddForm,
  withAlcoholUnit,
  type AlcoholFields,
  type QuickAddForm,
} from './quickAddModel.ts';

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

describe('alcohol of a quick add (g-4)', () => {
  const withAlcohol = (alcohol: Partial<AlcoholFields>): QuickAddForm => {
    const form = withValues({ kcal: '250' });
    return { ...form, alcohol: { ...form.alcohol, ...alcohol } };
  };
  const vol = (ml: string, percentVol: string) => withAlcohol({ unit: 'vol', ml, percentVol });
  const alcoholOf = (form: QuickAddForm, logged: FoodEntry | null = null) => {
    const result = build(form, logged);
    if (!result.ok) throw new Error(result.errors.join(' '));
    return result.entry.nutrients.alcoholG;
  };
  const beer: FoodEntry = { ...quickAdd, nutrients: { ...quickAdd.nutrients, alcoholG: 19.73, caffeineMg: 5 } };

  it('is not known when empty, never 0; a typed 0 is zero (rule 3)', () => {
    expect(alcoholOf(withAlcohol({}))).toBeUndefined();
    expect(alcoholOf(vol('', ' '))).toBeUndefined();
    expect(alcoholOf(withAlcohol({ g: '0' }))).toBe(0);
    expect(alcoholOf(vol('500', '0'))).toBe(0);
  });

  it('takes grams, or ml with % vol, and stores only the grams', () => {
    expect(alcoholOf(withAlcohol({ g: '19,7' }))).toBe(19.7);
    expect(alcoholOf(vol('500', '5'))).toBe(19.73);
    expect(convertedAlcoholG(vol('500', '5').alcohol)).toBe(19.73);
    expect(convertedAlcoholG(vol('500', '').alcohol)).toBeNull();
    expect(convertedAlcoholG(withAlcohol({ g: '20' }).alcohol)).toBeNull();
  });

  it('refuses one of ml and % vol without the other, and what is no number', () => {
    const errors = (form: QuickAddForm) => build(form);
    expect(errors(vol('500', ''))).toEqual({ ok: false, errors: ['Alcohol: enter the % vol too.'] });
    expect(errors(vol('', '5'))).toEqual({ ok: false, errors: ['Alcohol: enter the ml too.'] });
    expect(errors(vol('x', '101'))).toEqual({
      ok: false,
      errors: ['Alcohol: enter the ml as a number.', 'Alcohol: enter % vol from 0 to 100.'],
    });
    expect(errors(withAlcohol({ g: 'x' }))).toEqual({ ok: false, errors: ['Alcohol: enter a number.'] });
    expect(errors(withAlcohol({ g: '1001' }))).toEqual({ ok: false, errors: ['Alcohol: must be at most 1000 g'] });
  });

  it('counts only the fields of the picked unit, and takes the grams along', () => {
    expect(alcoholOf(withAlcohol({ g: '12', ml: '500' }))).toBe(12);
    expect(withAlcoholUnit(vol('500', '5').alcohol, 'g')).toMatchObject({ unit: 'g', g: '19.73' });
    expect(withAlcoholUnit(withAlcohol({ g: '12' }).alcohol, 'vol')).toMatchObject({ unit: 'vol', g: '12', ml: '' });
  });

  it('opens a logged entry in g; emptied, it is not known, and the caffeine stays', () => {
    const form = loggedQuickAddForm(beer);
    expect(form.alcohol).toEqual({ unit: 'g', g: '19.73', ml: '', percentVol: '' });
    expect(build(form, beer)).toEqual({ ok: true, entry: beer });
    expect(build({ ...form, alcohol: { ...form.alcohol, g: '' } }, beer)).toMatchObject({
      entry: { nutrients: { alcoholG: null, caffeineMg: 5 } },
    });
  });
});

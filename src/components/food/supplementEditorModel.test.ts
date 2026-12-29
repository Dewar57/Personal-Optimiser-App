import { describe, expect, it } from 'vitest';
import type { Supplement } from '../../storage/schema/supplement.ts';
import { focusPill } from '../../test/logRefitFixtures.ts';
import {
  buildSupplement,
  caffeinePerUnitText,
  caffeineText,
  doseChangeText,
  ingredientPerUnitText,
  ingredientText,
  newSupplementForm,
  supplementForm,
  supplementIssueText,
  supplementSummary,
  usualDoseText,
  withCaffeine,
  withIngredientRow,
  withNewIngredient,
  type SupplementForm,
} from './supplementEditorModel.ts';

/** Values that no typed amount gives back exactly. */
const odd: Supplement = {
  ...focusPill,
  usualDose: 3,
  caffeineMgPerUnit: 100 / 3,
  ingredients: [{ name: 'L-theanin', perUnit: 66.66666666666667, unit: 'mg' }],
};

function content(form: SupplementForm, base: Supplement | null) {
  const result = buildSupplement('s1', form, base);
  if (!result.ok) throw new Error(result.errors.join(' '));
  return result.content;
}
function errors(form: SupplementForm, base: Supplement | null = null) {
  const result = buildSupplement('s1', form, base);
  return result.ok ? [] : result.errors;
}
const row = (form: SupplementForm, i = 0) => {
  const found = form.ingredients[i];
  if (!found) throw new Error('No such row');
  return found;
};
/** Two pieces with what the test types. */
const typed: SupplementForm = { ...newSupplementForm(), name: ' Focus ', usualDose: '2', doseUnit: 'piece', doseQuality: 'measured' };

describe('a new supplement', () => {
  it('stores what is typed for the usual dose per unit', () => {
    let form = withNewIngredient(withCaffeine(typed, '200', null));
    form = withIngredientRow(form, 0, { name: 'L-theanin', typed: '0,5', unit: 'g' }, null);
    expect(usualDoseText(form)).toBe('2 pieces');
    expect(caffeinePerUnitText(form, null)).toBe('= 100 mg per piece');
    expect(ingredientPerUnitText(row(form), form, null)).toBe('= 0.25 g per piece');
    expect(content(form, null)).toEqual({
      id: 's1',
      name: 'Focus',
      doseUnit: 'piece',
      usualDose: 2,
      doseQuality: 'measured',
      caffeineMgPerUnit: 100,
      ingredients: [{ name: 'L-theanin', perUnit: 0.25, unit: 'g' }],
      daily: false,
      archived: false,
    });
  });

  it('keeps empty as not known, and 0 as 0', () => {
    // A row that was added and not used is left out.
    const empty = content(withNewIngredient(typed), null);
    expect(empty).not.toHaveProperty('caffeineMgPerUnit');
    expect(empty).not.toHaveProperty('ingredients');
    expect(caffeinePerUnitText(typed, null)).toBeNull();
    expect(content(withCaffeine(typed, '0', null), null).caffeineMgPerUnit).toBe(0);
  });

  it('takes typed amounts for the dose that is there in the end', () => {
    // The dose is typed after the caffeine, digit by digit.
    let form = withCaffeine({ ...typed, usualDose: '' }, '150', null);
    expect(caffeinePerUnitText(form, null)).toBeNull();
    for (const usualDose of ['1', '12']) form = { ...form, usualDose };
    expect(caffeineText(form, null)).toBe('150');
    expect(caffeinePerUnitText(form, null)).toBe('= 12.5 mg per piece');
  });

  it('names what is missing or wrong', () => {
    expect(errors(newSupplementForm())).toEqual([
      'Name: enter a name.',
      'Usual dose: enter a number above 0.',
      'Usual dose: pick a unit.',
      'Usual dose: pick how it is known.',
    ]);
    expect(errors(withCaffeine(typed, 'x', null))).toEqual(['Caffeine: enter a number.']);
    const added = withNewIngredient(typed);
    expect(errors(withIngredientRow(added, 0, { name: 'L-theanin' }, null))).toEqual(['L-theanin: enter an amount above 0, or remove it.']);
    expect(errors(withIngredientRow(added, 0, { name: 'L-theanin', typed: '0' }, null))).toHaveLength(1);
    expect(errors(withIngredientRow(added, 0, { typed: '20' }, null))).toEqual(['Ingredient of 20 mg: enter a name.']);
    expect(supplementIssueText({ path: 'ingredients.0.perUnit', message: 'must be more than 0' }, [{ name: 'Zinek', perUnit: 1, unit: 'mg' }])).toBe(
      'Zinek: must be more than 0.',
    );
  });
});

describe('a stored supplement', () => {
  it('keeps the exact values when nothing is changed', () => {
    const form = supplementForm(odd);
    expect(caffeineText(form, odd)).toBe('100');
    expect(ingredientText(row(form), form, odd)).toBe('200');
    expect(content(form, odd)).toMatchObject({ caffeineMgPerUnit: odd.caffeineMgPerUnit, ingredients: odd.ingredients });
    // Null and absent both mean not known, and each stays as it is.
    expect(content(supplementForm({ ...odd, caffeineMgPerUnit: null }), { ...odd, caffeineMgPerUnit: null }).caffeineMgPerUnit).toBeNull();
  });

  it('keeps the exact values when a field is typed in and put back', () => {
    let form = withCaffeine(supplementForm(odd), '10', odd);
    form = withCaffeine(form, '100', odd);
    form = withIngredientRow(form, 0, { typed: '' }, odd);
    expect(errors(form, odd)).toEqual(['L-theanin: enter an amount above 0, or remove it.']);
    form = withIngredientRow(form, 0, { typed: '200' }, odd);
    expect(content({ ...form, usualDose: '5' }, odd)).toMatchObject({ caffeineMgPerUnit: odd.caffeineMgPerUnit, ingredients: odd.ingredients });
  });

  it('keeps the value per unit when the usual dose changes, and says so', () => {
    let form = supplementForm(odd);
    expect(doseChangeText(form, odd)).toBeNull();
    // Emptied on the way: the fields do not lose their values.
    form = { ...form, usualDose: '' };
    expect(caffeineText(form, odd)).toBe('100');
    form = { ...form, usualDose: '6' };
    expect(caffeineText(form, odd)).toBe('200');
    expect(ingredientText(row(form), form, odd)).toBe('400');
    expect(caffeinePerUnitText(form, odd)).toBe('= 33.33 mg per piece');
    expect(doseChangeText(form, odd)).toContain('What is stored per piece stays');
    expect(content(form, odd)).toMatchObject({ usualDose: 6, caffeineMgPerUnit: odd.caffeineMgPerUnit, ingredients: odd.ingredients });
  });

  it('takes an amount typed after that for the new dose, and leaves the others', () => {
    const form = withCaffeine({ ...supplementForm(odd), usualDose: '6' }, '150', odd);
    expect(content(form, odd)).toMatchObject({ caffeineMgPerUnit: 25, ingredients: odd.ingredients });
  });

  it('keeps the amount of the dose when its unit changes, in either order, and asks to check it', () => {
    const powder: Supplement = { ...focusPill, doseUnit: 'g', usualDose: 5, caffeineMgPerUnit: 10, ingredients: undefined };
    const unitFirst = { ...{ ...supplementForm(powder), doseUnit: 'mg' as const }, usualDose: '5000' };
    const doseFirst = { ...{ ...supplementForm(powder), usualDose: '5000' }, doseUnit: 'mg' as const };
    for (const form of [unitFirst, doseFirst]) {
      expect(caffeineText(form, powder)).toBe('50');
      expect(caffeinePerUnitText(form, powder)).toBe('= 0.01 mg per mg');
      expect(doseChangeText(form, powder)).toContain('check them');
      expect(content(form, powder).caffeineMgPerUnit).toBe(0.01);
      // Back to the stored unit and dose: as stored.
      expect(content({ ...form, doseUnit: 'g', usualDose: '5' }, powder).caffeineMgPerUnit).toBe(10);
    }
  });

  it('shows a stored ingredient in another unit as the same amount, a typed one as typed', () => {
    let form = withIngredientRow(supplementForm(focusPill), 0, { unit: 'g' }, focusPill);
    expect(ingredientText(row(form), form, focusPill)).toBe('0.4');
    expect(content(form, focusPill).ingredients).toEqual([{ name: 'L-theanin', perUnit: 0.2, unit: 'g' }]);
    form = withIngredientRow(form, 0, { typed: '3' }, focusPill);
    form = withIngredientRow(form, 0, { unit: 'mg' }, focusPill);
    expect(content(form, focusPill).ingredients).toEqual([{ name: 'L-theanin', perUnit: 1.5, unit: 'mg' }]);
  });

  it('can lose its caffeine, and stays archived', () => {
    const archived = { ...focusPill, archived: true };
    const saved = content(withCaffeine(supplementForm(archived), '', archived), archived);
    expect(saved).not.toHaveProperty('caffeineMgPerUnit');
    expect(saved.archived).toBe(true);
  });
});

it('sums a supplement up for its usual dose', () => {
  expect(supplementSummary(focusPill)).toBe('2 pieces, measured · daily · caffeine 200 mg · L-theanin 400 mg');
  expect(supplementSummary({ ...focusPill, usualDose: 1, doseUnit: 'g', doseQuality: 'estimated', daily: false, archived: true, caffeineMgPerUnit: null, ingredients: undefined })).toBe(
    '1 g, estimated · archived',
  );
});

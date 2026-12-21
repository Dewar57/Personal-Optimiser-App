import { describe, expect, it } from 'vitest';
import type { Food } from '../../storage/schema/food.ts';
import { fdcOats, labelMilk, porridge } from '../../test/foodFixtures.ts';
import {
  buildRecipe,
  newRecipeDraft,
  recipeDraftOf,
  recipePreview,
  recipesOfDensities,
  withIngredient,
  withIngredients,
  type RecipeForm,
} from './recipeEditorModel.ts';

const juice: Food = { ...labelMilk, id: 'juice', name: 'Džus', densityGPerMl: null, densityQuality: undefined };
const foods = new Map([fdcOats, labelMilk, juice, porridge].map((f) => [f.id, f]));

const form = (rows: [foodId: string, amount: string, unit?: 'g' | 'ml'][], change: Partial<RecipeForm> = {}): RecipeForm => ({
  ...newRecipeDraft('r').form,
  name: 'Kaše',
  ingredients: rows.map(([foodId, amount, unit = null]) => ({ foodId, amount, unit })),
  ...change,
});
const errorsOf = (f: RecipeForm) => {
  const result = buildRecipe('r', f, foods);
  return result.ok ? [] : result.errors;
};
const ASKS_WEIGHT = 'The weight of Džus is not known. Enter the cooked weight, the raw total weight, or the density.';

describe('buildRecipe', () => {
  it('makes a recipe, each amount in the food’s own unit unless picked', () => {
    const typed = form([[fdcOats.id, '80'], [labelMilk.id, '250'], [labelMilk.id, '10,3', 'g']], {
      nameEn: ' Porridge ',
      cookedYield: '360',
      servings: [{ label: '1 porce', amount: '180' }],
    });
    expect(buildRecipe('r', typed, foods)).toEqual({
      ok: true,
      content: {
        id: 'r',
        name: 'Kaše',
        nameEn: 'Porridge',
        servings: [{ label: '1 porce', amount: 180, unit: 'g' }],
        recipe: {
          ingredients: [
            { foodId: fdcOats.id, amount: 80, unit: 'g' },
            { foodId: labelMilk.id, amount: 250, unit: 'ml' },
            { foodId: labelMilk.id, amount: 10.3, unit: 'g' },
          ],
          rawTotalG: null,
          cookedYieldG: 360,
        },
      },
      densities: new Map(),
    });
  });

  it('gives back an unchanged stored recipe, without a raw total that can be computed', () => {
    const { form: stored } = recipeDraftOf(porridge, foods);
    expect(stored.rawTotal).toBe('');
    const result = buildRecipe(porridge.id, stored, foods);
    expect(result).toMatchObject({ ok: true, content: { name: porridge.name, servings: porridge.servings, recipe: { ...porridge.recipe, rawTotalG: null } } });
  });

  it('asks for a weight or the density of a drink without one, and takes any of the three (Q27)', () => {
    const rows: [string, string][] = [[fdcOats.id, '80'], ['juice', '200']];
    expect(errorsOf(form(rows))).toEqual([ASKS_WEIGHT]);
    expect(buildRecipe('r', form(rows, { cookedYield: '250' }), foods)).toMatchObject({ ok: true, content: { recipe: { rawTotalG: null, cookedYieldG: 250 } } });
    expect(buildRecipe('r', form(rows, { rawTotal: '290' }), foods)).toMatchObject({ ok: true, content: { recipe: { rawTotalG: 290 } } });
    const weighed = form(rows, { densities: { juice: '1,05' }, densityQualities: { juice: 'measured' } });
    expect(buildRecipe('r', weighed, foods)).toMatchObject({
      ok: true,
      densities: new Map([['juice', { densityGPerMl: 1.05, densityQuality: 'measured' }]]),
    });
  });

  it('asks how a typed density was found; until then its numbers count as assumed (Q60)', () => {
    const typed = form([['juice', '200'], ['juice', '50']], { densities: { juice: '1.05' } });
    expect(errorsOf(typed)).toEqual(['Džus: pick whether the density is weighed or an estimate.']);
    expect(recipePreview(typed, foods).values?.fields.quality).toBe('assumed');
    const picked: RecipeForm = { ...typed, densityQualities: { juice: 'measured' } };
    expect(errorsOf(picked)).toEqual([]);
    expect(recipePreview(picked, foods).values?.fields.quality).toBe('estimated');
  });

  it('keeps a weighed raw total of a stored recipe', () => {
    const stored: Food = { ...porridge, recipe: { ingredients: [{ foodId: 'juice', amount: 200, unit: 'ml' }], rawTotalG: 205 } };
    expect(recipeDraftOf(stored, foods).form.rawTotal).toBe('205');
  });

  it('clears a typed raw total when the ingredients change (Q58)', () => {
    const typed = form([['juice', '200']], { rawTotal: '205', cookedYield: '180' });
    expect(withIngredients(typed, [])).toEqual({ ...typed, ingredients: [], rawTotal: '' });
    const draft = { ...newRecipeDraft('r'), form: typed };
    expect(withIngredient(draft, fdcOats.id).form).toMatchObject({ rawTotal: '', cookedYield: '180' });
  });

  it('refuses a raw total below the known ingredient weights (Q58)', () => {
    const rows: [string, string][] = [[fdcOats.id, '80'], ['juice', '200']];
    const TOO_LOW = 'Raw total weight: it is below the weight of the ingredients that is known. Weigh again, or correct an amount.';
    expect(errorsOf(form(rows, { rawTotal: '79' }))).toEqual([TOO_LOW]);
    expect(errorsOf(form(rows, { rawTotal: '79', cookedYield: '250' }))).toEqual([TOO_LOW]);
    expect(recipePreview(form(rows, { rawTotal: '79' }), foods)).toEqual({ values: null, needs: [TOO_LOW], asksRawTotal: true });
    expect(errorsOf(form(rows, { rawTotal: '80' }))).toEqual([]);
  });

  it('needs the density for grams of a drink, whatever the cooked weight', () => {
    expect(errorsOf(form([['juice', '200', 'g']], { cookedYield: '100' }))).toEqual(['Džus: enter its density, or the amount in ml.']);
    expect(errorsOf(form([[fdcOats.id, '20', 'ml']], { cookedYield: '100' }))).toEqual([
      'Ovesné vločky: its values are per 100 g, so enter the amount in g.',
    ]);
  });

  it('says everything that is missing or not a number', () => {
    expect(errorsOf(form([], { name: ' ' }))).toEqual(['Name: enter a name.', 'Ingredients: add at least one food.']);
    expect(errorsOf(form([[fdcOats.id, '']]))).toEqual(['Ovesné vločky: enter an amount above 0 and up to 5000 g.']);
    expect(errorsOf(form([['gone', '5']]))).toEqual([
      'An ingredient is no longer in the library. Remove it, and add another food for it.',
    ]);
    expect(errorsOf(form([['juice', '5']], { cookedYield: '0', rawTotal: 'x', densities: { juice: '9' } }))).toEqual([
      'Džus: enter a density from 0.3 to 2.5 g/ml, or leave it empty.',
      'Cooked weight: enter a number above 0, or leave it empty.',
      'Raw total weight: enter a number above 0, or leave it empty.',
      ASKS_WEIGHT,
    ]);
  });
});

describe('recipesOfDensities', () => {
  const punch = (id: string, rawTotalG: number, extra: string[] = []): Food => ({
    ...porridge,
    id,
    name: id,
    recipe: { ingredients: ['juice', ...extra].map((foodId) => ({ foodId, amount: 200, unit: 'ml' })), rawTotalG },
  });
  const library = new Map([...foods.values(), punch('a', 205), punch('b', 205), punch('c', 205, ['gone'])].map((f) => [f.id, f]));
  const draft = (id: string, density: string) => ({ ...newRecipeDraft(id), form: form([['juice', '100']], { densities: { juice: density } }) });

  it('counts the other recipes a typed density recomputes, and names those it cannot (Q59)', () => {
    expect(recipesOfDensities(draft('r', '1.05'), library)).toEqual({ updatable: 2, kept: ['c'] });
    expect(recipesOfDensities(draft('a', '1.05'), library)).toEqual({ updatable: 1, kept: ['c'] });
    expect(recipesOfDensities(draft('r', ''), library)).toEqual({ updatable: 0, kept: [] });
    expect(recipesOfDensities(draft('r', '9'), library)).toEqual({ updatable: 0, kept: [] });
  });
});

describe('recipePreview', () => {
  it('computes per 100 g of the dish and names the foods without a value (Q26)', () => {
    const { values, needs, asksRawTotal } = recipePreview(form([[fdcOats.id, '80'], [labelMilk.id, '250']], { cookedYield: '360' }), foods);
    expect(values?.fields.nutrients.kcal).toBeCloseTo((379 * 0.8 + 47 * 2.5) / 3.6, 5);
    expect(values?.fields.nutrients.fibreG).toBeNull();
    expect(values?.unknownIn.fibreG).toEqual([labelMilk.id]);
    expect([needs, asksRawTotal]).toEqual([[], false]);
  });

  it('is empty and quiet while the amounts are typed, then says what is needed', () => {
    const empty = { values: null, needs: [], asksRawTotal: false };
    expect(recipePreview(form([]), foods)).toEqual(empty);
    expect(recipePreview(form(withIngredient(newRecipeDraft('r'), fdcOats.id).form.ingredients.map((i) => [i.foodId, i.amount])), foods)).toEqual(empty);
    expect(recipePreview(form([['juice', '200']]), foods)).toEqual({ values: null, needs: [ASKS_WEIGHT], asksRawTotal: true });
    expect(recipePreview(form([['juice', '200']], { rawTotal: '205' }), foods)).toMatchObject({
      values: { fields: { recipe: { rawTotalG: 205 } } },
      // The field stays while it is typed in.
      asksRawTotal: true,
    });
  });
});

// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { freshDb } from '../../test/db.ts';
import { fdcOats, labelMilk, milkEntry, noSeed, porridge } from '../../test/foodFixtures.ts';
import { FoodScreen } from './FoodScreen.tsx';

const NOW = new Date('2026-12-20T11:30:00Z');
const juice: Food = { ...labelMilk, id: 'juice', name: 'Džus', densityGPerMl: null, densityQuality: undefined };
const porridgeEntry: FoodEntry = {
  ...milkEntry,
  id: 'entry-porridge',
  foodId: porridge.id,
  name: porridge.name,
  amount: 100,
  unit: 'g',
  source: 'recipe',
  foodRevision: 1,
};

beforeEach(() => {
  window.location.hash = '#/food/library';
  window.dispatchEvent(new HashChangeEvent('hashchange'));
});
afterEach(cleanup);

async function setup(entries: FoodEntry[] = []) {
  const db = freshDb();
  await db.foods.bulkPut([fdcOats, labelMilk, juice, porridge]);
  await db.foodEntries.bulkPut(entries);
  const user = userEvent.setup();
  let n = 0;
  render(<FoodScreen seed={noSeed} db={db} now={NOW} timeZone="Europe/Prague" newId={() => `new-${String(++n)}`} />);
  await library();
  return { db, user };
}

const library = () => screen.findByRole('heading', { name: 'Food library' });
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const field = (name: string) => screen.findByLabelText<HTMLInputElement>(new RegExp(`^${name}`));
const nutrition = () => screen.getByRole('group', { name: 'Recipe nutrition' }).textContent;
const alert = () => screen.getByRole('alert').textContent;
type User = ReturnType<typeof userEvent.setup>;

async function add(user: User, query: string, name: string, amount: string) {
  await user.type(screen.getByLabelText('Add an ingredient'), query);
  await user.click(button(`Add ${name}`));
  // The amount is focused, ready to type.
  expect(document.activeElement).toBe(screen.getByLabelText(`Amount of ${name}`));
  await user.keyboard(amount);
}
async function retype(user: User, name: string, value: string) {
  const input = await field(name);
  await user.clear(input);
  await user.type(input, value);
}

describe('recipe editor', () => {
  it('makes a recipe from foods, with live nutrients per 100 g of the cooked dish', async () => {
    const { db, user } = await setup();
    await user.click(button('New recipe'));
    await user.type(await field('Name'), 'Kaše');
    await add(user, 'vlocky', 'Ovesné vločky', '80');
    await add(user, 'mleko', 'Mléko polotučné', '250');
    expect(screen.getByText('Raw total: 337.5 g')).toBeTruthy();
    expect(nutrition()).toContain('125 kcal · estimated · divided by the raw weight');
    await user.type(await field('Cooked weight'), '360');
    expect(nutrition()).toContain('117 kcal · estimated · divided by the cooked weight');
    // Q26: named, not hidden.
    expect(nutrition()).toContain('Fibre: not known (no value in Mléko polotučné)');
    await user.click(button('Add serving'));
    await user.type(screen.getByLabelText('Serving 1 name'), '1 porce');
    await user.type(screen.getByLabelText('Serving 1 amount'), '180');
    await user.click(button('Save'));
    await library();
    expect(await db.foods.where('name').equals('Kaše').first()).toMatchObject({
      kind: 'recipe',
      source: 'recipe',
      quality: 'estimated',
      nutrients: { fibreG: null },
      servings: [{ label: '1 porce', amount: 180, unit: 'g' }],
      recipe: {
        ingredients: [
          { foodId: fdcOats.id, amount: 80, unit: 'g' },
          { foodId: labelMilk.id, amount: 250, unit: 'ml' },
        ],
        rawTotalG: 337.5,
        cookedYieldG: 360,
      },
      revision: 1,
    });
  });

  it('offers foods only, no recipes (Q50)', async () => {
    const { user } = await setup();
    await user.click(button('New recipe'));
    await field('Name');
    await user.type(screen.getByLabelText('Add an ingredient'), 'ovesn');
    const results = within(screen.getByRole('list', { name: 'Results' }));
    expect(results.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Add Ovesné vločky']);
  });

  it('asks for a weight or the density of a drink without one, and saves the density with it (Q27)', async () => {
    const { db, user } = await setup();
    await user.click(button('New recipe'));
    await user.type(await field('Name'), 'Punč');
    await add(user, 'dzus', 'Džus', '200');
    expect(nutrition()).toContain('The weight of Džus is not known.');
    await user.click(button('Save'));
    expect(alert()).toContain('Enter the cooked weight, the raw total weight, or the density.');
    await user.type(await field('Raw total'), '205');
    expect(nutrition()).toContain('46 kcal');
    await user.type(screen.getByLabelText('Density of Džus'), '1.05');
    expect(screen.getByText('Raw total: 210 g')).toBeTruthy();
    await user.click(button('Save'));
    expect(alert()).toBe('Džus: pick whether the density is weighed or an estimate.');
    await user.click(button('Estimate'));
    expect(nutrition()).toContain('assumed');
    await user.click(button('Save'));
    await library();
    expect(await db.foods.get('juice')).toMatchObject({ densityGPerMl: 1.05, densityQuality: 'assumed', quality: 'measured' });
    expect((await db.foods.where('name').equals('Punč').first())?.recipe).toMatchObject({ rawTotalG: 210 });
  });

  it('clears a typed raw total when an amount changes (Q58)', async () => {
    const { user } = await setup();
    await user.click(button('New recipe'));
    await field('Name');
    await add(user, 'dzus', 'Džus', '200');
    await user.type(await field('Raw total'), '205');
    expect(nutrition()).toContain('46 kcal');
    await user.type(screen.getByLabelText('Amount of Džus'), '0');
    expect((await field('Raw total')).value).toBe('');
    expect(nutrition()).toContain('The weight of Džus is not known.');
  });

  it('says how many other recipes a typed density recomputes, and does it (Q59)', async () => {
    const { db, user } = await setup();
    const punch: Food = { ...porridge, id: 'punch', name: 'Punč', recipe: { ingredients: [{ foodId: 'juice', amount: 100, unit: 'ml' }], rawTotalG: 99 } };
    await db.foods.put(punch);
    await user.click(button('New recipe'));
    await user.type(await field('Name'), 'Svařák');
    await add(user, 'dzus', 'Džus', '200');
    expect(screen.queryByText(/other recipe/)).toBeNull();
    await user.type(screen.getByLabelText('Density of Džus'), '1.05');
    expect(
      screen.getByText(/^Saving the density also recomputes 1 other recipe; a raw total weighed there is replaced by the computed one\./),
    ).toBeTruthy();
    await user.click(button('Weighed'));
    await user.click(button('Save'));
    await library();
    expect((await db.foods.get('punch'))?.recipe?.rawTotalG).toBe(105);
  });

  it('asks before saving over a version that sync brought in; discarding the changes shows that version', async () => {
    const { db, user } = await setup();
    await user.click(await screen.findByRole('link', { name: 'Ovesná kaše' }));
    await retype(user, 'Cooked weight', '400');
    const theirs: Food = { ...porridge, name: 'Jiná kaše', revision: 2 };
    await db.foods.put(theirs);
    await user.click(button('Save'));
    await screen.findByRole('dialog', { name: 'Changed while you were editing: the recipe Ovesná kaše' });
    await user.click(button('Back to the form'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect((await field('Cooked weight')).value).toBe('400');
    expect(await db.foods.get(porridge.id)).toEqual(theirs);
    await user.click(button('Discard changes'));
    expect((await field('Name')).value).toBe('Jiná kaše');
    expect((await field('Cooked weight')).value).toBe('360');
  });

  it('keeps the draft while a missing food is added (Q53)', async () => {
    const { db, user } = await setup();
    await user.click(button('New recipe'));
    await user.type(await field('Name'), 'Kaše');
    await add(user, 'vlocky', 'Ovesné vločky', '80');
    await user.type(screen.getByLabelText('Add an ingredient'), 'Kakao 1/2');
    await user.click(button('New food “Kakao 1/2”'));
    expect((await field('Name')).value).toBe('Kakao 1/2');
    await user.type(await field('Energy'), '300');
    await user.click(button('Label'));
    await user.click(button('Save'));
    const amount = await screen.findByLabelText<HTMLInputElement>('Amount of Kakao 1/2');
    expect(document.activeElement).toBe(amount);
    expect((await field('Name')).value).toBe('Kaše');
    await user.keyboard('20');
    await user.click(button('Save'));
    await library();
    const saved = await db.foods.where('name').equals('Kaše').first();
    expect(saved?.recipe?.ingredients.map((i) => [i.amount, i.unit])).toEqual([[80, 'g'], [20, 'g']]);
    // The next recipe starts empty.
    await user.click(button('New recipe'));
    expect((await field('Name')).value).toBe('');
  });

  it('edits a stored recipe, keeps past entries unless ticked, and discards changes', async () => {
    const { db, user } = await setup([porridgeEntry]);
    await user.click(await screen.findByRole('link', { name: 'Ovesná kaše' }));
    await retype(user, 'Cooked weight', '400');
    await user.click(screen.getByRole('link', { name: 'Back to the library' }));
    await user.click(await screen.findByRole('link', { name: 'Ovesná kaše' }));
    expect((await field('Cooked weight')).value).toBe('400');
    await user.click(button('Discard changes'));
    expect((await field('Cooked weight')).value).toBe('360');
    expect(screen.queryByText('Not saved yet.')).toBeNull();
    expect(screen.getByText(/^Delete takes it out of the library/)).toBeTruthy();

    await retype(user, 'Cooked weight', '400');
    await user.click(button('Save'));
    await library();
    expect(await db.foods.get(porridge.id)).toMatchObject({ revision: 2, recipe: { cookedYieldG: 400 } });
    expect(await db.foodEntries.get(porridgeEntry.id)).toEqual(porridgeEntry);

    await user.click(screen.getByRole('link', { name: 'Ovesná kaše' }));
    await user.click(await screen.findByLabelText('Also update 1 past entry'));
    await user.click(button('Save'));
    await library();
    const entry = await db.foodEntries.get(porridgeEntry.id);
    expect(entry).toMatchObject({ amount: 100, foodRevision: 2 });
    expect(entry?.nutrients.kcal).toBeCloseTo((379 * 0.8 + 47 * 2.5) / 4, 5);
  });

  it('asks to remove an ingredient that is gone from the library, and deletes an unused recipe', async () => {
    const { db, user } = await setup();
    await db.foods.delete(labelMilk.id);
    await user.click(await screen.findByRole('link', { name: 'Ovesná kaše' }));
    expect(await screen.findByText('Food no longer in the library')).toBeTruthy();
    await user.click(button('Save'));
    expect(alert()).toContain('An ingredient is no longer in the library.');
    await user.click(button('Remove Food no longer in the library'));
    expect(nutrition()).toContain('84 kcal');
    await user.click(button('Delete'));
    await user.click(button('Confirm delete'));
    await library();
    await waitFor(async () => {
      expect(await db.foods.get(porridge.id)).toBeUndefined();
    });
  });

  it('says when the address has no recipe', async () => {
    await setup();
    window.location.hash = '#/food/recipe/gone';
    expect(await screen.findByText(/^Recipe not found\./)).toBeTruthy();
    window.location.hash = `#/food/recipe/${fdcOats.id}`;
    expect(await screen.findByText(/^This is a food, not a recipe\./)).toBeTruthy();
  });
});

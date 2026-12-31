// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toFood } from '../../adapters/food/nutriDatabaze.ts';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { freshDb } from '../../test/db.ts';
import { fdcOats, labelMilk, milkEntry, noSeed, porridge } from '../../test/foodFixtures.ts';
import { ndbFood } from '../../test/nutriDatabazeFixture.ts';
import { FoodScreen } from './FoodScreen.tsx';

const TZ = 'Europe/Prague';
const NOW = new Date('2026-12-20T11:30:00Z'); // 12:30 in Prague

beforeEach(() => {
  window.location.hash = '#/food';
  window.dispatchEvent(new HashChangeEvent('hashchange'));
});
afterEach(cleanup);

async function setup({ foods = [fdcOats, labelMilk, porridge], entries = [milkEntry] }: { foods?: Food[]; entries?: FoodEntry[] } = {}) {
  const db = freshDb();
  await db.foods.bulkPut(foods);
  await db.foodEntries.bulkPut(entries);
  const user = userEvent.setup();
  render(<FoodScreen seed={noSeed} db={db} now={NOW} timeZone={TZ} newId={() => 'new-1'} />);
  await screen.findByRole('heading', { name: 'Totals' });
  return { db, user };
}

/** Another page, without a tap on the day. */
const open = (hash: string) => {
  act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
};
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const pressed = (name: string) => button(name).getAttribute('aria-pressed') === 'true';
const field = (name: string) => screen.findByLabelText<HTMLInputElement>(new RegExp(`^${name}`));
const library = () => screen.findByRole('heading', { name: 'Food library' });
const rows = () => within(screen.getByRole('list', { name: 'Foods' })).queryAllByRole('listitem');
const names = () => rows().map((r) => r.querySelector('span')?.firstChild?.textContent);

describe('food library', () => {
  it('lists foods and recipes by name, with source and quality', async () => {
    await setup();
    open('#/food/library');
    await library();
    await waitFor(() => {
      expect(names()).toEqual(['Mléko polotučné', 'Ovesná kaše', 'Ovesné vločky']);
    });
    expect(rows()[0]?.textContent).toContain('47 kcal per 100 ml · label, measured');
    expect(rows()[2]?.textContent).toContain('USDA FoodData Central, estimated');
    expect(screen.getByRole('link', { name: 'Ovesná kaše' }).getAttribute('href')).toBe('#/food/recipe/recipe-porridge');
  });

  it('adds the USDA starter foods on the first visit and cites the source', async () => {
    const db = freshDb();
    const user = userEvent.setup();
    render(<FoodScreen db={db} now={NOW} timeZone={TZ} />);
    await screen.findByRole('heading', { name: 'Totals' });
    await waitFor(async () => {
      expect(await db.foods.count()).toBeGreaterThan(300);
    });
    open('#/food/library');
    await library();
    await user.type(screen.getByLabelText('Search the library'), 'kureci prsa pecena');
    await user.click(await screen.findByRole('link', { name: 'Kuřecí prsa bez kůže, pečená' }));
    const link = await screen.findByRole('link', { name: 'FoodData Central' });
    expect(link.getAttribute('href')).toBe('https://fdc.nal.usda.gov/food-details/171477/nutrients');
  });

  it('adds the generic drinks on the first visit, each with its note', async () => {
    const db = freshDb();
    const user = userEvent.setup();
    render(<FoodScreen db={db} now={NOW} timeZone={TZ} />);
    await screen.findByRole('heading', { name: 'Totals' });
    await waitFor(async () => {
      expect(await db.foods.count()).toBe(352 + 15);
    });
    open('#/food/library');
    await library();
    await user.type(screen.getByLabelText('Search the library'), 'pivo');
    await waitFor(() => {
      expect(names()).toEqual(['Pivo 10° (světlé výčepní)', 'Pivo 12° (světlý ležák)']);
    });
    expect(rows()[0]?.textContent).toContain('34 kcal per 100 ml · own estimate, assumed');
    await user.click(screen.getByRole('link', { name: 'Pivo 10° (světlé výčepní)' }));
    expect((await field('Note')).value).toMatch(/^Mean of 24 Czech beers/);
    expect((await field('Alcohol')).value).toBe('3.23');
  });

  it('searches, marks a favourite, archives and shows archived foods', async () => {
    const { db, user } = await setup();
    open('#/food/library');
    await library();
    await user.type(screen.getByLabelText('Search the library'), 'oats');
    await waitFor(() => {
      expect(names()).toEqual(['Ovesné vločky']);
    });
    await user.click(button('Favourite Ovesné vločky'));
    await waitFor(() => {
      expect(pressed('Favourite Ovesné vločky')).toBe(true);
    });
    await user.click(button('Archive Ovesné vločky'));
    expect(await screen.findByText('No food found.')).toBeTruthy();
    expect(await db.foods.get(fdcOats.id)).toMatchObject({ favourite: true, archived: true, revision: 1 });
    await user.click(screen.getByLabelText('Show archived'));
    await user.click(button('Unarchive Ovesné vločky'));
    await waitFor(async () => {
      expect((await db.foods.get(fdcOats.id))?.archived).toBe(false);
    });
  });

  it('shows the first 50 of a large library', async () => {
    const foods = Array.from({ length: 60 }, (_, i): Food => ({ ...fdcOats, id: `rice-${String(i)}`, name: `Rýže ${String(i)}` }));
    await setup({ foods });
    open('#/food/library');
    expect(await screen.findByText('Showing 50 of 60. Type to narrow it down.')).toBeTruthy();
    expect(rows()).toHaveLength(50);
  });
});

describe('food editor', () => {
  it('cites NutriDatabáze with its version and link while the values are its own', async () => {
    const { user } = await setup({ foods: [toFood(ndbFood('901'), '1.0', fdcOats.createdAt)], entries: [] });
    open('#/food/library');
    await user.click(await screen.findByRole('link', { name: 'Potravina 901' }));
    const link = await screen.findByRole('link', { name: 'NutriDatabaze.cz' });
    expect(link.getAttribute('href')).toBe('https://www.nutridatabaze.cz');
    expect(link.parentElement?.textContent).toBe('Na základě dat z NutriDatabaze.cz, verze 1.0, ÚZEI, Praha');
    await user.click(button('Label'));
    expect(screen.queryByRole('link', { name: 'NutriDatabaze.cz' })).toBeNull();
  });

  it('fills the alcohol of a NutriDatabáze drink from its energy, and says how (g-4)', async () => {
    const drink = toFood(ndbFood('901', { kcal: 86, proteinG: 1, fatG: 0, carbsG: 3, fibreG: 0 }), '1.0', fdcOats.createdAt);
    const { db, user } = await setup({ foods: [drink, toFood(ndbFood('902'), '1.0', fdcOats.createdAt)], entries: [] });
    open('#/food/library');
    await user.click(await screen.findByRole('link', { name: 'Potravina 901' }));
    await user.click(await screen.findByRole('button', { name: 'Fill from the energy' }));
    expect((await field('Alcohol')).value).toBe('10');
    expect(screen.getByText(/70 of the 86 kcal/).textContent).toContain('divided by 7 kcal per g');
    expect(screen.queryByRole('button', { name: 'Fill from the energy' })).toBeNull();
    await user.click(button('Save'));
    await user.click(await screen.findByRole('link', { name: 'Potravina 902' }));
    await field('Energy');
    expect(screen.queryByRole('button', { name: 'Fill from the energy' })).toBeNull();
    expect(await db.foods.get('ndb-901')).toMatchObject({ source: 'ndb', quality: 'estimated', nutrients: { kcal: 86, alcoholG: 10 } });
  });

  it('has the nutrients in the order of a label', async () => {
    const { user } = await setup();
    open('#/food/library');
    await library();
    await user.click(button('New food'));
    await field('Name');
    const labels = ['Energy', 'Fat', 'Saturated fat', 'Carbohydrate', 'Sugars', 'Fibre', 'Protein', 'Salt'];
    const inputs = await Promise.all(labels.map(field));
    expect(inputs).toEqual([...document.querySelectorAll('fieldset input')].slice(0, labels.length));
    expect(inputs.every((i) => i.closest('details') === null)).toBe(true);
  });

  it('adds a food from the library, and keeps the search after it', async () => {
    const { db, user } = await setup();
    open('#/food/library');
    await library();
    await user.type(screen.getByLabelText('Search the library'), 'chleb');
    await user.click(button('New food'));
    expect(document.activeElement).toBe(await field('Name'));
    await user.type(await field('Name'), 'Chléb');
    await user.click(button('kJ'));
    await user.type(await field('Energy'), '1004');
    expect(screen.getByText('= 240 kcal')).toBeTruthy();
    await user.type(await field('Protein'), '8');
    await user.click(button('Add serving'));
    await user.type(screen.getByLabelText('Serving 1 name'), '1 krajíc');
    await user.type(screen.getByLabelText('Serving 1 amount'), '60');
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Source: pick where the values come from.');
    await user.click(button('Label'));
    await user.type(await field('Note'), 'Z obalu');
    await user.click(button('Save'));
    await library();
    expect(screen.getByLabelText<HTMLInputElement>('Search the library').value).toBe('chleb');
    await waitFor(() => {
      expect(names()).toEqual(['Chléb']);
    });
    expect(await db.foods.get('new-1')).toMatchObject({
      name: 'Chléb',
      nutrients: { kcal: 240, proteinG: 8, fatG: null },
      servings: [{ label: '1 krajíc', amount: 60, unit: 'g' }],
      source: 'label',
      quality: 'measured',
      note: 'Z obalu',
      revision: 1,
    });
  });

  it('offers spoons for a new serving, with empty grams that Save asks for (b-59)', async () => {
    const { db, user } = await setup();
    open('#/food/library');
    await library();
    await user.click(button('New food'));
    await user.type(await field('Name'), 'Kakao');
    await user.type(await field('Energy'), '350');
    await user.click(button('Own estimate'));
    const words = () => {
      const offer = screen.queryByRole('group', { name: 'Spoons and cups' });
      return offer && within(offer).getAllByRole('button').map((b) => b.textContent);
    };
    const input = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
    expect(words()).toBeNull();
    await user.click(button('Add serving'));
    expect(words()).toEqual(['lžička', 'lžíce', 'hrnek', 'odměrka']);
    expect(screen.getByText('Weigh one level spoon of this food once and type the grams.')).toBeTruthy();
    // A wrong tap is changed with one more.
    await user.click(button('lžíce'));
    await user.click(button('lžička'));
    expect([input('Serving 1 name').value, input('Serving 1 amount').value]).toEqual(['1 lžička', '']);
    expect(document.activeElement).toBe(input('Serving 1 amount'));
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Serving 1 lžička: enter the g.');
    await user.type(input('Serving 1 amount'), '4');

    await user.click(button('Add serving'));
    expect(words()).toEqual(['lžíce', 'hrnek', 'odměrka']);
    // A name of its own takes the words away.
    await user.type(input('Serving 2 name'), '1 hrst');
    expect(words()).toBeNull();
    await user.type(input('Serving 2 amount'), '20');
    await user.click(button('Remove serving 1'));
    expect(input('Serving 1 name').value).toBe('1 hrst');
    await user.click(button('Add serving'));
    expect(words()).toHaveLength(4);
    await user.click(button('hrnek'));
    await user.type(input('Serving 2 amount'), '90');
    await user.click(button('Save'));
    await library();
    await waitFor(async () => {
      expect(await db.foods.get('new-1')).toMatchObject({
        servings: [
          { label: '1 hrst', amount: 20, unit: 'g' },
          { label: '1 hrnek', amount: 90, unit: 'g' },
        ],
      });
    });
  });

  it('warns about a kcal typo but still saves, and leaves past entries as logged', async () => {
    const { db, user } = await setup();
    open('#/food/library');
    await library();
    await user.click(await screen.findByRole('link', { name: 'Mléko polotučné' }));
    const energy = await field('Energy');
    await user.clear(energy);
    await user.type(energy, '470');
    expect(screen.getByRole('status').textContent).toMatch(/add up to about 47 kcal, not 470\. Fibre and alcohol are not entered/);
    await user.click(button('Save'));
    await library();
    expect(await db.foods.get(labelMilk.id)).toMatchObject({ nutrients: { kcal: 470 }, revision: 3, favourite: true });
    expect(await db.foodEntries.toArray()).toEqual([milkEntry]);
  });

  it('opens from the amount of a new entry, and goes back there with the meal', async () => {
    const { db, user } = await setup({ foods: [labelMilk], entries: [] });
    const goTo = (hash: string) => {
      window.location.hash = hash;
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    };
    goTo(`#/food/amount/${labelMilk.id}/dinner`);
    await user.click(await screen.findByRole('link', { name: 'Edit food' }));
    const energy = await field('Energy');
    await user.clear(energy);
    await user.type(energy, '50');
    await user.click(button('Save'));
    await field('Amount');
    expect(window.location.hash).toBe(`#/food/amount/${labelMilk.id}/dinner`);
    expect((await db.foods.get(labelMilk.id))?.nutrients.kcal).toBe(50);

    await user.click(screen.getByRole('link', { name: 'Edit food' }));
    await field('Energy');
    await user.click(button('Delete'));
    await screen.findByRole('searchbox', { name: 'Search foods' });
    expect(await db.foods.get(labelMilk.id)).toBeUndefined();
  });

  it('opens from a logged entry, and goes back to it', async () => {
    const { user } = await setup();
    window.location.hash = `#/food/entry/${milkEntry.id}`;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await user.click(await screen.findByRole('link', { name: 'Edit food' }));
    await field('Energy');
    await user.click(screen.getByLabelText('Also update 1 past entry'));
    await user.click(button('Save'));
    await field('Amount');
    expect(window.location.hash).toBe(`#/food/entry/${milkEntry.id}`);
  });

  it('updates past entries when ticked (Q6)', async () => {
    const { db, user } = await setup();
    open('#/food/library');
    await library();
    await user.click(await screen.findByRole('link', { name: 'Mléko polotučné' }));
    const energy = await field('Energy');
    await user.clear(energy);
    await user.type(energy, '50');
    await user.click(screen.getByLabelText('Also update 1 past entry'));
    await user.click(button('Save'));
    await library();
    expect(await db.foodEntries.get(milkEntry.id)).toMatchObject({ amount: 250, nutrients: { kcal: 125 }, foodRevision: 3 });
  });

  it('says that recipes are recomputed, and does it (Q49)', async () => {
    const { db, user } = await setup();
    open('#/food/library');
    await library();
    await user.click(await screen.findByRole('link', { name: 'Mléko polotučné' }));
    const energy = await field('Energy');
    expect(screen.getByText(/^Saving also recomputes 1 recipe\. Entries already logged from it keep their values\.$/)).toBeTruthy();
    await user.click(button('per 100 g'));
    expect(screen.getByText(/^Cannot be recomputed and will keep its values: Ovesná kaše\./)).toBeTruthy();
    await user.click(button('per 100 ml'));
    await user.clear(energy);
    await user.type(energy, '60');
    await user.click(button('Save'));
    await library();
    expect((await db.foods.get(porridge.id))?.nutrients.kcal).toBeCloseTo((379 * 0.8 + 60 * 2.5) / 3.6, 5);
  });

  it('takes the caffeine of yerba mate per gram of dry leaf (D36)', async () => {
    const { db, user } = await setup();
    open('#/food/library');
    await library();
    await user.click(button('New food'));
    await user.type(await field('Name'), 'Yerba maté z obchodu');
    await user.type(await field('Energy'), '0');
    await user.type(await field('Caffeine'), '8.5');
    expect(pressed('mg per 100 g')).toBe(true);
    await user.click(button('mg per g of dry leaf'));
    expect(screen.getByText('For yerba mate: an entry then asks for the dry leaf in the gourd.')).toBeTruthy();
    // Shown for a drink too while it is picked, so it can be undone.
    await user.click(button('per 100 ml'));
    expect(pressed('mg per g of dry leaf')).toBe(true);
    await user.click(button('mg per 100 g'));
    expect(screen.queryByRole('group', { name: 'Unit of caffeine' })).toBeNull();
    await user.click(button('per 100 g'));
    await user.click(button('mg per g of dry leaf'));
    await user.click(button('Own estimate'));
    await user.click(button('Save'));
    await library();
    const saved = await db.foods.get('new-1');
    expect(saved).toMatchObject({ caffeineMgPerG: 8.5, quality: 'assumed' });
    expect(saved?.nutrients).not.toHaveProperty('caffeineMg');
  });

  it('takes alcohol in % vol for a drink (Q51)', async () => {
    const { db, user } = await setup();
    open('#/food/library');
    await library();
    await user.click(button('New food'));
    await user.type(await field('Name'), 'Pivo');
    expect(screen.queryByRole('group', { name: 'Unit of alcohol' })).toBeNull();
    await user.click(button('per 100 ml'));
    await user.type(await field('Energy'), '43');
    await user.type(await field('Alcohol'), '5');
    await user.click(button('% vol'));
    expect(screen.getByText('= 3.95 g')).toBeTruthy();
    await user.click(button('Label'));
    await user.click(button('Save'));
    await library();
    expect((await db.foods.get('new-1'))?.nutrients.alcoholG).toBe(3.95);
  });

  it('shows a stored alcohol in % vol without changing it', async () => {
    const beer: Food = { ...labelMilk, id: 'beer', name: 'Pivo', nutrients: { ...labelMilk.nutrients, alcoholG: 3.95 } };
    const { db, user } = await setup({ foods: [beer] });
    open('#/food/library');
    await library();
    await user.click(await screen.findByRole('link', { name: 'Pivo' }));
    await field('Alcohol');
    await user.click(button('% vol'));
    expect((await field('Alcohol')).value).toBe('5.01');
    expect(screen.getByText('= 3.95 g')).toBeTruthy();
    await user.click(button('Save'));
    await library();
    expect(await db.foods.get('beer')).toEqual(beer);
  });

  it('shows a stored energy in kJ without changing it, and saves how a density was found (Q60, Q61)', async () => {
    const { db, user } = await setup({ foods: [labelMilk], entries: [] });
    open('#/food/library');
    await library();
    await user.click(await screen.findByRole('link', { name: 'Mléko polotučné' }));
    await field('Energy');
    await user.click(button('kJ'));
    expect((await field('Energy')).value).toBe('197');
    expect(screen.getByText('= 47 kcal')).toBeTruthy();
    expect(pressed('Weighed')).toBe(true);
    await user.click(button('Estimate'));
    await user.click(button('Save'));
    await library();
    expect(await db.foods.get(labelMilk.id)).toMatchObject({ nutrients: labelMilk.nutrients, densityQuality: 'assumed', revision: 3 });
  });

  it('deletes an unused food at once', async () => {
    const { db, user } = await setup({ foods: [fdcOats, labelMilk], entries: [] });
    open('#/food/library');
    await library();
    await user.click(await screen.findByRole('link', { name: 'Ovesné vločky' }));
    await field('Energy');
    expect(screen.queryByText(/^Delete takes it out of the library/)).toBeNull();
    await user.click(button('Delete'));
    await library();
    expect(await db.foods.toCollection().primaryKeys()).toEqual([labelMilk.id]);
  });

  it('deletes a logged food from the library only; logging it again brings it back', async () => {
    const { db, user } = await setup();
    open('#/food/library');
    await library();
    await user.click(await screen.findByRole('link', { name: 'Mléko polotučné' }));
    await field('Energy');
    expect(screen.getByText(/^Delete takes it out of the library/)).toBeTruthy();
    await user.click(button('Delete'));
    await library();
    await waitFor(() => {
      expect(names()).toEqual(['Ovesná kaše', 'Ovesné vločky']);
    });
    expect(await db.foodEntries.toArray()).toEqual([milkEntry]);

    const goTo = (hash: string) => {
      window.location.hash = hash;
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    };
    // The old entry still opens and can be changed, which is no new use.
    goTo(`#/food/entry/${milkEntry.id}`);
    await field('Amount');
    await user.click(button('Save'));
    await screen.findByRole('heading', { name: 'Totals' });
    expect((await db.foods.get(labelMilk.id))?.archived).toBe(true);
    // As after a scan of its barcode.
    goTo(`#/food/amount/${labelMilk.id}`);
    expect(await screen.findByText(/^Not in your library now; logging brings it back\./)).toBeTruthy();
    await user.click(button('Log'));
    await waitFor(async () => {
      expect((await db.foods.get(labelMilk.id))?.archived).toBe(false);
    });
  });
});

describe('new food from the search (Q44, Q47)', () => {
  it('takes the typed name and the picked meal, and goes on to the amount picker', async () => {
    const { db, user } = await setup();
    open('#/food/add');
    await screen.findByLabelText('Search foods');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Meal' }), 'Dinner');
    await screen.findByRole('heading', { name: 'Add to Dinner' });
    await user.type(screen.getByLabelText('Search foods'), 'Džus 1/2 & 50 %');
    await user.click(button('New food “Džus 1/2 & 50 %”'));
    expect((await field('Name')).value).toBe('Džus 1/2 & 50 %');
    expect(document.activeElement).toBe(await field('Energy'));
    await user.type(await field('Energy'), '40');
    await user.click(button('per 100 ml'));
    await user.click(button('Own estimate'));
    await user.click(button('Save'));
    await user.type(await field('Amount'), '200');
    expect(pressed('Dinner')).toBe(true);
    await user.click(button('Log'));
    await screen.findByRole('heading', { name: 'Totals' });
    expect(await db.foodEntries.get('new-1')).toMatchObject({
      name: 'Džus 1/2 & 50 %',
      foodId: 'new-1',
      amount: 200,
      unit: 'ml',
      meal: 'dinner',
      nutrients: { kcal: 80 },
      quality: 'assumed',
    });
  });

  it('is offered below results too', async () => {
    const { user } = await setup();
    open('#/food/add');
    await user.type(await screen.findByLabelText('Search foods'), 'mleko');
    expect(screen.getByRole('link', { name: /Mléko/ })).toBeTruthy();
    expect(button('New food “mleko”')).toBeTruthy();
  });
});

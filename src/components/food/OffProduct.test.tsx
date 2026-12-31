// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseOffResponse, type OffLookup } from '../../adapters/food/openFoodFacts.ts';
import { freshDb } from '../../test/db.ts';
import { labelMilk } from '../../test/foodFixtures.ts';
import { OFF_EAN, offBareProduct, offMiss, offProduct, offSet, offSets } from '../../test/openFoodFactsFixture.ts';
import { EditFood, NewFood } from './FoodEditor.tsx';

afterEach(cleanup);

const back = { href: '#/food', label: 'Back' };
const parsed = (json: unknown) => parseOffResponse(json, OFF_EAN, '2026-12-22');

function setup(lookup: OffLookup) {
  const db = freshDb();
  const user = userEvent.setup();
  const onDone = vi.fn();
  render(<NewFood db={db} name="" lookup={lookup} newId={() => 'new-1'} back={back} onDone={onDone} />);
  return { db, user, onDone };
}
const button = (name: string) => screen.getByRole('button', { name });
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(new RegExp(`^${name}`));
const checked = () => screen.getByLabelText<HTMLInputElement>('Checked against the label');

describe('a product from Open Food Facts in the food editor', () => {
  it('fills in the editor with credit and facts, stores nothing by itself, and saves as assumed', async () => {
    const { db, user, onDone } = setup(parsed(offProduct()));
    expect(field('Name').value).toBe('Testovací sušenky');
    expect(field('Energy').value).toBe('452');
    expect(screen.getByText(/^©/).textContent).toBe('© Open Food Facts contributors, ODbL, retrieved 22.12.2026');
    expect(screen.getByText('Ingredients: Pšeničná mouka, máslo (mléko), cukr')).toBeTruthy();
    expect(screen.getByText('obiloviny obsahující lepek, mléko')).toBeTruthy();
    expect(screen.getByText('skořápkové plody, Fantasienuss')).toBeTruthy();
    expect(screen.getByText(/check the label\.$/)).toBeTruthy();
    expect(await db.foods.count()).toBe(0);
    await user.click(button('Save'));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalledWith('new-1');
    });
    expect(await db.foods.get('new-1')).toMatchObject({
      barcode: OFF_EAN,
      source: 'off',
      quality: 'assumed',
      sourceRef: { offCode: OFF_EAN, retrievedOn: '2026-12-22' },
      facts: { allergens: ['en:gluten', 'en:milk'] },
    });
  });

  it('is measured once checked against the label, and the tick can be taken back later', async () => {
    const { db, user, onDone } = setup(parsed(offProduct()));
    await user.click(checked());
    await user.click(button('Save'));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalled();
    });
    expect((await db.foods.get('new-1'))?.quality).toBe('measured');
    cleanup();
    const onEdited = vi.fn();
    render(<EditFood db={db} id="new-1" entries={[]} back={back} onDone={onEdited} />);
    await screen.findByText('Product facts');
    expect(checked().checked).toBe(true);
    await user.click(checked());
    await user.click(button('Save'));
    await waitFor(() => {
      expect(onEdited).toHaveBeenCalled();
    });
    expect(await db.foods.get('new-1')).toMatchObject({ source: 'off', quality: 'assumed', revision: 2 });
  });

  it('needs another source once a value is corrected (Q46), and keeps the facts', async () => {
    const { db, user, onDone } = setup(parsed(offProduct()));
    await user.clear(field('Salt'));
    await user.type(field('Salt'), '0.9');
    await user.click(checked());
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toMatch(/no longer the values of Open Food Facts/);
    await user.click(button('Label'));
    await user.click(button('Save'));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalled();
    });
    expect(await db.foods.get('new-1')).toMatchObject({
      nutrients: { saltG: 0.9 },
      source: 'label',
      quality: 'measured',
      facts: { source: 'off' },
    });
  });

  it('converts the energy with its unit, as for a stored food (Q61)', async () => {
    const { db, user, onDone } = setup(parsed(offProduct()));
    await user.click(button('kJ'));
    expect(field('Energy').value).toBe('1891');
    await user.click(button('Save'));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalled();
    });
    expect((await db.foods.get('new-1'))?.nutrients.kcal).toBe(452);
  });

  it('asks for the energy and a source of its own when the product has none', () => {
    setup(parsed(offBareProduct));
    expect(field('Barcode').value).toBe(OFF_EAN);
    expect(screen.getByRole('status').textContent).toMatch(/no usable energy value/);
    expect(screen.queryByRole('button', { name: 'Open Food Facts' })).toBeNull();
    expect(screen.queryByText('Product facts')).toBeNull();
  });

  it('names values that cannot be used', () => {
    setup(parsed(offProduct(offSets(offSet({ 'energy-kcal': [452, 'kcal'], fat: [160, 'g'], 'saturated-fat': ['x', 'g'] })))));
    expect(screen.getByRole('status').textContent).toMatch(/not usable: Fat, Saturated fat\./);
  });
});

describe('values as prepared (d-19)', () => {
  it('says that there are only those, and leaves the fields empty', () => {
    setup(parsed(offProduct(offSets(offSet({ 'energy-kcal': [60, 'kcal'], fat: [2, 'g'] }, { preparation: 'prepared' })))));
    expect(screen.getByRole('status').textContent).toBe(
      'Open Food Facts has only the values as prepared, not as sold, so they are left empty. Type in the values from the label.',
    );
    expect(field('Energy').value).toBe('');
    expect(field('Fat').value).toBe('');
    expect(field('Name').value).toBe('Testovací sušenky');
  });
});

describe('energy only as prepared (d-19)', () => {
  it('says so, and keeps what is listed as sold', () => {
    setup(parsed(offProduct(offSets(offSet({ 'energy-kcal': [60, 'kcal'] }, { preparation: 'prepared' }), offSet({ sugars: [3, 'g'] })))));
    expect(screen.getByRole('status').textContent).toMatch(/The energy is listed there only as prepared, not as sold\. Type in/);
    expect(field('Energy').value).toBe('');
    expect(field('Sugars').value).toBe('3');
  });
});

describe('one portion (d-20)', () => {
  it('stands after the package and can be renamed before saving', async () => {
    const { db, user, onDone } = setup(parsed(offProduct({ serving_quantity: 30, serving_quantity_unit: 'g' })));
    expect(field('Serving 1 name').value).toBe('1 balení');
    expect(field('Serving 2 name').value).toBe('1 porce');
    expect(field('Serving 2 amount').value).toBe('30');
    await user.clear(field('Serving 2 name'));
    await user.type(field('Serving 2 name'), '1 sušenka');
    await user.click(button('Save'));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalled();
    });
    expect(await db.foods.get('new-1')).toMatchObject({
      servings: [
        { label: '1 balení', amount: 150, unit: 'g' },
        { label: '1 sušenka', amount: 30, unit: 'g' },
      ],
      source: 'off',
    });
  });

  it('is named when it cannot be right', () => {
    setup(parsed(offProduct({ serving_quantity: 241, serving_quantity_unit: 'g' })));
    expect(screen.getByRole('status').textContent).toMatch(/not usable: Portion\./);
    expect(screen.queryByLabelText('Serving 2 name')).toBeNull();
  });

  it('leaves the question about a package in ml as it is', () => {
    setup(parsed(offProduct({ product_quantity: 1000, product_quantity_unit: 'ml', serving_quantity: 200, serving_quantity_unit: 'ml' })));
    expect(screen.getByRole('group', { name: 'Name of the package' })).toBeTruthy();
    expect(field('Serving 1 amount').value).toBe('1000');
    expect(field('Serving 2 name').value).toBe('1 porce');
  });
});

describe('the name of a package in ml (d-33)', () => {
  const drink = (change = {}) => parsed(offProduct({ product_quantity: 500, product_quantity_unit: 'ml', ...change }));
  const words = () => screen.queryByRole('group', { name: 'Name of the package' });

  it.each(['plechovka', 'lahev', 'krabice', 'balení'])('asks before saving, with nothing picked, and saves "1 %s"', async (word) => {
    const { db, user, onDone } = setup(drink());
    const options = within(words() ?? document.body).getAllByRole('button');
    expect(options.map((o) => [o.textContent, o.getAttribute('aria-pressed')])).toEqual(
      ['plechovka', 'lahev', 'krabice', 'balení'].map((w) => [w, 'false']),
    );
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toMatch(/^Package: pick what it is called/);
    expect(await db.foods.count()).toBe(0);

    await user.click(button(word));
    expect(button(word).getAttribute('aria-pressed')).toBe('true');
    await user.click(button('Save'));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalled();
    });
    const saved = await db.foods.get('new-1');
    expect(saved?.servings).toEqual([{ label: `1 ${word}`, amount: 500, unit: 'ml' }]);
    expect(saved).not.toHaveProperty('packageMl');
  });

  it('leaves the size of a multipack as found, to correct before saving', async () => {
    const { db, user, onDone } = setup(drink({ quantity: '6 x 500 ml', product_quantity: 3000 }));
    const size = field('Serving 1 amount');
    expect(size.value).toBe('3000');
    await user.click(button('plechovka'));
    await user.clear(size);
    await user.type(size, '500');
    await user.click(button('Save'));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalled();
    });
    expect((await db.foods.get('new-1'))?.servings).toEqual([{ label: '1 plechovka', amount: 500, unit: 'ml' }]);
  });

  it('asks nothing once the package is removed', async () => {
    const { db, user, onDone } = setup(drink());
    await user.click(button('Remove serving 1'));
    expect(words()).toBeNull();
    await user.click(button('Save'));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalled();
    });
    expect((await db.foods.get('new-1'))?.servings).toEqual([]);
  });

  it('asks nothing for a product in g, without a size, or already saved', async () => {
    setup(parsed(offProduct()));
    expect(words()).toBeNull();
    expect(field('Serving 1 name').value).toBe('1 balení');
    cleanup();
    const { db } = setup(drink({ product_quantity: undefined }));
    expect(words()).toBeNull();
    expect(screen.queryByLabelText('Serving 1 amount')).toBeNull();
    cleanup();
    await db.foods.put({ ...labelMilk, servings: [{ label: '1 balení', amount: 1000, unit: 'ml' }] });
    render(<EditFood db={db} id={labelMilk.id} entries={[]} back={back} onDone={vi.fn()} />);
    expect((await screen.findByLabelText<HTMLInputElement>('Serving 1 name')).value).toBe('1 balení');
    expect(words()).toBeNull();
  });
});

describe('a barcode without a product', () => {
  it('opens empty with the barcode and a link to add the product', () => {
    setup(parsed(offMiss));
    expect(field('Barcode').value).toBe(OFF_EAN);
    expect(field('Name').value).toBe('');
    const link = screen.getByRole('link', { name: 'Add this product to Open Food Facts' });
    expect(link.getAttribute('href')).toMatch(/^https:\/\/world\.openfoodfacts\.org\//);
  });

  it.each([
    ['offline', /^Offline/],
    ['unreachable', /did not answer/],
    ['busy', /try again in a minute/],
    ['failed', /could not be read/],
  ] as const)('says why when %s', (status, message) => {
    setup({ status, barcode: OFF_EAN });
    expect(field('Barcode').value).toBe(OFF_EAN);
    expect(screen.getByRole('status').textContent).toMatch(message);
  });
});

// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseOffResponse, type OffLookup } from '../../adapters/food/openFoodFacts.ts';
import { freshDb } from '../../test/db.ts';
import { OFF_EAN, offBareProduct, offMiss, offProduct } from '../../test/openFoodFactsFixture.ts';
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
    setup(parsed(offProduct({ nutriments: { 'energy-kcal_100g': 452, fat_100g: 160, 'saturated-fat_100g': 'x' } })));
    expect(screen.getByRole('status').textContent).toMatch(/not usable: Fat, Saturated fat\./);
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

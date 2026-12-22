// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { freshDb } from '../../test/db.ts';
import { fdcOats, labelMilk, milkEntry, noSeed, porridge, quickAdd } from '../../test/foodFixtures.ts';
import { FoodScreen } from './FoodScreen.tsx';

const TZ = 'Europe/Prague';
const NOW = new Date('2026-12-20T11:30:00Z'); // 12:30 in Prague

function goTo(hash: string) {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

beforeEach(() => {
  goTo('#/food');
});
afterEach(cleanup);

const oatsEntry: FoodEntry = {
  ...milkEntry,
  id: 'entry-oats',
  date: '2026-12-19',
  time: '12:00',
  meal: 'lunch',
  foodId: fdcOats.id,
  name: fdcOats.name,
  amount: 80,
  unit: 'g',
  portion: 'weighed',
  source: 'fdc',
  foodRevision: 1,
};

async function setup({ foods = [fdcOats, labelMilk, porridge], entries = [milkEntry, oatsEntry] }: { foods?: Food[]; entries?: FoodEntry[] } = {}) {
  const db = freshDb();
  await db.foods.bulkPut(foods);
  await db.foodEntries.bulkPut(entries);
  const user = userEvent.setup();
  render(<FoodScreen seed={noSeed} db={db} now={NOW} timeZone={TZ} newId={() => 'new-1'} />);
  await dayView();
  return { db, user };
}

const dayView = () => screen.findByRole('heading', { name: 'Totals' });
const search = () => screen.findByLabelText<HTMLInputElement>('Search foods');
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const pressed = (name: string) => button(name).getAttribute('aria-pressed') === 'true';
const field = (name: string) => screen.findByLabelText<HTMLInputElement>(new RegExp(`^${name}`));
const links = (section: string) =>
  within(screen.getByRole('region', { name: section }))
    .getAllByRole('link')
    .map((l) => l.textContent);

describe('add screen', () => {
  it('logs a recent food again with its last amount: Add, the food, Save', async () => {
    const { db, user } = await setup();
    await user.click(button('Add'));
    await search();
    await user.click(within(screen.getByRole('region', { name: 'Recent' })).getByRole('link', { name: /Ovesné vločky/ }));
    await field('Amount');
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.get('new-1')).toMatchObject({ foodId: fdcOats.id, amount: 80, time: '12:30', meal: 'lunch' });
  });

  it('shows recents of the picked meal first, then favourites and recipes', async () => {
    const { user } = await setup();
    await user.click(button('Add'));
    const input = await search();
    expect(document.activeElement).toBe(input);
    expect(pressed('Lunch')).toBe(true);
    const oats = 'Ovesné vločky379 kcal per 100 g · estimated';
    const milk = 'Mléko polotučné47 kcal per 100 ml · measured';
    expect(links('Recent')).toEqual([oats, milk]);
    expect(links('Favourites')).toEqual([milk]);
    expect(links('My recipes')).toEqual(['Ovesná kaše110 kcal per 100 g · estimated']);
    await user.click(button('Breakfast'));
    await waitFor(() => {
      expect(links('Recent')).toEqual([milk, oats]);
    });
  });

  it('carries a picked meal over to the amount picker (Q40)', async () => {
    const { db, user } = await setup();
    await user.click(button('Add'));
    await search();
    await user.click(button('Dinner'));
    await waitFor(() => {
      expect(pressed('Dinner')).toBe(true);
    });
    await user.type(await search(), 'mleko');
    await user.click(screen.getByRole('link', { name: /Mléko/ }));
    await field('Amount');
    expect(pressed('Dinner')).toBe(true);
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.get('new-1')).toMatchObject({ time: '12:30', meal: 'dinner' });
  });

  it('finds foods as you type, and says when there are none or too many', async () => {
    const many = Array.from({ length: 35 }, (_, i): Food => ({ ...fdcOats, id: `rice-${String(i)}`, name: `Rýže ${String(i)}`, nameEn: 'Rice' }));
    const { user } = await setup({ foods: [fdcOats, ...many] });
    await user.click(button('Add'));
    await user.type(await search(), 'oats');
    expect(links('Results')).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Recent' })).toBeNull();
    await user.type(await search(), 'x');
    expect(screen.getByText('No food found.')).toBeTruthy();
    await user.clear(await search());
    await user.type(await search(), 'ryze');
    expect(links('Results')).toHaveLength(30);
    expect(screen.getByText('Showing 30 of 35. Type more to narrow it down.')).toBeTruthy();
  });

  it('says when the library is empty', async () => {
    const { user } = await setup({ foods: [], entries: [] });
    await user.click(button('Add'));
    expect(await screen.findByText(/No foods in the library yet/)).toBeTruthy();
  });
});

describe('quick add', () => {
  it('logs kcal and protein: Quick add, kcal, protein, Save', async () => {
    const { db, user } = await setup({ entries: [] });
    await user.click(button('Quick add'));
    const energy = await field('Energy');
    expect(document.activeElement).toBe(energy);
    await user.type(await field('Energy'), '250');
    await user.type(await field('Protein'), '10');
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toEqual([{ ...quickAdd, id: 'new-1', time: '12:30', meal: 'lunch' }]);
  });

  it('takes the meal picked on the add screen, and on a past day has no time (Q39, Q40)', async () => {
    const { db, user } = await setup({ entries: [] });
    await user.click(button('Previous day'));
    await user.click(button('Add'));
    await search();
    expect(pressed('Snacks')).toBe(true);
    await user.click(button('Breakfast'));
    await waitFor(() => {
      expect(pressed('Breakfast')).toBe(true);
    });
    await user.click(button('Quick add'));
    await user.type(await field('Energy'), '90');
    await user.type(await field('Name'), 'Rohlík');
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toMatchObject([
      { date: '2026-12-19', time: null, meal: 'breakfast', name: 'Rohlík', nutrients: { kcal: 90, proteinG: null } },
    ]);
  });

  it('says why it cannot save, and saves nothing', async () => {
    const { db, user } = await setup({ entries: [] });
    await user.click(button('Quick add'));
    await field('Energy');
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Energy: enter the kcal.');
    expect(await db.foodEntries.count()).toBe(0);
  });

  it('opens from the day view filled in, to change or delete (Q35)', async () => {
    const { db, user } = await setup({ entries: [quickAdd] });
    await user.click(screen.getByRole('link', { name: /Quick add/ }));
    expect((await field('Energy')).value).toBe('250');
    expect((await field('Fat')).value).toBe('');
    expect(pressed('Snacks')).toBe(true);
    await user.clear(await field('Energy'));
    await user.type(await field('Energy'), '300');
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toEqual([{ ...quickAdd, nutrients: { ...quickAdd.nutrients, kcal: 300 } }]);

    act(() => {
      goTo('#/food/entry/entry-quick');
    });
    await field('Energy');
    await user.click(button('Delete'));
    await user.click(button('Confirm delete'));
    await dayView();
    expect(await db.foodEntries.count()).toBe(0);
  });
});

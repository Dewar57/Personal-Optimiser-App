// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { freshDb } from '../../test/db.ts';
import { fdcOats, labelMilk, milkEntry, quickAdd } from '../../test/foodFixtures.ts';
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

async function setup(hash: string, { foods = [labelMilk], entries = [] }: { foods?: Food[]; entries?: FoodEntry[] } = {}) {
  const db = freshDb();
  await db.foods.bulkPut(foods);
  await db.foodEntries.bulkPut(entries);
  goTo(hash);
  const user = userEvent.setup();
  render(<FoodScreen db={db} now={NOW} timeZone={TZ} newId={() => 'new-1'} />);
  return { db, user };
}

const amount = () => screen.findByLabelText<HTMLInputElement>(/^Amount/);
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const pressed = (name: string | RegExp) => button(name).getAttribute('aria-pressed') === 'true';
const nutrition = () => screen.getByLabelText('Nutrition').textContent;
const dayView = () => screen.findByRole('heading', { name: 'Totals' });

describe('amount picker, new entry', () => {
  it('types an amount with live numbers and saves it at the current time and its meal', async () => {
    const { db, user } = await setup('#/food/amount/milk-1');
    expect((await amount()).value).toBe('');
    expect(document.activeElement).toBe(await amount());
    expect(nutrition()).toBe('–');
    await user.type(await amount(), '200');
    expect(nutrition()).toBe('94 kcal · 7 g protein · 3 g fat · 10 g carbohydrate · fibre not known · measured');
    await user.click(screen.getByLabelText('Estimated'));
    expect(nutrition()).toMatch(/assumed$/);
    await user.click(screen.getByLabelText('Estimated'));
    expect(pressed('Lunch')).toBe(true);
    await user.click(button('Save'));
    await dayView();
    expect(window.location.hash).toBe('#/food');
    expect(await db.foodEntries.toArray()).toEqual([
      {
        ...milkEntry,
        id: 'new-1',
        time: '12:30',
        meal: 'lunch',
        amount: 200,
        portion: 'weighed',
        nutrients: { kcal: 94, proteinG: 6.8, fatG: 3, carbsG: 9.8, fibreG: null },
        quality: 'measured',
      },
    ]);
  });

  it('counts servings with − and + (Q37)', async () => {
    const { db, user } = await setup('#/food/amount/milk-1');
    await amount();
    await user.click(button('1 hrnek = 250 ml'));
    expect(button('One serving less').disabled).toBe(true);
    await user.click(button('One serving more'));
    expect((await amount()).value).toBe('500');
    expect(screen.getByText('2 × 1 hrnek')).toBeTruthy();
    // A second tap on the chip keeps the count.
    await user.click(button('1 hrnek = 250 ml'));
    expect((await amount()).value).toBe('500');
    for (let i = 2; i < 20; i += 1) await user.click(button('One serving more'));
    expect(button('One serving more').disabled).toBe(true);
    await user.clear(await amount());
    expect(pressed('1 hrnek = 250 ml')).toBe(false);
    await user.click(button('1 hrnek = 250 ml'));
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toMatchObject([{ amount: 250, portion: 'serving', quality: 'estimated' }]);
  });

  it('logs a food again with its last amount in one tap', async () => {
    const { db, user } = await setup('#/food/amount/milk-1', { entries: [milkEntry] });
    expect((await amount()).value).toBe('250');
    expect(screen.getByText('Last time: 250 ml on 2026-12-20')).toBeTruthy();
    expect(pressed('1 hrnek = 250 ml')).toBe(true);
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.get('new-1')).toEqual({ ...milkEntry, id: 'new-1', time: '12:30', meal: 'lunch' });
  });

  it('on a past day starts without a time, and the meal follows the time until picked (Q39)', async () => {
    const { db, user } = await setup('#/food');
    await dayView();
    await user.click(button('Previous day'));
    act(() => {
      goTo('#/food/amount/milk-1');
    });
    await user.type(await amount(), '100');
    expect(screen.getByLabelText<HTMLInputElement>('Time').value).toBe('');
    expect(pressed('Snacks')).toBe(true);
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '18:15' } });
    expect(pressed('Dinner')).toBe(true);
    await user.click(button('Lunch'));
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '08:00' } });
    expect(pressed('Lunch')).toBe(true);
    await user.click(button('Save'));
    await dayView();
    // Back on the day it was logged on.
    expect(screen.getByLabelText<HTMLInputElement>('Date').value).toBe('2026-12-19');
    expect(await db.foodEntries.toArray()).toMatchObject([{ date: '2026-12-19', time: '08:00', meal: 'lunch' }]);
  });

  it('says why it cannot save, and saves nothing', async () => {
    const { db, user } = await setup('#/food/amount/milk-1');
    await user.type(await amount(), '0');
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Enter an amount above 0 and up to 5000 ml.');
    expect(await db.foodEntries.count()).toBe(0);
  });

  it('asks for the edible part of a food with peel or bones (Q29)', async () => {
    await setup('#/food/amount/fdc-173904', { foods: [{ ...fdcOats, ediblePortion: 0.72 }] });
    await amount();
    expect(screen.getByText(/without peel, bones or stones \(about 72 % of the whole food\)/)).toBeTruthy();
    cleanup();
    await setup('#/food/amount/fdc-173904', { foods: [fdcOats] });
    await amount();
    expect(screen.queryByText(/without peel/)).toBeNull();
  });

  it('says when the food is not in the library', async () => {
    await setup('#/food/amount/nope');
    expect(await screen.findByText(/Food not found/)).toBeTruthy();
  });
});

describe('amount picker, logged entry (Q35)', () => {
  it('opens from the day view filled in, and saves the change in place', async () => {
    const { db, user } = await setup('#/food', { entries: [milkEntry] });
    await user.click(await screen.findByRole('link', { name: /Mléko polotučné/ }));
    expect((await amount()).value).toBe('250');
    expect(screen.getByLabelText<HTMLInputElement>('Time').value).toBe('07:45');
    expect(pressed('Breakfast')).toBe(true);
    await user.click(button('One serving more'));
    // The logged meal stays when the time changes.
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '12:00' } });
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toEqual([
      {
        ...milkEntry,
        time: '12:00',
        amount: 500,
        nutrients: { kcal: 235, proteinG: 17, fatG: 7.5, carbsG: 24.5, fibreG: null },
      },
    ]);
  });

  it('deletes after a second tap', async () => {
    const { db, user } = await setup('#/food/entry/entry-milk', { entries: [milkEntry] });
    await amount();
    await user.click(button('Delete'));
    expect(await db.foodEntries.count()).toBe(1);
    await user.click(button('Confirm delete'));
    await dayView();
    expect(await db.foodEntries.count()).toBe(0);
  });

  it('keeps the logged values when the food changed or is gone, and says so', async () => {
    await setup('#/food/entry/entry-milk', { entries: [milkEntry], foods: [{ ...labelMilk, revision: 3 }] });
    expect(await screen.findByText(/This food was changed since/)).toBeTruthy();
    cleanup();
    const { db, user } = await setup('#/food/entry/entry-milk', { entries: [milkEntry], foods: [] });
    expect(await screen.findByText(/no longer in the library/)).toBeTruthy();
    await user.clear(await amount());
    await user.type(await amount(), '125');
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toMatchObject([{ amount: 125, nutrients: { kcal: 58.75 }, foodRevision: 2 }]);
  });

  it('a quick add does not open yet, from the day view or by its address', async () => {
    await setup('#/food', { entries: [quickAdd] });
    const snacks = within(await screen.findByRole('region', { name: 'Snacks' }));
    expect(snacks.queryByRole('link')).toBeNull();
    act(() => {
      goTo('#/food/entry/entry-quick');
    });
    expect(await screen.findByText(/Entry not found/)).toBeTruthy();
  });
});

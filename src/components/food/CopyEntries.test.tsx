// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { freshDb } from '../../test/db.ts';
import { labelMilk, milkEntry, noSeed, quickAdd } from '../../test/foodFixtures.ts';
import { pickDay } from '../../test/weekStrip.ts';
import { WeekStrip } from '../WeekStrip.tsx';
import { FoodScreen } from './FoodScreen.tsx';

const TODAY = '2026-12-21';
const NOW = new Date('2026-12-21T11:30:00Z');

function goTo(hash: string) {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

beforeEach(() => {
  goTo('#/food?day=today');
});
afterEach(cleanup);

/** Yesterday (2026-12-20) has a breakfast and a snack. */
async function setup(more: FoodEntry[] = []) {
  const db = freshDb();
  await db.foods.put(labelMilk);
  await db.foodEntries.bulkPut([milkEntry, quickAdd, ...more]);
  const user = userEvent.setup();
  let n = 0;
  render(
    <>
      <WeekStrip db={db} today={TODAY} />
      <FoodScreen seed={noSeed} db={db} now={NOW} timeZone="Europe/Prague" newId={() => `new-${String((n += 1))}`} />
    </>,
  );
  await dayView();
  let taps = 0;
  const tap = async (name: string) => {
    taps += 1;
    await user.click(await screen.findByRole('button', { name }));
  };
  const on = (date: string) => db.foodEntries.where('date').equals(date).toArray();
  return { db, user, tap, on, taps: () => taps };
}

const dayView = () => screen.findByRole('heading', { name: 'Totals' });
const button = (name: string) => screen.queryByRole('button', { name });

describe('copy screen', () => {
  it("copies yesterday's breakfast to today within 3 taps (T5)", async () => {
    const { tap, on, taps } = await setup();
    await tap('Copy from another day');
    await tap('Copy Breakfast');
    await dayView();
    expect(taps()).toBeLessThanOrEqual(3);
    expect(await on(TODAY)).toEqual([{ ...milkEntry, id: 'new-1', date: TODAY }]);
    expect(await on('2026-12-20')).toHaveLength(2);
  });

  it('copies the whole day without asking when only other meals have entries', async () => {
    const { tap, on } = await setup([{ ...quickAdd, id: 'lunch', date: TODAY, meal: 'lunch' }]);
    await tap('Copy from another day');
    await tap('Copy the whole day');
    await dayView();
    expect((await on(TODAY)).map((e) => [e.id, e.meal, e.time])).toEqual([
      ['lunch', 'lunch', null],
      ['new-1', 'breakfast', '07:45'],
      ['new-2', 'snacks', null],
    ]);
  });

  it('asks to confirm before adding to a meal that has entries (Q56)', async () => {
    const { tap, on } = await setup([{ ...milkEntry, id: 'today', date: TODAY }]);
    await tap('Copy from another day');
    await tap('Copy the whole day');
    expect(screen.getByRole('status').textContent).toBe('Already on 21.12.2026: Breakfast (1 entry).');
    // Asking about one copy does not confirm another.
    await tap('Copy Breakfast');
    expect(screen.getByRole('status').textContent).toBe('Breakfast already has 1 entry on 21.12.2026.');
    expect(button('Copy the whole day')).toBeTruthy();
    expect(await on(TODAY)).toHaveLength(1);
    await tap('Confirm copy of Breakfast');
    await dayView();
    expect(await on(TODAY)).toHaveLength(2);
  });

  it('copies once on a double tap', async () => {
    const { user, tap, on } = await setup();
    await tap('Copy from another day');
    await user.dblClick(await screen.findByRole('button', { name: 'Copy Breakfast' }));
    await dayView();
    expect(await on(TODAY)).toHaveLength(1);
  });

  it('copies to the past day shown, from any other day up to today', async () => {
    const { user, tap, on } = await setup();
    await pickDay(user, '2026-12-19');
    await tap('Copy from another day');
    expect(await screen.findByText('No food logged on 18.12.2026.')).toBeTruthy();
    expect(button('Copy the whole day')).toBeNull();
    await tap('Next day');
    expect(screen.getByText(/This is the day you are copying to/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-25' } });
    expect(screen.getByLabelText<HTMLInputElement>('Date').value).toBe(TODAY);
    await tap('Previous day');
    await tap('Copy Snacks');
    await dayView();
    expect(await on('2026-12-19')).toEqual([{ ...quickAdd, id: 'new-1', date: '2026-12-19' }]);
  });

  it('shows why a copy was refused, and copies nothing', async () => {
    const { db, tap, on } = await setup();
    await db.foods.put({ ...labelMilk, nutrients: { ...labelMilk.nutrients, caffeineMg: 900 }, revision: 3 });
    await tap('Copy from another day');
    await tap('Copy the whole day');
    expect((await screen.findByRole('alert')).textContent).toMatch(/Mléko polotučné.*caffeineMg/s);
    expect(await on(TODAY)).toEqual([]);
  });
});

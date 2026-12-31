// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearUndoLine } from '../../app/undo.ts';
import { UndoLine } from '../../app/UndoLine.tsx';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { freshDb } from '../../test/db.ts';
import { fdcOats, labelMilk, mateEntry, mateLeaf, milkEntry, noSeed, porridge, quickAdd } from '../../test/foodFixtures.ts';
import { OFF_EAN, offProduct } from '../../test/openFoodFactsFixture.ts';
import { pickDay } from '../../test/weekStrip.ts';
import { WeekStrip } from '../WeekStrip.tsx';
import { TICK_MS } from './AddFood.tsx';
import { FoodScreen } from './FoodScreen.tsx';

const TZ = 'Europe/Prague';
const NOW = new Date('2026-12-20T11:30:00Z'); // 12:30 in Prague

function goTo(hash: string) {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

beforeEach(() => {
  goTo('#/food?day=today');
});
afterEach(() => {
  cleanup();
  act(clearUndoLine);
  vi.useRealTimers();
});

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

interface Options {
  foods?: Food[];
  entries?: FoodEntry[];
  /** `null`: the real clock, which a test can set. */
  now?: Date | null;
}

async function setup({ foods = [fdcOats, labelMilk, porridge], entries = [milkEntry, oatsEntry], now = NOW }: Options = {}) {
  const db = freshDb();
  await db.foods.bulkPut(foods);
  await db.foodEntries.bulkPut(entries);
  const user = userEvent.setup();
  let ids = 0;
  render(
    <>
      <WeekStrip db={db} today="2026-12-20" />
      <FoodScreen seed={noSeed} db={db} {...(now !== null && { now })} timeZone={TZ} newId={() => `new-${String((ids += 1))}`} />
      <UndoLine />
    </>,
  );
  await dayView();
  // The tap budget (plan §1): a press is one tap, and so is typing a value into a field.
  let taps = 0;
  const tap = async (target: HTMLElement) => {
    taps += 1;
    await user.click(target);
  };
  /** Types over what is in the field, without clearing it first. */
  const typeInto = async (target: HTMLElement, value: string) => {
    await tap(target);
    await user.keyboard(value);
  };
  return { db, user, tap, typeInto, taps: () => taps };
}

/** The + of a meal on the day. */
const addTo = (meal: string) => screen.getByRole('link', { name: `Add to ${meal}` });
/** Another page, without a tap on the day; without a meal the clock decides. */
const open = (hash: string) => {
  act(() => {
    goTo(hash);
  });
};
const dayView = () => screen.findByRole('heading', { name: 'Totals' });
const search = () => screen.findByLabelText<HTMLInputElement>('Search foods');
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const pressed = (name: string) => button(name).getAttribute('aria-pressed') === 'true';
const field = (name: string) => screen.findByLabelText<HTMLInputElement>(new RegExp(`^${name}`));
const plus = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`^Log ${name}, `) });
const line = () => document.querySelector('.undo-line')?.textContent ?? null;
const logged = (text: string) =>
  waitFor(() => {
    expect(line()).toBe(`Logged: ${text}Undo`);
  });
const pickMeal = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.selectOptions(screen.getByRole('combobox', { name: 'Meal' }), name);
  await screen.findByRole('heading', { name: `Add to ${name}` });
};
const OATS = 'Ovesné vločky 80 g · 303 kcal · 11 g protein · estimated';
const MILK = 'Mléko polotučné 250 ml · 118 kcal · 9 g protein · estimated';
const PORRIDGE = 'Ovesná kaše 110 kcal per 100 g · estimated';
const links = (section: string) =>
  within(screen.getByRole('region', { name: section }))
    .getAllByRole('link')
    .map((l) => l.textContent);

describe('add screen', () => {
  it('logs a recent food again with its last amount within 2 taps (T1)', async () => {
    const { db, tap, taps } = await setup();
    await tap(addTo('Lunch'));
    await search();
    await tap(plus('Ovesné vločky'));
    await logged('Ovesné vločky, 80 g');
    expect(taps()).toBeLessThanOrEqual(2);
    expect(await db.foodEntries.get('new-1')).toMatchObject({ date: '2026-12-20', foodId: fdcOats.id, amount: 80, time: '12:30', meal: 'lunch' });
  });

  it('logs three known foods in one meal within 4 taps, and the list neither closes nor jumps', async () => {
    const porridgeEntry: FoodEntry = { ...oatsEntry, id: 'entry-porridge', time: '08:00', meal: 'breakfast', foodId: porridge.id, name: porridge.name, amount: 350, source: 'recipe', portion: 'serving' };
    const { db, tap, taps } = await setup({ entries: [milkEntry, oatsEntry, porridgeEntry] });
    await tap(addTo('Lunch'));
    await search();
    const before = links('Recent');
    expect(before[0]).toBe(OATS);
    for (const name of ['Ovesná kaše', 'Mléko polotučné', 'Ovesné vločky']) {
      await tap(plus(name));
      await waitFor(() => {
        expect(line()).toContain(`Logged: ${name}, `);
      });
      expect(links('Recent')).toEqual(before);
    }
    expect(taps()).toBeLessThanOrEqual(4);
    expect(await db.foodEntries.bulkGet(['new-1', 'new-2', 'new-3'])).toMatchObject(
      [porridge, labelMilk, fdcOats].map((f) => ({ foodId: f.id, date: '2026-12-20', time: '12:30', meal: 'lunch' })),
    );
  });

  it.each([
    ['never logged', [milkEntry]],
    ['with a last amount to type over', [milkEntry, oatsEntry]],
  ])('logs a food found by search with another amount within 5 taps (T2), %s', async (_, entries) => {
    const { db, tap, typeInto, taps } = await setup({ entries });
    await tap(addTo('Lunch'));
    await typeInto(await search(), 'vlocky');
    await tap(within(screen.getByRole('region', { name: 'Results' })).getByRole('link', { name: /Ovesné vločky/ }));
    await typeInto(await field('Amount'), '120');
    await tap(button('Log'));
    await dayView();
    expect(taps()).toBeLessThanOrEqual(5);
    expect(await db.foodEntries.get('new-1')).toMatchObject({ foodId: fdcOats.id, amount: 120, portion: 'weighed', meal: 'lunch' });
  });

  it('logs half a portion of a food within 4 taps', async () => {
    const { db, tap, typeInto, taps } = await setup({ entries: [{ ...milkEntry, date: '2026-12-19' }] });
    await tap(addTo('Lunch'));
    await search();
    await tap(screen.getByRole('link', { name: /Mléko/ }));
    await typeInto(await field('Amount'), '0,5');
    await tap(button('Log'));
    await dayView();
    expect(taps()).toBeLessThanOrEqual(4);
    expect(await db.foodEntries.get('new-1')).toMatchObject({ amount: 125, portion: 'serving', meal: 'lunch' });
  });

  it('shows one list at a time, recents of the picked meal first', async () => {
    const { user } = await setup();
    open('#/food/add');
    const input = await search();
    // The keypad would cover the list.
    expect(document.activeElement).not.toBe(input);
    expect(screen.getByRole('heading', { name: 'Add to Lunch' })).toBeTruthy();
    expect(pressed('Recent')).toBe(true);
    expect(links('Recent')).toEqual([OATS, MILK]);
    await user.click(button('Favourites'));
    expect(links('Favourites')).toEqual([MILK]);
    expect(screen.queryByRole('region', { name: 'Recent' })).toBeNull();
    await user.click(button('Recipes'));
    expect(links('Recipes')).toEqual([PORRIDGE]);
    expect(button('New recipe')).toBeTruthy();
    await user.click(button('Recent'));
    await pickMeal(user, 'Breakfast');
    expect(links('Recent')).toEqual([MILK, OATS]);
  });

  it('carries a picked meal over to the amount picker (Q40)', async () => {
    const { db, user } = await setup();
    open('#/food/add');
    await search();
    await pickMeal(user, 'Dinner');
    await user.type(await search(), 'mleko');
    await user.click(screen.getByRole('link', { name: /Mléko/ }));
    await field('Amount');
    expect(pressed('Dinner')).toBe(true);
    await user.click(button('Log'));
    await dayView();
    expect(await db.foodEntries.get('new-1')).toMatchObject({ time: '12:30', meal: 'dinner' });
  });

  it('finds foods as you type, and says when there are none or too many', async () => {
    const many = Array.from({ length: 35 }, (_, i): Food => ({ ...fdcOats, id: `rice-${String(i)}`, name: `Rýže ${String(i)}`, nameEn: 'Rice' }));
    const { user } = await setup({ foods: [fdcOats, ...many] });
    open('#/food/add');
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
    await setup({ foods: [], entries: [] });
    open('#/food/add');
    expect(await screen.findByText(/No foods in the library yet/)).toBeTruthy();
  });

  it('makes a first recipe without the Food library, and goes on to its amount in the meal', async () => {
    const { db, user } = await setup({ foods: [fdcOats], entries: [] });
    open('#/food/add/dinner');
    await search();
    await user.click(button('Recipes'));
    expect(screen.getByText('No recipes yet.')).toBeTruthy();
    await user.click(button('New recipe'));
    await user.type(await field('Name'), 'Kaše');
    expect(screen.getByRole('link', { name: 'Back to Add food' }).getAttribute('href')).toBe('#/food/add/dinner');
    await user.type(screen.getByLabelText('Add an ingredient'), 'vlocky');
    await user.click(button('Add Ovesné vločky'));
    await user.keyboard('80');
    // A missing food is added on the way, and the meal is still known.
    await user.type(screen.getByLabelText('Add an ingredient'), 'Kakao 1/2');
    await user.click(button('New food “Kakao 1/2”'));
    expect((await field('Name')).value).toBe('Kakao 1/2');
    await user.type(await field('Energy'), '300');
    await user.click(button('Label'));
    await user.click(button('Save'));
    await screen.findByLabelText('Amount of Kakao 1/2');
    await user.keyboard('20');
    await user.click(button('Save'));
    await user.type(await screen.findByLabelText('Amount'), '100');
    expect(pressed('Dinner')).toBe(true);
    await user.click(button('Log'));
    await dayView();
    expect((await db.foodEntries.toArray()).map((e) => [e.name, e.meal, e.amount])).toEqual([['Kaše', 'dinner', 100]]);
  });

  it('says in one line when a list is empty', async () => {
    const { user } = await setup({ foods: [fdcOats], entries: [] });
    open('#/food/add');
    expect(await screen.findByText(/^No recent foods yet/)).toBeTruthy();
    await user.click(button('Favourites'));
    expect(screen.getByText(/^No favourites yet/)).toBeTruthy();
    await user.click(button('Recipes'));
    expect(screen.getByText(/^No recipes yet/)).toBeTruthy();
  });
});

describe('a barcode in the search (design step 2, commit 8)', () => {
  const MILK_EAN = labelMilk.barcode ?? '';
  const fetchFn = vi.fn<typeof fetch>();
  const lookUp = `Look up ${OFF_EAN} on Open Food Facts`;
  const lookUpRow = () => button(`${lookUp} Not in your library. Only the barcode is sent.`);
  const typeNumber = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
    await user.clear(await search());
    await user.type(await search(), text);
  };
  beforeEach(() => {
    fetchFn.mockReset();
    fetchFn.mockImplementation(() => Promise.resolve(new Response(JSON.stringify(offProduct()))));
    vi.stubGlobal('fetch', fetchFn);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('finds the food of the library, typed or pasted with spaces, and its + logs what the amount screen logs', async () => {
    const { db, user } = await setup();
    open('#/food/add/dinner');
    await user.click(await search());
    await user.paste(' 4 006381\u00a0333931 ');
    expect(links('Results')).toEqual([MILK]);
    expect(screen.queryByRole('button', { name: /^(Look up|New food)/ })).toBeNull();
    await user.click(plus('Mléko polotučné'));
    await logged('Mléko polotučné, 250 ml');
    await user.click(within(screen.getByRole('region', { name: 'Results' })).getByRole('link'));
    await field('Amount');
    await user.click(button('Log'));
    await dayView();
    const [byPlus, byForm] = await db.foodEntries.bulkGet(['new-1', 'new-2']);
    expect(byPlus).toMatchObject({ foodId: labelMilk.id, meal: 'dinner', amount: 250 });
    expect(byForm).toEqual({ ...byPlus, id: 'new-2' });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('shows both foods with the barcode, an archived one only when there is no other, and logging that one brings it back', async () => {
    const second: Food = { ...labelMilk, id: 'milk-2', name: 'Mléko z druhého zařízení', updatedAt: '2026-12-22T11:00:00.000Z' };
    const { db, user } = await setup({ foods: [labelMilk, second] });
    open('#/food/add');
    await typeNumber(user, MILK_EAN);
    expect(links('Results')).toEqual(['Mléko z druhého zařízení 47 kcal per 100 ml · measured', MILK]);

    await db.foods.put({ ...labelMilk, archived: true });
    await waitFor(() => {
      expect(links('Results')).toHaveLength(1);
    });
    expect(links('Results')[0]).toMatch(/^Mléko z druhého/);
    await db.foods.delete(second.id);
    await waitFor(() => {
      expect(links('Results')).toEqual([MILK]);
    });
    await user.click(screen.getByRole('link', { name: /Mléko/ }));
    expect(await screen.findByText(/logging brings it back/)).toBeTruthy();
    await user.click(button('Log'));
    await dayView();
    expect((await db.foods.get(labelMilk.id))?.archived).toBe(false);
  });

  it('sends an unknown number only after the tap, once, and goes on to the amount in the meal', async () => {
    const { db, user } = await setup();
    open('#/food/add/dinner');
    await typeNumber(user, OFF_EAN);
    expect(screen.queryByRole('button', { name: /^New food/ })).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
    await user.click(lookUpRow());
    expect((await field('Name')).value).toBe('Testovací sušenky');
    expect(window.location.hash).toBe(`#/food/scan/dinner/${OFF_EAN}`);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn.mock.calls[0]?.[0]).toMatch(new RegExp(`/product/${OFF_EAN}\\?fields=`));
    await user.click(button('Save'));
    await field('Amount');
    expect(pressed('Dinner')).toBe(true);
    expect((await db.foods.toArray()).map((f) => f.barcode)).toContain(OFF_EAN);
  });

  it('without a picked meal has "-" in the address; opened again it sends nothing before a tap', async () => {
    const { user } = await setup();
    open('#/food/add');
    await typeNumber(user, OFF_EAN);
    await user.click(lookUpRow());
    await field('Name');
    expect(window.location.hash).toBe(`#/food/scan/-/${OFF_EAN}`);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    open('#/food/add');
    await search();
    open(`#/food/scan/-/${OFF_EAN}`);
    expect(await screen.findByText(`${OFF_EAN} is not in your library. Only the barcode is sent.`)).toBeTruthy();
    expect(fetchFn).toHaveBeenCalledTimes(1);
    await user.click(button(lookUp));
    await field('Name');
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('opened by its address, a number of the library goes to its amount, and nothing is sent', async () => {
    await setup();
    open(`#/food/scan/dinner/${MILK_EAN}`);
    await field('Amount');
    expect(window.location.hash).toBe(`#/food/amount/${labelMilk.id}/dinner`);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('offline sends nothing, says so, and keeps the barcode in the new food', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const { user } = await setup();
    open('#/food/add');
    await typeNumber(user, OFF_EAN);
    await user.click(lookUpRow());
    expect((await field('Barcode')).value).toBe(OFF_EAN);
    expect(screen.getByRole('status').textContent).toMatch(/^Offline, so not looked up/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('searches a wrong number as text, with a hint', async () => {
    const { user } = await setup({ foods: [fdcOats, { ...labelMilk, name: 'Mléko 8590000000016' }] });
    open('#/food/add');
    await typeNumber(user, '8590000000016');
    expect(links('Results')).toHaveLength(1);
    expect(screen.queryByText(/^No food found/)).toBeNull();
    expect(screen.getByText(/Not a valid barcode/)).toBeTruthy();
    await typeNumber(user, '8590000000026');
    expect(screen.getByText('No food found. Not a valid barcode: type all 8, 12 or 13 digits and check them.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Look up/ })).toBeNull();
    expect(button('New food “8590000000026”')).toBeTruthy();
    await typeNumber(user, '1234567');
    expect(screen.getByText('No food found.')).toBeTruthy();
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('+ on a food (design step 2, §3)', () => {
  it('takes the last amount of the same meal first, and so does the amount screen', async () => {
    const { db, user } = await setup({ entries: [milkEntry, { ...milkEntry, id: 'dinner', date: '2026-12-01', meal: 'dinner', amount: 100, portion: 'weighed' }] });
    open('#/food/add');
    await search();
    expect(links('Recent')).toEqual([MILK]);
    await pickMeal(user, 'Dinner');
    expect(links('Recent')).toEqual(['Mléko polotučné 100 ml · 47 kcal · 3 g protein · measured']);
    await user.click(plus('Mléko polotučné'));
    await logged('Mléko polotučné, 100 ml');
    await user.click(screen.getByRole('link', { name: /Mléko/ }));
    expect((await field('Amount')).value).toBe('100');
    await user.click(button('Log'));
    await dayView();
    const [byPlus, byForm] = await db.foodEntries.bulkGet(['new-1', 'new-2']);
    expect(byPlus).toMatchObject({ amount: 100, portion: 'weighed', meal: 'dinner', time: '12:30' });
    expect(byForm).toEqual({ ...byPlus, id: 'new-2' });
  });

  it('logs half a serving again, as the amount screen does', async () => {
    const { db, user } = await setup({ entries: [{ ...milkEntry, date: '2026-12-19', amount: 125 }] });
    open('#/food/add/lunch');
    await search();
    await user.click(plus('Mléko polotučné'));
    await logged('Mléko polotučné, 125 ml');
    await user.click(screen.getByRole('link', { name: /Mléko/ }));
    expect((await field('Amount')).value).toBe('0.5');
    await user.click(button('Log'));
    await dayView();
    const [byPlus, byForm] = await db.foodEntries.bulkGet(['new-1', 'new-2']);
    expect(byPlus).toMatchObject({ amount: 125, portion: 'serving', quality: 'estimated' });
    expect(byForm).toEqual({ ...byPlus, id: 'new-2' });
  });

  it('is there for search results too, not for a food never logged in its unit, and a log does not change their order', async () => {
    const inGrams: Food = { ...labelMilk, id: 'milk-g', name: 'Mléko sušené', basis: '100g', servings: [] };
    const { user } = await setup({ foods: [labelMilk, inGrams, { ...labelMilk, id: 'milk-3', name: 'Mléko plnotučné' }], entries: [milkEntry, { ...milkEntry, id: 'e3', foodId: 'milk-3', name: 'Mléko plnotučné', date: '2026-12-19' }, { ...milkEntry, id: 'ml', foodId: 'milk-g' }] });
    open('#/food/add');
    await user.type(await search(), 'mleko');
    const before = links('Results');
    expect(before).toContain('Mléko sušené 47 kcal per 100 g · measured');
    expect(screen.queryByRole('button', { name: /^Log Mléko sušené/ })).toBeNull();
    await user.click(plus('Mléko plnotučné'));
    await logged('Mléko plnotučné, 250 ml');
    expect(links('Results')).toEqual(before);
  });

  it('logs once for a double tap, and one more after its tick is gone', async () => {
    const { db, user } = await setup();
    open('#/food/add');
    await search();
    await user.dblClick(plus('Ovesné vločky'));
    await logged('Ovesné vločky, 80 g');
    expect(plus('Ovesné vločky').getAttribute('aria-disabled')).toBe('true');
    expect(plus('Mléko polotučné').getAttribute('aria-disabled')).toBe('false');
    expect(await db.foodEntries.count()).toBe(3);
    await waitFor(
      () => {
        expect(plus('Ovesné vločky').getAttribute('aria-disabled')).toBe('false');
      },
      { timeout: TICK_MS + 1000 },
    );
    await user.click(plus('Ovesné vločky'));
    await waitFor(async () => {
      expect(await db.foodEntries.count()).toBe(4);
    });
  });

  it('has no time on a past day, and copies no length of a mate session', async () => {
    const { db, user } = await setup({ foods: [mateLeaf], entries: [mateEntry] });
    await pickDay(user, '2026-12-18');
    open('#/food/add');
    await search();
    expect(links('Recent')).toEqual(['Yerba maté 50 g · 0 kcal · 0 g protein · 450 mg caffeine · assumed']);
    await user.click(plus('Yerba maté'));
    await logged('Yerba maté, 50 g');
    const entry = await db.foodEntries.get('new-1');
    expect(entry).toMatchObject({ date: '2026-12-18', time: null, meal: 'snacks', nutrients: { caffeineMg: 450 } });
    expect(entry).not.toHaveProperty('drunkOverMin');
  });

  it('logs the time of the tap into the meal of the title, also when the clock has moved on', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T09:25:00Z') }); // 10:25, breakfast
    const { db, user } = await setup({ now: null });
    open('#/food/add');
    await search();
    vi.setSystemTime(new Date('2026-12-20T09:35:00Z')); // 10:35, the meal of the clock is snacks
    await user.click(plus('Mléko polotučné'));
    await logged('Mléko polotučné, 250 ml');
    expect(await db.foodEntries.get('new-1')).toMatchObject({ time: '10:35', meal: 'breakfast' });
    expect(screen.getByRole('heading', { name: 'Add to Breakfast' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Mléko/ }).getAttribute('href')).toBe('#/food/amount/milk-1/breakfast');
  });

  it('after midnight never puts a time of the new day on the day before, and goes on with the new day', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T22:58:00Z') }); // 23:58
    const { db, user } = await setup({ now: null });
    open('#/food/add');
    await search();
    vi.setSystemTime(new Date('2026-12-21T06:30:00Z')); // 07:30 the next morning
    await user.click(plus('Mléko polotučné'));
    await logged('Mléko polotučné, 250 ml');
    expect(await db.foodEntries.get('new-1')).toMatchObject({ date: '2026-12-20', time: null, meal: 'snacks' });
    expect(await screen.findByRole('heading', { name: 'Add to Breakfast' })).toBeTruthy();
    expect(screen.getByText('21.12.2026')).toBeTruthy();
  });

  it('says why nothing was logged, and can be tapped again', async () => {
    const { db, user } = await setup();
    open('#/food/add');
    await search();
    const failing = () => {
      throw new Error('disk full');
    };
    db.foodEntries.hook('creating', failing);
    await user.click(plus('Ovesné vločky'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/^Ovesné vločky was not logged: .*disk full/);
    expect(line()).toBeNull();
    db.foodEntries.hook('creating').unsubscribe(failing);
    await user.click(plus('Ovesné vločky'));
    await logged('Ovesné vločky, 80 g');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Undo takes back the last one only', async () => {
    const { db, user } = await setup();
    open('#/food/add');
    await search();
    await user.click(plus('Ovesné vločky'));
    await logged('Ovesné vločky, 80 g');
    await user.click(plus('Mléko polotučné'));
    await logged('Mléko polotučné, 250 ml');
    await user.click(button('Undo'));
    await waitFor(() => {
      expect(line()).toBe('Removed again: Mléko polotučné, 250 ml');
    });
    expect(await db.foodEntries.get('new-1')).toBeTruthy();
    expect(await db.foodEntries.get('new-2')).toBeUndefined();
  });

  it('Undo leaves an entry alone that was changed meanwhile, and says so', async () => {
    const { db, user } = await setup();
    open('#/food/add');
    await search();
    await user.click(plus('Ovesné vločky'));
    await logged('Ovesné vločky, 80 g');
    await act(() => db.foodEntries.update('new-1', { time: '09:00' }));
    await user.click(button('Undo'));
    await waitFor(() => {
      expect(line()).toBe('It was changed meanwhile, so it stays: Ovesné vločky, 80 g');
    });
    expect(await db.foodEntries.get('new-1')).toMatchObject({ time: '09:00' });
  });
});

describe('the last such meal (design step 2, §3)', () => {
  const breakfast = [{ ...milkEntry, id: 'milk-b' }, { ...oatsEntry, id: 'oats-b', time: '08:00', meal: 'breakfast' }].map((e) => ({ ...e, date: '2026-12-19' }));
  const lastMeal = () => screen.queryByRole('region', { name: 'Last such meal' })?.textContent ?? null;
  const gone = () =>
    waitFor(() => {
      expect(lastMeal()).toBeNull();
    });
  const MORNING = new Date('2026-12-20T07:00:00Z');

  it('logs the meal of yesterday again within 2 taps, with the values of now and the times of then (T5)', async () => {
    const { db, tap, taps } = await setup({ now: MORNING, entries: breakfast, foods: [fdcOats, { ...labelMilk, nutrients: { ...labelMilk.nutrients, kcal: 60 }, revision: 3 }] });
    await tap(addTo('Breakfast'));
    await search();
    expect(lastMeal()).toBe('Breakfast yesterday 2 foods · 453 kcal · estimatedAdd');
    await tap(button('Add Breakfast yesterday'));
    await logged('Breakfast, 2 foods');
    expect(taps()).toBeLessThanOrEqual(2);
    const copies = await db.foodEntries.where('date').equals('2026-12-20').toArray();
    expect(copies.map((e) => [e.id, e.meal, e.time])).toEqual([
      ['new-1', 'breakfast', '07:45'],
      ['new-2', 'breakfast', '08:00'],
    ]);
    expect(copies.reduce((sum, e) => sum + e.nutrients.kcal, 0)).toBeCloseTo(453.2, 6);
  });

  it('names the day when it was not yesterday, follows the picked meal and day, and is not there without one', async () => {
    const { user } = await setup({ entries: breakfast });
    open('#/food/add');
    await search();
    expect(lastMeal()).toBeNull();
    await pickMeal(user, 'Breakfast');
    expect(lastMeal()).toMatch(/^Breakfast yesterday /);
    await user.type(await search(), 'mleko');
    expect(lastMeal()).toBeNull();
    cleanup();

    goTo('#/food?day=today');
    const second = await setup({ entries: breakfast.map((e) => ({ ...e, date: '2026-12-14' })) });
    await pickDay(second.user, '2026-12-18');
    open('#/food/add');
    await search();
    await pickMeal(second.user, 'Breakfast');
    expect(lastMeal()).toMatch(/^Breakfast Mon 14 Dec 2 foods /);
  });

  it('copies once on a double tap, also into a meal that has entries, and is gone until the page is opened again', async () => {
    const { db, user } = await setup({ now: MORNING, entries: [...breakfast, milkEntry] });
    open('#/food/add');
    await search();
    await user.dblClick(button('Add Breakfast yesterday'));
    await logged('Breakfast, 2 foods');
    await gone();
    expect(await db.foodEntries.where('date').equals('2026-12-20').count()).toBe(3);
    // Another meal has its own row; back on this one it is still gone.
    await pickMeal(user, 'Lunch');
    await pickMeal(user, 'Breakfast');
    expect(lastMeal()).toBeNull();
    await user.click(screen.getByRole('link', { name: 'Back to the day' }));
    await dayView();
    open('#/food/add');
    await search();
    expect(lastMeal()).toMatch(/^Breakfast yesterday /);
  });

  it('Undo takes back all copied entries together, and leaves one that was changed meanwhile', async () => {
    const { db, user } = await setup({ now: MORNING, entries: [...breakfast, milkEntry] });
    open('#/food/add');
    await search();
    await user.click(button('Add Breakfast yesterday'));
    await logged('Breakfast, 2 foods');
    await act(() => db.foodEntries.update('new-2', { time: '09:00' }));
    await user.click(button('Undo'));
    await waitFor(() => {
      expect(line()).toBe('Removed again, but 1 was changed meanwhile and stays: Breakfast, 2 foods');
    });
    expect((await db.foodEntries.where('date').equals('2026-12-20').toArray()).map((e) => e.id)).toEqual([milkEntry.id, 'new-2']);
  });

  it('says why nothing was copied, and keeps its row', async () => {
    const { db, user } = await setup({ now: MORNING, entries: breakfast, foods: [fdcOats, { ...labelMilk, nutrients: { ...labelMilk.nutrients, caffeineMg: 900 }, revision: 3 }] });
    open('#/food/add');
    await search();
    await user.click(button('Add Breakfast yesterday'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/^Breakfast was not copied: .*caffeineMg/s);
    expect(lastMeal()).toMatch(/^Breakfast yesterday /);
    expect(line()).toBeNull();
    expect(await db.foodEntries.count()).toBe(2);
  });

  it('after midnight copies to the day the page shows, and then offers the meal for the new day', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T22:58:00Z') }); // 23:58
    const { db, user } = await setup({ now: null, entries: breakfast });
    open('#/food/add');
    await search();
    await pickMeal(user, 'Breakfast');
    vi.setSystemTime(new Date('2026-12-21T06:30:00Z'));
    await user.click(button('Add Breakfast yesterday'));
    await logged('Breakfast, 2 foods');
    expect(await db.foodEntries.where('date').equals('2026-12-20').count()).toBe(2);
    expect(await screen.findByText('21.12.2026')).toBeTruthy();
    expect(lastMeal()).toMatch(/^Breakfast yesterday 2 foods /);
  });
});

describe('quick add', () => {
  it('logs kcal and protein within 5 taps (T4)', async () => {
    const { db, tap, typeInto, taps } = await setup({ entries: [] });
    await tap(addTo('Lunch'));
    await search();
    await tap(button('Quick add'));
    const energy = await field('Energy');
    expect(document.activeElement).toBe(energy);
    await typeInto(energy, '250');
    await typeInto(await field('Protein'), '10');
    await tap(button('Save'));
    await dayView();
    expect(taps()).toBeLessThanOrEqual(5);
    expect(await db.foodEntries.toArray()).toEqual([{ ...quickAdd, id: 'new-1', time: '12:30', meal: 'lunch' }]);
  });

  it('takes the meal picked on the add screen, and on a past day has no time (Q39, Q40)', async () => {
    const { db, user } = await setup({ entries: [] });
    await pickDay(user, '2026-12-19');
    open('#/food/add');
    await search();
    expect(screen.getByRole('heading', { name: 'Add to Snacks' })).toBeTruthy();
    await pickMeal(user, 'Breakfast');
    await user.click(button('Quick add'));
    await user.type(await field('Energy'), '90');
    await user.type(await field('Name'), 'Rohlík');
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toMatchObject([
      { date: '2026-12-19', time: null, meal: 'breakfast', name: 'Rohlík', nutrients: { kcal: 90, proteinG: null } },
    ]);
  });

  it('logs alcohol as ml and % vol, shows the grams on Food, and opens in g (g-4)', async () => {
    const { db, user } = await setup({ entries: [] });
    open('#/food/quick');
    await user.type(await field('Energy'), '200');
    const fold = screen.getByText('More').closest('details');
    expect(fold?.open).toBe(false);
    await user.click(screen.getByText('More'));
    await user.click(button('ml and % vol'));
    await user.type(await field('Drink'), '500');
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Alcohol: enter the % vol too.');
    await user.type(await field('Strength'), '5');
    expect(screen.getByText('= 19.73 g alcohol')).toBeTruthy();
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toMatchObject([{ nutrients: { kcal: 200, alcoholG: 19.73 } }]);
    expect(screen.getByText('Alcohol').parentElement?.textContent).toBe('Alcohol 20 g · assumed · from Quick add');

    await user.click(screen.getByRole('link', { name: /Quick add/ }));
    expect((await field('Alcohol')).value).toBe('19.73');
    expect(screen.getByText('More').closest('details')?.open).toBe(true);
  });

  it('says why it cannot save, and saves nothing', async () => {
    const { db, user } = await setup({ entries: [] });
    open('#/food/quick');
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
    await dayView();
    expect(await db.foodEntries.count()).toBe(0);
  });
});

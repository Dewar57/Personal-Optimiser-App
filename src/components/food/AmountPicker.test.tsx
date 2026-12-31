// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearUndoLine } from '../../app/undo.ts';
import { UndoLine } from '../../app/UndoLine.tsx';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { freshDb } from '../../test/db.ts';
import { energyDrink, fdcOats, labelMilk, mateEntry, mateLeaf, milkEntry, noSeed, quickAdd } from '../../test/foodFixtures.ts';
import { loadGolden } from '../../test/golden.ts';
import { pickDay, pickedDay } from '../../test/weekStrip.ts';
import { MISSING } from '../../types/quality.ts';
import { WeekStrip } from '../WeekStrip.tsx';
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

interface Options {
  foods?: Food[];
  entries?: FoodEntry[];
  /** `null`: the real clock, which a test can set. */
  now?: Date | null;
}

async function setup(hash: string, { foods = [labelMilk], entries = [], now = NOW }: Options = {}) {
  const db = freshDb();
  await db.foods.bulkPut(foods);
  await db.foodEntries.bulkPut(entries);
  goTo(hash);
  const user = userEvent.setup();
  let ids = 0;
  render(
    <>
      <WeekStrip db={db} today="2026-12-20" />
      <FoodScreen seed={noSeed} db={db} {...(now !== null && { now })} timeZone={TZ} newId={() => `new-${String((ids += 1))}`} />
      <UndoLine />
    </>,
  );
  return { db, user };
}

const amount = () => screen.findByLabelText<HTMLInputElement>(/^Amount/);
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const pressed = (name: string | RegExp) => button(name).getAttribute('aria-pressed') === 'true';
const nutrition = () => screen.getByLabelText('Nutrition').textContent;
const line = () => document.querySelector('.undo-line')?.textContent ?? null;
const list = (meal: string) => screen.findByRole('heading', { name: `Add to ${meal}` });
const CUP = '1 hrnek = 250 ml';
const dayView = () => screen.findByRole('heading', { name: 'Totals' });

describe('amount picker, new entry', () => {
  it('types an amount with live numbers and logs it at the current time and its meal', async () => {
    const { db, user } = await setup('#/food/amount/milk-1');
    expect((await amount()).value).toBe('');
    expect(document.activeElement).toBe(await amount());
    expect(nutrition()).toBe('– kcal– protein– carbs– fatnot known fibre\u00a0');
    await user.type(await amount(), '200');
    expect(nutrition()).toBe('94 kcal7 g protein10 g carbs3 g fatnot known fibremeasured');
    await user.click(screen.getByLabelText('Estimated'));
    expect(nutrition()).toMatch(/assumed$/);
    await user.click(screen.getByLabelText('Estimated'));
    expect(pressed('Lunch')).toBe(true);
    await user.click(button('Log'));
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

  it('counts servings on the numpad after a tap on one (d-27), and in ml again after a second tap', async () => {
    const { db, user } = await setup('#/food/amount/milk-1');
    const input = await amount();
    await user.click(button(CUP));
    // Marked, so the next digits replace it without a tap into the field.
    expect([input.value, document.activeElement === input]).toEqual(['1', true]);
    expect(screen.getByRole('status').textContent).toBe('= 250 ml');
    await user.keyboard('0,5');
    expect([input.value, screen.getByRole('status').textContent, pressed(CUP)]).toEqual(['0,5', '= 125 ml', true]);
    expect(nutrition()).toMatch(/^59 kcal.*estimated$/);
    expect(screen.queryByRole('button', { name: /½|One serving|Weigh/ })).toBeNull();
    await user.click(button(CUP));
    expect([input.value, pressed(CUP), screen.queryByRole('status')]).toEqual(['125', false, null]);
    await user.keyboard('130');
    expect(nutrition()).toMatch(/measured$/);
    await user.click(button(CUP));
    await user.keyboard('1,5');
    await user.click(button('Log'));
    await dayView();
    expect(await db.foodEntries.toArray()).toMatchObject([{ amount: 375, portion: 'serving', quality: 'estimated' }]);
  });

  it('logs a food again with its last amount in one tap', async () => {
    const { db, user } = await setup('#/food/amount/milk-1', { entries: [milkEntry] });
    expect((await amount()).value).toBe('1');
    expect(screen.getByText('Last time: 250 ml on 20.12.2026')).toBeTruthy();
    expect(pressed('1 hrnek = 250 ml')).toBe(true);
    await user.click(button('Log'));
    await dayView();
    expect(await db.foodEntries.get('new-1')).toEqual({ ...milkEntry, id: 'new-1', time: '12:30', meal: 'lunch' });
  });

  it('on a past day starts without a time, and the meal follows the time until picked (Q39)', async () => {
    const { db, user } = await setup('#/food?day=today');
    await dayView();
    await pickDay(user, '2026-12-19');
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
    await user.click(button('Log'));
    await dayView();
    // Back on the day it was logged on.
    expect(pickedDay()).toBe('2026-12-19');
    expect(await db.foodEntries.toArray()).toMatchObject([{ date: '2026-12-19', time: '08:00', meal: 'lunch' }]);
  });

  it('says why it cannot log, and logs nothing', async () => {
    const { db, user } = await setup('#/food/amount/milk-1');
    await user.type(await amount(), '0');
    await user.click(button('Log'));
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

describe('servings (d-27)', () => {
  it('opens a logged part of a serving as its count', async () => {
    await setup('#/food/entry/entry-milk', { entries: [{ ...milkEntry, amount: 375 }] });
    expect((await amount()).value).toBe('1.5');
    expect([pressed(CUP), screen.getByRole('status').textContent]).toEqual([true, '= 375 ml']);
  });

  it('shows four servings, the one used last first, and the others behind More', async () => {
    const servings = [100, 200, 300, 400, 500, 600].map((ml, i) => ({ label: `s${String(i + 1)}`, amount: ml, unit: 'ml' as const }));
    const used = { ...milkEntry, date: '2026-12-10', amount: 500 };
    const { user } = await setup('#/food/amount/milk-1', {
      foods: [{ ...labelMilk, servings }],
      // Weighed since, so nothing is picked, but the serving still comes first.
      entries: [used, { ...milkEntry, id: 'weighed', date: '2026-12-15', amount: 230, portion: 'weighed' }],
    });
    await amount();
    const shown = () => within(screen.getByRole('group', { name: 'Servings' })).getAllByRole('button').map((b) => b.textContent.split(' ')[0]);
    expect(shown()).toEqual(['s5', 's1', 's2', 's3', 'More']);
    await user.click(button('More servings'));
    expect(shown()).toEqual(['s5', 's1', 's2', 's3', 's4', 's6']);
    await user.click(button('s6 = 600 ml'));
    expect(screen.getByRole('status').textContent).toBe('= 600 ml');
  });
});

describe('Log, and Log and next (design step 2, §6)', () => {
  it('Log leads to the day and offers Undo like + (Q18); a double tap logs once', async () => {
    const { db, user } = await setup('#/food/amount/milk-1/dinner', { entries: [milkEntry] });
    await amount();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    await user.dblClick(button('Log'));
    await waitFor(() => {
      expect(line()).toBe('Logged: Mléko polotučné, 250 mlUndo');
    });
    // The tick keeps the page a moment, so that the second tap does not land on the day.
    expect(button('Log').getAttribute('data-ticked')).toBe('true');
    await dayView();
    expect(await db.foodEntries.count()).toBe(2);
    await user.click(button('Undo'));
    await waitFor(() => {
      expect(line()).toBe('Removed again: Mléko polotučné, 250 ml');
    });
    expect(await db.foodEntries.toArray()).toEqual([milkEntry]);
  });

  it('Log and next leads to the list of the meal with an empty search (Q17), on the same day', async () => {
    const { db, user } = await setup('#/food?day=today', { entries: [milkEntry] });
    await dayView();
    await pickDay(user, '2026-12-18');
    act(() => {
      goTo('#/food/add/lunch');
    });
    await user.type(await screen.findByLabelText('Search foods'), 'mleko');
    await user.click(screen.getByRole('link', { name: /Mléko/ }));
    await amount();
    expect(screen.getByRole('link', { name: 'Back to Add food' }).getAttribute('href')).toBe('#/food/add/lunch');
    await user.dblClick(button('Log and next'));
    await list('Lunch');
    expect(screen.getByLabelText<HTMLInputElement>('Search foods').value).toBe('');
    expect(screen.getByText('18.12.2026')).toBeTruthy();
    expect(line()).toBe('Logged: Mléko polotučné, 250 mlUndo');
    expect(await db.foodEntries.where('date').equals('2026-12-18').toArray()).toMatchObject([{ meal: 'lunch', time: null }]);
  });

  it('goes on in the meal that was picked on the page, and else still follows the clock', async () => {
    const { user } = await setup('#/food/amount/milk-1?day=today', { entries: [milkEntry] });
    await amount();
    await user.click(button('Dinner'));
    await user.click(button('Log and next'));
    await list('Dinner');
    expect(window.location.hash).toBe('#/food/add/dinner');
    act(() => {
      goTo('#/food/amount/milk-1');
    });
    await amount();
    await user.click(button('Log and next'));
    await list('Lunch');
    expect(window.location.hash).toBe('#/food/add');
  });

  it('stays on the day of the entry when midnight has passed meanwhile', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T22:58:00Z') }); // 23:58
    const { db, user } = await setup('#/food/amount/milk-1/dinner?day=today', { entries: [milkEntry], now: null });
    await amount();
    vi.setSystemTime(new Date('2026-12-20T23:05:00Z')); // 00:05
    await user.click(button('Log and next'));
    await list('Dinner');
    expect(screen.getByText('20.12.2026')).toBeTruthy();
    const added = (await db.foodEntries.toArray()).filter((e) => e.id !== milkEntry.id);
    expect(added).toMatchObject([{ date: '2026-12-20', time: '23:58', meal: 'dinner' }]);
    // Now a past day, so the next one has no time.
    await user.click(screen.getByRole('button', { name: /^Log Mléko/ }));
    await waitFor(async () => {
      expect(await db.foodEntries.where('date').equals('2026-12-20').count()).toBe(3);
    });
    expect((await db.foodEntries.toArray()).filter((e) => e.time === null)).toHaveLength(1);
  });

  it('says why nothing was logged, and can be tapped again', async () => {
    const { db, user } = await setup('#/food/amount/milk-1', { entries: [milkEntry] });
    await amount();
    const failing = () => {
      throw new Error('disk full');
    };
    db.foodEntries.hook('creating', failing);
    await user.click(button('Log and next'));
    expect((await screen.findByRole('alert')).textContent).toContain('disk full');
    expect(line()).toBeNull();
    db.foodEntries.hook('creating').unsubscribe(failing);
    await user.click(button('Log and next'));
    await list('Lunch');
    expect(await db.foodEntries.count()).toBe(2);
  });

  it('leaves a page alone that was opened meanwhile', async () => {
    const { db, user } = await setup('#/food/amount/milk-1/dinner', { entries: [milkEntry] });
    await amount();
    await user.click(button('Log'));
    await waitFor(() => {
      expect(line()).toMatch(/^Logged/);
    });
    act(() => {
      goTo('#/food/library');
    });
    await screen.findByRole('heading', { name: 'Food library' });
    await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
    expect(window.location.hash).toBe('#/food/library');
    expect(await db.foodEntries.count()).toBe(2);
  });
});

describe('amount picker, yerba mate (D36)', () => {
  const leaf = () => screen.findByLabelText<HTMLInputElement>(/^Dry leaf/);
  const length = () => screen.getByLabelText<HTMLInputElement>(/^Drunk over/);
  const time = (value: string) => fireEvent.change(screen.getByLabelText('Time'), { target: { value } });
  const REFERENCE = 'For comparison: up to 400 mg of caffeine a day, from all sources';
  /** With its day, as the app writes it: the app keeps the last one, here of an earlier test. */
  const NEW = '#/food/amount/mate-1?day=today';

  it('asks for the dry leaf and the length of the session, and says how the caffeine counts', async () => {
    const { db, user } = await setup(NEW, { foods: [mateLeaf] });
    const grams = await leaf();
    expect(document.activeElement).toBe(grams);
    expect(screen.queryByLabelText(/^Amount/)).toBeNull();
    expect(screen.getByText(/^Weigh the dry leaf that goes into the gourd\./)).toBeTruthy();
    expect(screen.getByText('Without a length, all the caffeine counts at the start, 12:30.')).toBeTruthy();
    await user.type(grams, '50');
    expect(nutrition()).toBe('0 kcal0 g protein0 g carbs0 g fat0 g fibre450 mg caffeine · assumed');
    await user.type(length(), '90');
    time('08:00');
    expect(screen.getByText(/^The caffeine is spread evenly over 90 min from 08:00\. That is a convention: the first servings give the most/)).toBeTruthy();
    expect(screen.queryByText(/^Without a length/)).toBeNull();
    await user.click(button('Evidence unknown: even spread'));
    expect(screen.getByRole('dialog').textContent).toContain('the first four servings of a gourd gave about as much caffeine as one espresso');
    await user.click(button('Close'));
    await user.click(button('Log'));
    await dayView();
    expect(await db.foodEntries.toArray()).toEqual([{ ...mateEntry, id: 'new-1' }]);
  });

  it('left without a length counts all of it at the start, also on a day without a time', async () => {
    const { db, user } = await setup(NEW, { foods: [mateLeaf] });
    await user.type(await leaf(), '30');
    time('');
    expect(screen.getByText('Without a length, all the caffeine counts at the start.')).toBeTruthy();
    await user.type(length(), '45');
    expect(screen.getByText(/^The caffeine is spread evenly over 45 min\. That is a convention/)).toBeTruthy();
    await user.clear(length());
    await user.click(button('Log'));
    await dayView();
    const [entry] = await db.foodEntries.toArray();
    expect(entry).toMatchObject({ amount: 30, time: null, nutrients: { caffeineMg: 270 } });
    expect(entry).not.toHaveProperty('drunkOverMin');
  });

  it('shows the 400 mg reference the same below and above it, without a warning', async () => {
    const { user } = await setup(NEW, { foods: [mateLeaf] });
    const said = () => [...document.querySelectorAll('form .detail:not(.entry-nutrition .detail)')].map((p) => [p.className, p.textContent]);
    await user.type(await leaf(), '20');
    expect(nutrition()).toContain('180 mg caffeine');
    const below = said();
    expect(below).toContainEqual(['detail', `${REFERENCE} `]);
    await user.clear(await leaf());
    await user.type(await leaf(), '100');
    expect(nutrition()).toContain('900 mg caffeine');
    expect(said()).toEqual(below);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    await user.click(button('Evidence high: caffeine reference'));
    expect(screen.getByRole('dialog').textContent).toContain('EFSA has no safety concern about up to 400 mg of caffeine a day');
  });

  it('names the last length but leaves the field empty', async () => {
    await setup(NEW, { foods: [mateLeaf], entries: [mateEntry] });
    expect((await leaf()).value).toBe('50');
    expect(length().value).toBe('');
    expect(screen.getByText('Last time: 50 g over 90 min on 20.12.2026')).toBeTruthy();
  });

  it('opens a logged gourd with its length, which can be corrected or taken out', async () => {
    const { db, user } = await setup('#/food/entry/entry-mate', { foods: [mateLeaf], entries: [mateEntry] });
    await leaf();
    expect(length().value).toBe('90');
    await user.clear(length());
    await user.type(length(), 'dlouho');
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Drunk over: enter the minutes, or leave it empty.');
    await user.clear(length());
    await user.type(length(), '120');
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toEqual([{ ...mateEntry, drunkOverMin: 120 }]);
  });

  it('shows the caffeine of a drink without the fields of a leaf, and the note of the food', async () => {
    const note = 'One figure for a wide range.';
    const { user } = await setup('#/food/amount/energy-1', { foods: [{ ...energyDrink, id: 'energy-1', note }] });
    await user.type(await amount(), '250');
    expect(nutrition()).toContain('75 mg caffeine');
    expect(screen.queryByLabelText(/^Drunk over/)).toBeNull();
    expect(screen.queryByText(/at the start|For comparison/)).toBeNull();
    expect(screen.getByRole('link', { name: `Edit food ${note}` })).toBeTruthy();
  });
});

describe('amount picker, logged entry (Q35)', () => {
  it('opens from the day view filled in, and saves the change in place', async () => {
    const { db, user } = await setup('#/food?day=today', { entries: [milkEntry] });
    await user.click(await screen.findByRole('link', { name: /Mléko polotučné/ }));
    expect((await amount()).value).toBe('1');
    expect(screen.queryByRole('button', { name: /^Log/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Back to the day' })).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Time').value).toBe('07:45');
    expect(pressed('Breakfast')).toBe(true);
    await user.clear(await amount());
    await user.type(await amount(), '2');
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

  it('deletes at once', async () => {
    const { db, user } = await setup('#/food/entry/entry-milk', { entries: [milkEntry] });
    await amount();
    await user.click(button('Delete'));
    await dayView();
    expect(await db.foodEntries.count()).toBe(0);
  });

  it('keeps the logged values when the food changed or is gone, and says so', async () => {
    await setup('#/food/entry/entry-milk', { entries: [milkEntry], foods: [{ ...labelMilk, revision: 3 }] });
    expect(await screen.findByText(/This food was changed since/)).toBeTruthy();
    cleanup();
    const { db, user } = await setup('#/food/entry/entry-milk', { entries: [milkEntry], foods: [] });
    expect(await screen.findByText(/no longer in the library/)).toBeTruthy();
    // Its serving is gone with the food, so in ml.
    expect((await amount()).value).toBe('250');
    await user.clear(await amount());
    await user.type(await amount(), '125');
    await user.click(button('Save'));
    await dayView();
    expect(await db.foodEntries.toArray()).toMatchObject([{ amount: 125, nutrients: { kcal: 58.75 }, foodRevision: 2 }]);
  });
});

describe('the day after this (d-8)', () => {
  const card = () => screen.getByRole('region', { name: 'The day after this' });
  const rows = () => within(card()).getAllByRole('listitem').map((li) => li.textContent.replace(/\s+/g, ' ').trim());
  const bars = () => [...card().querySelectorAll('.target-bar')].map((bar) => bar.innerHTML);
  /** The energy and the protein of the card on the Food day. */
  const onTheDay = () =>
    within(screen.getByRole('list', { name: 'Energy and nutrients' }))
      .getAllByRole('listitem')
      .slice(0, 2)
      .map((li) => li.textContent.replace(/\s+/g, ' ').trim());
  const lunch: FoodEntry = { ...quickAdd, nutrients: { ...quickAdd.nutrients, kcal: 1000, proteinG: 40 } };

  /** Weeks of weight and energy up to `last`, so that there are targets. */
  async function withTargets(db: Awaited<ReturnType<typeof setup>>['db'], last: string) {
    const golden = loadGolden().processEWMA['deficit_half_kg_week']?.input ?? [];
    const back = Date.parse(golden.at(-1)?.date ?? '') - Date.parse(last);
    await createDayLogRepo(db).putMany(
      golden.map(({ date, wt, cal }) => ({
        date: new Date(Date.parse(date) - back).toISOString().slice(0, 10),
        timeZone: TZ,
        weightKg: { value: wt, quality: 'measured', source: 'manual' },
        intakeKcal: cal ? { value: cal, quality: 'estimated', source: 'manual' } : MISSING,
        isTrainingDay: false,
        schemaVersion: 1,
      })),
    );
  }

  it('follows the number of a new entry; without a target it has only the numbers, and says what is not known', async () => {
    const { user } = await setup('#/food/amount/milk-1?day=today', { entries: [lunch, { ...quickAdd, id: 'q2', nutrients: { ...quickAdd.nutrients, proteinG: null } }] });
    await amount();
    expect(rows()).toEqual(['Energy 1,250 kcal', 'Protein ≥ 40 g']);
    await user.type(await amount(), '200');
    expect(rows()).toEqual(['Energy 1,344 kcal', 'Protein ≥ 47 g']);
    await user.clear(await amount());
    expect(rows()).toEqual(['Energy 1,250 kcal', 'Protein ≥ 40 g']);
    expect(bars()).toEqual([]);
    expect(card().textContent).not.toMatch(/target|confidence/);
  });

  it('never counts a protein that is not known as 0', async () => {
    const { user } = await setup('#/food/amount/milk-1?day=today', { foods: [{ ...labelMilk, nutrients: { ...labelMilk.nutrients, proteinG: null } }] });
    await amount();
    expect(rows()).toEqual(['Energy –', 'Protein –']);
    await user.type(await amount(), '100');
    expect(rows()).toEqual(['Energy 47 kcal', 'Protein not known']);
  });

  it('takes the old amount of a logged entry out first, and shows what the Food day shows after Save', async () => {
    const { db, user } = await setup('#/food?day=today', { entries: [milkEntry, lunch] });
    await dayView();
    await act(() => withTargets(db, '2026-12-19'));
    await waitFor(() => {
      expect(onTheDay()[0]).toMatch(/^Energy 1,118 of [\d,]+ kcal$/);
    });
    act(() => {
      goTo('#/food/entry/entry-milk');
    });
    await amount();
    expect(rows()[0]).toMatch(/^Energy 1,118 of/);
    const before = bars();
    expect(before).toHaveLength(2);
    await user.clear(await amount());
    expect(rows()[0]).toMatch(/^Energy 1,000 of/);
    await user.type(await amount(), '2');
    expect(rows()[0]).toMatch(/^Energy 1,235 of/);
    expect(rows()[1]).toMatch(/^Protein 57 g of \d+–\d+ g$/);
    expect(bars()).not.toEqual(before);
    expect(card().textContent).toContain('confidence');
    expect(within(card()).getAllByRole('button', { name: /^Evidence/ }).length).toBeGreaterThan(0);
    const said = rows();
    await user.click(button('Save'));
    await dayView();
    await waitFor(() => {
      expect(onTheDay()).toEqual(said);
    });
  });

  it('is the past day of the entry with the targets of that day', async () => {
    const { db, user } = await setup('#/food?day=today', { entries: [{ ...lunch, date: '2026-12-10' }] });
    await dayView();
    await act(() => withTargets(db, '2026-12-19'));
    await pickDay(user, '2026-12-10');
    await waitFor(() => {
      expect(onTheDay()[0]).toMatch(/^Energy 1,000 of/);
    });
    act(() => {
      goTo('#/food/amount/milk-1');
    });
    await user.type(await amount(), '1000');
    const said = rows();
    expect(said[0]).toMatch(/^Energy 1,470 of/);
    await user.click(button('Log'));
    await dayView();
    await waitFor(() => {
      expect(onTheDay()).toEqual(said);
    });
    expect(await db.foodEntries.where('date').equals('2026-12-10').count()).toBe(2);
  });

  it('says that the kcal of the day log count, and keeps the place of that line when they no longer do', async () => {
    const { db, user } = await setup('#/food?day=today');
    await dayView();
    await act(() => withTargets(db, '2026-12-19'));
    await pickDay(user, '2026-12-19');
    act(() => {
      goTo('#/food/amount/milk-1');
    });
    await user.type(await amount(), '200');
    const line = () => within(card()).getByText(/^From the day log/);
    expect(line().textContent).toBe('From the day log; the food logged is under 500 kcal.');
    expect(line().style.visibility).toBe('visible');
    await user.type(await amount(), '0');
    expect(rows()[0]).toMatch(/^Energy 940 of/);
    expect(line().style.visibility).toBe('hidden');
  });
});

describe('the star (d-8)', () => {
  const STAR = `Favourite ${labelMilk.name}`;
  const foods = [{ ...labelMilk, favourite: false }];

  it('goes on and off with one tap, at once, and keeps what was typed', async () => {
    const { db, user } = await setup('#/food/amount/milk-1?day=today', { foods });
    await user.type(await amount(), '180');
    expect(pressed(STAR)).toBe(false);
    await user.click(button(STAR));
    await waitFor(() => {
      expect(pressed(STAR)).toBe(true);
    });
    expect(await db.foods.get('milk-1')).toMatchObject({ favourite: true, revision: labelMilk.revision });
    expect([(await amount()).value, await db.foodEntries.count()]).toEqual(['180', 0]);
    act(() => {
      goTo('#/food/add');
    });
    await user.click(await screen.findByRole('button', { name: 'Favourites' }));
    expect(await screen.findByRole('link', { name: /Mléko/ })).toBeTruthy();
    act(() => {
      goTo('#/food/amount/milk-1');
    });
    await amount();
    await user.click(button(STAR));
    await waitFor(() => {
      expect(pressed(STAR)).toBe(false);
    });
    expect((await db.foods.get('milk-1'))?.favourite).toBe(false);
  });

  it('is there for a logged entry, whose change it does not save', async () => {
    const { db, user } = await setup('#/food/entry/entry-milk', { entries: [milkEntry], foods });
    await user.clear(await amount());
    await user.type(await amount(), '3');
    await user.click(button(STAR));
    await waitFor(() => {
      expect(pressed(STAR)).toBe(true);
    });
    expect((await amount()).value).toBe('3');
    expect(await db.foodEntries.toArray()).toEqual([milkEntry]);
  });

  it('is not there when the food is no longer in the library, also when it is only archived', async () => {
    for (const library of [[], [{ ...labelMilk, archived: true }]]) {
      await setup('#/food/entry/entry-milk', { entries: [milkEntry], foods: library });
      await amount();
      expect(screen.queryByRole('button', { name: STAR })).toBeNull();
      cleanup();
    }
  });

  it('says when it could not be saved', async () => {
    const { db, user } = await setup('#/food/amount/milk-1', { foods });
    await amount();
    db.foods.hook('updating', () => {
      throw new Error('disk full');
    });
    await user.click(button(STAR));
    expect((await screen.findByRole('alert')).textContent).toContain('disk full');
    expect(pressed(STAR)).toBe(false);
  });
});

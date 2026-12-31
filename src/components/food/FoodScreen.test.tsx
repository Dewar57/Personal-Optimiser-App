// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';
import type { SupplementEntry } from '../../storage/schema/supplement.ts';
import { freshDb } from '../../test/db.ts';
import { energyDrinkEntry, mateEntry, milkEntry, noSeed, quickAdd } from '../../test/foodFixtures.ts';
import { focusTaken } from '../../test/logRefitFixtures.ts';
import { loadGolden } from '../../test/golden.ts';
import { pickDay, pickedDay, startAt } from '../../test/weekStrip.ts';
import { MISSING } from '../../types/quality.ts';
import { WeekStrip } from '../WeekStrip.tsx';
import { FoodScreen } from './FoodScreen.tsx';

beforeEach(() => {
  startAt('#/food?day=today');
});
afterEach(cleanup);

const TZ = 'Europe/Prague';
const TODAY = '2026-12-20';
const NOW = new Date('2026-12-20T12:00:00Z');

async function setup(entries: FoodEntry[] = [], db = freshDb(), now = NOW) {
  await db.foodEntries.bulkPut(entries);
  const user = userEvent.setup();
  render(
    <>
      <WeekStrip db={db} tab="food" today={now.toISOString().slice(0, 10)} />
      <FoodScreen seed={noSeed} db={db} now={now} timeZone={TZ} />
    </>,
  );
  await screen.findByRole('heading', { name: 'Totals' });
  return { db, user };
}

/** The rows of the lead card: word, numbers, and what is not known. */
const nutrients = () =>
  within(screen.getByRole('list', { name: 'Energy and nutrients' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent.replace(/\s+/g, ' ').trim());
const nutrient = (name: string) => nutrients().find((text) => text.startsWith(name));
const headline = () => document.querySelector('.headline')?.textContent.trim();
const thinLine = () => document.querySelector('.thin-totals');

/** The energy of the day with its target, and the notes of all targets. */
const totals = () => screen.getByRole('region', { name: 'Totals' });

/** Opens the ⓘ of the card, and gives its text; it closes again. */
async function about(user: ReturnType<typeof userEvent.setup>) {
  await user.click(within(totals()).getByRole('button', { name: 'About Food' }));
  const sheet = screen.getByRole('dialog', { name: 'Food' });
  const text = sheet.textContent.replace(/\s+/g, ' ');
  await user.click(within(sheet).getByRole('button', { name: 'Close' }));
  return text;
}

/** What the button of a day in the week above says. */
const weekDay = (date: string) => document.querySelector(`[data-day="${date}"]`)?.getAttribute('aria-label');

/** Enough energy for a day of its own (food-intake-v3). */
const lunch: FoodEntry = { ...milkEntry, id: 'lunch', nutrients: { ...milkEntry.nutrients, kcal: 700 } };

describe('FoodScreen', () => {
  it('shows each entry under its meal with time, amount, kcal, protein and quality', async () => {
    await setup([milkEntry, quickAdd, { ...quickAdd, id: 'q2', name: 'Beer', nutrients: { ...quickAdd.nutrients, proteinG: null } }]);
    const breakfast = within(screen.getByRole('region', { name: 'Breakfast' })).getByRole('listitem');
    expect(breakfast.textContent).toBe('Mléko polotučné 07:45 · 250 ml · estimated 118 kcal 9 g protein');
    const snacks = within(screen.getByRole('region', { name: 'Snacks' })).getAllByRole('listitem');
    expect(snacks.map((s) => s.textContent)).toEqual([
      'Beer no time · assumed 250 kcal protein not known',
      'Quick add no time · assumed 250 kcal 10 g protein',
    ]);
  });

  it('shows every meal with its sums and its own +, also an empty one, and a removed one without +', async () => {
    const noProtein = { ...quickAdd, nutrients: { ...quickAdd.nutrients, proteinG: null } };
    await setup([milkEntry, quickAdd, { ...noProtein, id: 'q2' }, { ...noProtein, id: 'q3', meal: 'brunch' }]);
    const meals = ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'brunch'];
    const cards = meals.map((name) => screen.getByRole('region', { name }));
    expect(cards.map((c) => c.querySelector('.title-detail .detail')?.textContent)).toEqual([
      '118 kcal · 9 g protein',
      'nothing yet',
      'nothing yet',
      '500 kcal · ≥ 10 g protein',
      '250 kcal · protein not known',
    ]);
    expect(cards.map((c) => c.querySelector('.card-head a')?.getAttribute('href') ?? null)).toEqual([
      '#/food/add/breakfast',
      '#/food/add/lunch',
      '#/food/add/dinner',
      '#/food/add/snacks',
      null,
    ]);
    expect(screen.getByRole('link', { name: 'Add to Lunch' })).toBeTruthy();
    // The status of the day is the last line.
    expect(document.querySelector('.food')?.lastElementChild).toBe(screen.getByRole('region', { name: 'Day status' }));
  });

  it('has the four buttons of before no more: quick add is on Add food, the rest in the header', async () => {
    await setup([milkEntry]);
    for (const name of ['Add', 'Quick add', 'Copy from another day', 'Library']) expect(screen.queryByRole('button', { name })).toBeNull();
  });

  it('shows the caffeine of an entry that has some, and how long a gourd of mate was drunk (D36)', async () => {
    const { drunkOverMin, ...noLength } = mateEntry;
    expect(drunkOverMin).toBe(90);
    const cocoa: FoodEntry = { ...energyDrinkEntry, id: 'e2', name: 'Kakao', nutrients: { ...energyDrinkEntry.nutrients, caffeineMg: 0.4 } };
    await setup([mateEntry, { ...noLength, id: 'm2', time: '09:00' }, energyDrinkEntry, cocoa]);
    const rows = (meal: string) => within(screen.getByRole('region', { name: meal })).getAllByRole('listitem').map((li) => li.textContent);
    expect(rows('Breakfast')).toEqual([
      'Yerba maté 08:00 · 50 g · assumed · 450 mg caffeine over 90 min 0 kcal 0 g protein',
      'Yerba maté 09:00 · 50 g · assumed · 450 mg caffeine 0 kcal 0 g protein',
    ]);
    expect(rows('Snacks').map((text) => /\d+ mg caffeine/.exec(text)?.[0])).toEqual(['75 mg caffeine', undefined]);
  });

  it('shows a total as a lower bound when an entry lacks the nutrient, and never as zero', async () => {
    await setup([milkEntry, quickAdd]);
    expect(totals().textContent).toContain('368 kcal eaten');
    expect(nutrient('Fat')).toBe('Fat ≥ 4 g Logged: not known for 1 of 2 entries');
    expect(nutrient('Fibre')).toBe('Fibre not known');
    // Without a target there is no bar and nothing to be left.
    expect(document.querySelector('.target-bar')).toBeNull();
    expect(screen.queryByRole('group', { name: 'Numbers' })).toBeNull();
    expect(screen.getByText('Logged totals: assumed.')).toBeTruthy();
    expect(screen.getByText(/No targets without a TDEE\. The estimate looks at the last 42 days and needs 10 weigh-ins, you have 0; 10 days with food, you have 0;/)).toBeTruthy();
  });

  /** The picked state of the day; null without the picker. */
  const picked = () => {
    const picker = screen.queryByRole('group', { name: 'Mark of the day' });
    return picker && within(picker).getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent).join();
  };
  const mark = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await user.click(screen.getByRole('button', { name }));
    await waitFor(() => {
      expect(picked()).toBe(name);
    });
  };
  const status = () => screen.getByRole('status').textContent;

  it('today counts from tomorrow until marked complete, and Automatic removes the mark', async () => {
    const { db, user } = await setup([lunch]);
    expect([status(), picked()]).toEqual(['Counts for TDEE from tomorrow', 'Automatic']);
    await mark(user, 'Complete');
    expect(status()).toBe('Counts for TDEE');
    await mark(user, 'Automatic');
    expect(status()).toBe('Counts for TDEE from tomorrow');
    expect(await db.foodDays.count()).toBe(0);
  });

  it('a past day counts until marked incomplete with one tap, and has three states', async () => {
    const { db, user } = await setup([{ ...lunch, date: '2026-12-19' }]);
    await pickDay(user, '2026-12-19');
    expect([status(), picked()]).toEqual(['Counts for TDEE', 'Automatic']);
    expect(screen.getByText(/the 42 days up to this day and needs .* 10 days with food, you had 0;/)).toBeTruthy();
    await mark(user, 'Incomplete');
    expect(status()).toMatch(/^Incomplete day: its intake is left out/);
    expect(await db.foodDays.toArray()).toEqual([{ date: '2026-12-19', status: 'incomplete', schemaVersion: 1 }]);
    await mark(user, 'Complete');
    expect(status()).toBe('Counts for TDEE');
    expect(await db.foodDays.toArray()).toEqual([{ date: '2026-12-19', status: 'complete', schemaVersion: 1 }]);
  });

  it('a day without food has only the sentence, unless it has a mark, which can be removed (Q11)', async () => {
    const db = freshDb();
    await db.foodDays.put({ date: '2026-12-19', status: 'incomplete', schemaVersion: 1 });
    const { user } = await setup([], db);
    expect([status(), picked()]).toEqual(['No food logged yet', null]);
    await pickDay(user, '2026-12-19');
    expect(status()).toMatch(/^Incomplete day/);
    expect(picked()).toBe('Incomplete');
    await user.click(screen.getByRole('button', { name: 'Automatic' }));
    await waitFor(() => {
      expect([status(), picked()]).toEqual(['No food logged: no intake for TDEE on this day', null]);
    });
    expect(await db.foodDays.count()).toBe(0);
  });

  it('a tap on the picked state writes nothing', async () => {
    const { db, user } = await setup([lunch]);
    let writes = 0;
    db.foodDays.hook('creating', () => void (writes += 1));
    db.foodDays.hook('updating', () => void (writes += 1));
    await mark(user, 'Complete');
    await user.click(screen.getByRole('button', { name: 'Complete' }));
    await mark(user, 'Automatic');
    expect(writes).toBe(1);
  });

  it('a day under 500 kcal counts only once it is marked complete, and today says so without a push', async () => {
    const { db, user } = await setup([milkEntry, { ...milkEntry, id: 'day-before', date: '2026-12-19' }]);
    const convention = () => screen.queryByText(/^The 500 kcal are a convention of this app: .*, not advice on how much to eat\.$/);
    expect(status()).toBe('Counts for TDEE from tomorrow, unless it stays under 500 kcal');
    expect(convention()).toBeNull();
    await mark(user, 'Complete');
    expect(status()).toBe('Counts for TDEE');
    await pickDay(user, '2026-12-19');
    expect([status(), picked()]).toEqual(['Under 500 kcal logged: counts for TDEE only if marked complete', 'Automatic']);
    expect(convention()).toBeTruthy();
    expect(screen.getByText(/10 days with food, you had 0;/)).toBeTruthy();
    await mark(user, 'Complete');
    expect(status()).toBe('Counts for TDEE');
    expect(convention()).toBeNull();
    expect(screen.getByText(/10 days with food, you had 1;/)).toBeTruthy();
    expect(await db.foodDays.toArray()).toEqual(['2026-12-19', TODAY].map((date) => ({ date, status: 'complete', schemaVersion: 1 })));
  });

  it('has ≥ at the kcal of a day that does not count for the TDEE, as in the week above (Q15)', async () => {
    const { user } = await setup([
      { ...lunch, date: '2026-12-19' },
      { ...milkEntry, date: '2026-12-18' },
      { ...milkEntry, id: 'today' },
    ]);
    const shown = () => [headline(), nutrient('Energy'), thinLine()?.textContent];
    // Today it is only early.
    expect(shown()).toEqual(['118 kcal eaten', 'Energy 118', '118 kcal · 9 g protein']);
    await pickDay(user, '2026-12-18');
    expect(shown()).toEqual(['≥ 118 kcal eaten', 'Energy ≥ 118', '≥ 118 kcal · 9 g protein']);
    await waitFor(() => {
      expect(weekDay('2026-12-18')).toMatch(/, at least 118 kcal, does not count for the TDEE: /);
    });
    await mark(user, 'Complete');
    expect(shown()[0]).toBe('118 kcal eaten');
    await pickDay(user, '2026-12-19');
    expect(shown()[0]).toBe('700 kcal eaten');
    await mark(user, 'Incomplete');
    expect(shown()[0]).toBe('≥ 700 kcal eaten');
  });

  it('explains the week above, the quality and the TDEE behind the ⓘ, also without targets (d-34)', async () => {
    const { db, user } = await setup([milkEntry]);
    expect(totals().textContent).not.toMatch(/week above|weakest entry/);
    const text = await about(user);
    expect(text).toContain('From the bottom: protein, carbs, fat, fibre. The striped part is energy that no nutrient explains. A dashed line');
    expect(text).toContain('A convention: 4 kcal per g of protein and carbohydrate');
    expect(text).toContain('A total has the quality of its weakest entry');
    expect(text).toContain('It needs at least 10 weigh-ins and 10 days with food in these 42 days');
    // Nothing about bars and targets that are not there, nor about caffeine.
    expect(text).not.toMatch(/Line and band|Fat on a rest day|400 mg/);
    await act(() => db.foodEntries.put({ ...quickAdd, id: 'wine', nutrients: { ...quickAdd.nutrients, alcoholG: 20 } }));
    await waitFor(() => {
      expect(totals().textContent).toContain('Alcohol');
    });
    expect(await about(user)).toContain('explains, on this day about 140 kcal of it from alcohol (7 kcal per g).');
  });

  describe('alcohol and caffeine of the day (M3g plan §4.2)', () => {
    const line = (name: string) => within(totals()).queryByText(name, { selector: 'strong' })?.closest('p')?.textContent ?? null;
    const beer: FoodEntry = { ...milkEntry, id: 'beer', name: 'Pivo 12°', nutrients: { ...milkEntry.nutrients, alcoholG: 19.35 } };

    it('have a line each, with where they come from and what is not known', async () => {
      await setup([beer, { ...beer, id: 'beer-2' }, energyDrinkEntry, { ...energyDrinkEntry, id: 'e2', name: 'Kola', nutrients: { ...energyDrinkEntry.nutrients, alcoholG: null } }]);
      expect(line('Alcohol')).toBe('Alcohol ≥ 39 g · estimated · from 2 × Pivo 12°. Not known for 1 entry in ml: Kola');
      expect(line('Caffeine')).toBe(
        'Caffeine ≥ 150 mg · estimated · from Energetický nápoj, Kola. Not known for 2 entries in ml: 2 × Pivo 12°',
      );
    });

    it('count the supplements in one sum, and say for which the caffeine is not known', async () => {
      const db = freshDb();
      const unknown: SupplementEntry = { ...focusTaken, id: 'c1', name: 'Kreatin', caffeineMg: null };
      await db.supplementEntries.bulkPut([focusTaken, unknown]);
      await setup([energyDrinkEntry, { ...milkEntry, name: 'Kefír' }], db);
      await waitFor(() => {
        expect(line('Caffeine')).toMatch(
          /^Caffeine ≥ 275 mg · estimated · from Energetický nápoj, Kofein s L-theaninem\. Not known for 1 entry in ml: Kefír, and for 1 supplement: Kreatin$/,
        );
      });
      cleanup();
      await db.foodEntries.clear();
      // The page opens with the remembered foods of the first one, until the fresh ones are read.
      await setup([], db);
      await waitFor(() => {
        expect(line('Caffeine')).toMatch(/^Caffeine ≥ 200 mg · estimated · from Kofein s L-theaninem\. Not known for 1 supplement: Kreatin$/);
      });
    });

    it('have the reference behind the ⓘ, in the same words below and above it, with its evidence', async () => {
      const reference = async (user: ReturnType<typeof userEvent.setup>) => /For comparison:.*?\(evidence: \w+\)/.exec(await about(user))?.[0];
      const { user } = await setup([energyDrinkEntry]);
      expect(line('Caffeine')).toMatch(/^Caffeine 75 mg/);
      expect(totals().textContent).not.toContain('400 mg');
      const below = await reference(user);
      expect(below).toBe(
        'For comparison: up to 400 mg a day. EFSA has no safety concern about up to 400 mg of caffeine a day, from all sources, ' +
          'in healthy adults who are not pregnant (evidence: high)',
      );
      cleanup();
      const next = await setup([mateEntry, { ...mateEntry, id: 'm2' }]);
      expect(line('Caffeine')).toMatch(/^Caffeine 900 mg · assumed · from 2 × Yerba maté/);
      expect(await reference(next.user)).toBe(below);
    });

    it('are not there on a day without any', async () => {
      await setup([milkEntry, quickAdd]);
      expect([line('Alcohol'), line('Caffeine'), line('Alcohol units')]).toEqual([null, null, null]);
    });

    it('show old units on their day as units', async () => {
      const db = freshDb();
      await createDayLogRepo(db).put({
        date: TODAY,
        timeZone: TZ,
        weightKg: MISSING,
        intakeKcal: MISSING,
        isTrainingDay: null,
        flags: { alcoholUnits: 2 },
        schemaVersion: 1,
      });
      const { user } = await setup([], db);
      expect(line('Alcohol units')).toBe('Alcohol units 2 · logged earlier, not converted to grams');
      expect(line('Alcohol')).toBeNull();
      await pickDay(user, '2026-12-19');
      expect(line('Alcohol units')).toBeNull();
    });
  });

  it('shows today for a future or an impossible day in the address', async () => {
    for (const day of ['2026-12-25', '2026-02-30', 'nope', '']) {
      startAt(`#/food?day=${day}`);
      await setup([{ ...milkEntry, date: TODAY }]);
      expect(pickedDay(), day).toBe(TODAY);
      expect(screen.getByRole('region', { name: 'Breakfast' })).toBeTruthy();
      cleanup();
    }
  });

  it('shows each target with its range kind, confidence and evidence', async () => {
    const db = freshDb();
    const scenario = loadGolden().processEWMA['deficit_half_kg_week']?.input ?? [];
    await createDayLogRepo(db).putMany(
      scenario.map((r) => ({
        date: r.date,
        timeZone: TZ,
        weightKg: { value: r.wt, quality: 'measured', source: 'manual' },
        intakeKcal: r.cal ? { value: r.cal, quality: 'estimated', source: 'manual' } : MISSING,
        isTrainingDay: true,
        schemaVersion: 1,
      })),
    );
    const { user } = await setup([], db, new Date(`${scenario.at(-1)?.date ?? ''}T12:00:00Z`));
    expect(nutrients()).toEqual([
      expect.stringMatching(/^Energy [\d,]+ of [\d,]+ kcal$/),
      expect.stringMatching(/^Protein – of \d+–\d+ g$/),
      expect.stringMatching(/^Carbs – of \d+–\d+ g$/),
      expect.stringMatching(/^Fat – of [\d–]+ g$/),
      expect.stringMatching(/^Fibre – of \d+ g$/),
    ]);
    expect(document.querySelectorAll('.nutrients .target-bar')).toHaveLength(5);
    expect(totals().textContent).toContain('shaded = recommended band · confidence moderate · evidence');
    const marks = within(totals()).getAllByRole('button', { name: /^Evidence/ });
    expect(marks.map((m) => m.getAttribute('aria-label'))).toEqual([
      'Evidence moderate: protein, fibre',
      'Evidence low: energy, fat',
      'Evidence unknown: carbs',
    ]);
    const text = await about(user);
    expect(text).toContain('A line on a bar is a target. A shaded part is a recommended band');
    expect(text).toMatch(/Energy: .*From the TDEE estimate \([\d,]+ kcal\).* A point estimate: no uncertainty range/);
    expect(text).toMatch(/Protein: 1\.6–2 g\/kg.*Carbs: Remainder of the kcal target \(convention\).*Fat: Fat for .*Fibre: /);
    expect(text).not.toContain('These are for');
    expect(screen.getByRole('status').textContent).toMatch(/^No food logged\. The [\d,]+ kcal in the day log count for TDEE$/);
    await act(() => db.foodEntries.put({ ...mateEntry, date: scenario.at(-1)?.date ?? '' }));
    await screen.findByText(/^Under 500 kcal logged\. The [\d,]+ kcal in the day log count for TDEE$/);
    await pickDay(user, scenario.at(-2)?.date ?? '');
    expect(await about(user)).toMatch(/These are for \d\d\.\d\d\.\d{4}, from what was logged up to then and the goal of that day\./);
  });

  it('says why a day counts as training or rest: workout, not known yet, assumed', async () => {
    const db = freshDb();
    const scenario = loadGolden().processEWMA['deficit_half_kg_week']?.input ?? [];
    await createDayLogRepo(db).putMany(
      scenario.map((r) => ({
        date: r.date,
        timeZone: TZ,
        weightKg: { value: r.wt, quality: 'measured', source: 'manual' },
        intakeKcal: r.cal ? { value: r.cal, quality: 'estimated', source: 'manual' } : MISSING,
        isTrainingDay: null,
        schemaVersion: 1,
      })),
    );
    // The workout is two days before the last day.
    await db.workouts.add({
      id: 'w1',
      date: scenario.at(-3)?.date ?? '',
      timeZone: TZ,
      source: 'manual',
      entries: [],
      schemaVersion: 1,
    });
    const { user } = await setup([], db, new Date(`${scenario.at(-1)?.date ?? ''}T12:00:00Z`));
    let back = 1;
    const previous = () => pickDay(user, scenario.at((back += 1) * -1)?.date ?? '');
    expect(screen.getByText('Training day not known yet: fat as on a rest day.')).toBeTruthy();
    expect(await about(user)).toMatch(/Fat on a rest day\..* Not known yet if today is a training day: no workout is logged/);
    await previous();
    expect(screen.getByText('Counted as a rest day (assumed).')).toBeTruthy();
    await previous();
    expect(screen.queryByText(/rest day|training day/)).toBeNull();
    await previous();
    expect(screen.getByText('Training day not known: fat as on a rest day.')).toBeTruthy();
  });

  describe('Eaten and Left', () => {
    const golden = loadGolden().processEWMA['deficit_half_kg_week']?.input ?? [];
    const last = golden.at(-1)?.date ?? '';
    const before = golden.at(-2)?.date ?? '';
    /** A day with targets. Its own kcal in the day log only where a test asks for them. */
    async function withTargets(entries: FoodEntry[], todayKcal: number | null = null) {
      const db = freshDb();
      await createDayLogRepo(db).putMany(
        golden.map((r) => {
          const kcal = r.date === last ? todayKcal : r.cal;
          return {
            date: r.date,
            timeZone: TZ,
            weightKg: { value: r.wt, quality: 'measured' as const, source: 'manual' as const },
            intakeKcal: kcal ? { value: kcal, quality: 'estimated' as const, source: 'manual' as const } : MISSING,
            isTrainingDay: true,
            schemaVersion: 1 as const,
          };
        }),
      );
      return setup(entries, db, new Date(`${last}T12:00:00Z`));
    }
    const eat = (nutrients: Partial<FoodEntry['nutrients']>, date = last): FoodEntry => ({ ...lunch, id: `eaten-${date}`, date, nutrients: { ...lunch.nutrients, ...nutrients } });
    const numbers = (name: string) => screen.getByRole('button', { name });
    const bars = () => [...document.querySelectorAll('.nutrients .target-bar')].map((bar) => bar.innerHTML);
    const target = (name: string) => (/of ([\d,]+)(?:–([\d,]+))? k?c?a?l?g?/.exec(nutrient(name) ?? '')?.slice(1) ?? []).map((n) => (n ? Number(n.replace(',', '')) : null));

    beforeEach(() => {
      localStorage.clear();
    });
    afterEach(() => {
      localStorage.clear();
    });

    it('change the numbers and not the bars, and the choice stays on the device', async () => {
      const { user } = await withTargets([eat({ kcal: 1109, proteinG: 20, fibreG: null })]);
      expect(headline()).toBe('1,109 kcal eaten');
      const [kcal = 0] = target('Energy');
      const [from = 0, to = 0] = target('Protein');
      const drawn = bars();
      await user.click(numbers('Left'));
      const left = ((kcal ?? 0) - 1109).toLocaleString('en');
      expect(headline()).toBe(`${left} kcal left`);
      expect(nutrient('Energy')).toBe(`Energy ${left} kcal left`);
      expect(nutrient('Protein')).toBe(`Protein ${String((from ?? 0) - 20)}–${String((to ?? 0) - 20)} g left`);
      // Nothing is known, so nothing can be said about what is left.
      expect(nutrient('Fibre')).toMatch(/^Fibre not known of \d+ g$/);
      expect(bars()).toEqual(drawn);
      expect(localStorage.getItem('poe.foodNumbers')).toBe('left');
      expect(numbers('Left').getAttribute('aria-pressed')).toBe('true');
      cleanup();
      await withTargets([]);
      expect(headline()).toMatch(/^[\d,]+ kcal left$/);
      expect(nutrient('Protein')).toMatch(/^Protein \d+–\d+ g left$/);
    });

    it('say over without a verdict, and at most where something is not known', async () => {
      localStorage.setItem('poe.foodNumbers', 'left');
      await withTargets([eat({ kcal: 9000, proteinG: 20 }), { ...quickAdd, date: last, nutrients: { ...quickAdd.nutrients, kcal: 100, proteinG: null } }]);
      expect(headline()).toMatch(/^[\d,]+ kcal over$/);
      expect(nutrient('Protein')).toMatch(/^Protein at most \d+ g left Logged: not known for 1 of 2 entries$/);
      expect(totals().innerHTML).not.toContain('error');
    });

    it('say at most on a day marked incomplete, because something is missing', async () => {
      localStorage.setItem('poe.foodNumbers', 'left');
      const { db } = await withTargets([eat({ kcal: 700 })]);
      await act(() => db.foodDays.put({ date: last, status: 'incomplete', schemaVersion: 1 }));
      await waitFor(() => {
        expect(headline()).toMatch(/^at most [\d,]+ kcal left$/);
      });
    });

    it('draw the target of each day in the week above, as the card of that day has it', async () => {
      const { user } = await withTargets([eat({ kcal: 700 })]);
      const inWeek = (date: string) => /target ([\d,]+)/.exec(weekDay(date) ?? '')?.[1];
      const onCard = () => target('Energy')[0]?.toLocaleString('en');
      await waitFor(() => {
        expect(inWeek(last)).toBe(onCard());
      });
      expect(document.querySelectorAll('[data-day] [data-part="target"]').length).toBe(document.querySelectorAll('[data-day]:not(:disabled)').length);
      await pickDay(user, before);
      await waitFor(() => {
        expect(inWeek(before)).toBe(onCard());
      });
    });

    it('have no switch on a past day, which shows what was eaten; the choice stays (Q12)', async () => {
      localStorage.setItem('poe.foodNumbers', 'left');
      const { user } = await withTargets([eat({ kcal: 700 }, before)]);
      expect(headline()).toMatch(/kcal left$/);
      await pickDay(user, before);
      expect(headline()).toBe('700 kcal eaten');
      expect(nutrient('Protein')).toMatch(/ of \d+–\d+ g$/);
      expect(screen.queryByRole('group', { name: 'Numbers' })).toBeNull();
      await pickDay(user, last);
      expect(headline()).toMatch(/kcal left$/);
    });

    it('take the kcal of the day log where they count, and the macros only from the food (Q13)', async () => {
      const { user, db } = await withTargets([], 1500);
      expect(headline()).toBe('1,500 kcal eaten');
      expect(screen.getByText('From the day log; no food is logged.')).toBeTruthy();
      expect(nutrient('Energy')).toMatch(/^Energy 1,500 of [\d,]+ kcal$/);
      expect(nutrient('Protein')).toMatch(/^Protein – of/);
      const [kcal = 0] = target('Energy');
      await user.click(numbers('Left'));
      expect(headline()).toBe(`${Math.abs((kcal ?? 0) - 1500).toLocaleString('en')} kcal ${(kcal ?? 0) >= 1500 ? 'left' : 'over'}`);
      // Something was eaten, but not what: no full target is left.
      expect(nutrient('Protein')).toMatch(/^Protein – of/);
      await act(() => db.foodEntries.put({ ...milkEntry, date: last }));
      await screen.findByText('From the day log; the food logged is under 500 kcal.');
      // The bar in the week has the same number, with the food at its bottom (Q14).
      await waitFor(() => {
        expect(weekDay(last)).toMatch(/, 1,500 kcal so far, from the day log, target [\d,]+: protein 34, carbs 49, fat 34, not explained 1,383 kcal$/);
      });
      expect(nutrient('Protein')).toMatch(/^Protein at most \d+ g left$/);
    });
  });

  describe('the thin line', () => {
    let notify: ((entry: { isIntersecting: boolean; top: number }) => void) | null = null;
    beforeEach(() => {
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(callback: (entries: unknown[]) => void) {
            notify = ({ isIntersecting, top }) => {
              act(() => {
                callback([{ isIntersecting, boundingClientRect: { top } }]);
              });
            };
          }
          observe = vi.fn();
          disconnect = vi.fn();
        },
      );
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('shows once the large number is above the screen, and a screen reader skips it', async () => {
      await setup([milkEntry, quickAdd]);
      expect(thinLine()?.textContent).toBe('368 kcal · 19 g protein');
      expect(thinLine()?.getAttribute('aria-hidden')).toBe('true');
      const shown = () => thinLine()?.getAttribute('data-shown');
      expect(shown()).toBe('false');
      // The line listens a moment after it is drawn.
      await waitFor(() => {
        notify?.({ isIntersecting: false, top: -80 });
        expect(shown()).toBe('true');
      });
      notify?.({ isIntersecting: true, top: -10 });
      expect(shown()).toBe('false');
      // Below a very low window.
      notify?.({ isIntersecting: false, top: 900 });
      expect(shown()).toBe('false');
    });

    it('says what is not known, and only the kcal on a day without food', async () => {
      await setup([{ ...quickAdd, nutrients: { ...quickAdd.nutrients, proteinG: null } }]);
      expect(thinLine()?.textContent).toBe('250 kcal · protein not known');
      cleanup();
      await setup();
      expect(thinLine()?.textContent).toBe('– kcal');
    });
  });
});

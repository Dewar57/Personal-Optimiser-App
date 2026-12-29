// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { freshDb } from '../../test/db.ts';
import { energyDrinkEntry, mateEntry, milkEntry, noSeed, quickAdd } from '../../test/foodFixtures.ts';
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
      <WeekStrip db={db} today={now.toISOString().slice(0, 10)} />
      <FoodScreen seed={noSeed} db={db} now={now} timeZone={TZ} />
    </>,
  );
  await screen.findByRole('heading', { name: 'Totals' });
  return { db, user };
}

/** Logged, target, and what is not known. */
const cells = (nutrient: string) =>
  within(screen.getByRole('rowgroup', { name: nutrient }))
    .getAllByRole('cell')
    .map((c) => c.textContent);

/** The energy of the day with its target, and the notes of all targets. */
const totals = () => screen.getByRole('region', { name: 'Totals' });

/** Enough energy for a day of its own (food-intake-v3). */
const lunch: FoodEntry = { ...milkEntry, id: 'lunch', nutrients: { ...milkEntry.nutrients, kcal: 700 } };

describe('FoodScreen', () => {
  it('shows each entry under its meal with time, amount, kcal, protein and quality', async () => {
    await setup([milkEntry, quickAdd, { ...quickAdd, id: 'q2', name: 'Beer', nutrients: { ...quickAdd.nutrients, proteinG: null } }]);
    const breakfast = within(screen.getByRole('region', { name: 'Breakfast' })).getByRole('listitem');
    expect(breakfast.textContent).toBe('Mléko polotučné 07:45 · 250 ml · 118 kcal · 9 g protein · estimated');
    const snacks = within(screen.getByRole('region', { name: 'Snacks' })).getAllByRole('listitem');
    expect(snacks.map((s) => s.textContent)).toEqual([
      'Beer no time · 250 kcal · protein not known · assumed',
      'Quick add no time · 250 kcal · 10 g protein · assumed',
    ]);
    expect(screen.queryByRole('region', { name: 'Lunch' })).toBeNull();
  });

  it('shows the caffeine of an entry that has some, and how long a gourd of mate was drunk (D36)', async () => {
    const { drunkOverMin, ...noLength } = mateEntry;
    expect(drunkOverMin).toBe(90);
    const cocoa: FoodEntry = { ...energyDrinkEntry, id: 'e2', name: 'Kakao', nutrients: { ...energyDrinkEntry.nutrients, caffeineMg: 0.4 } };
    await setup([mateEntry, { ...noLength, id: 'm2', time: '09:00' }, energyDrinkEntry, cocoa]);
    const rows = (meal: string) => within(screen.getByRole('region', { name: meal })).getAllByRole('listitem').map((li) => li.textContent);
    expect(rows('Breakfast')).toEqual([
      'Yerba maté 08:00 · 50 g · 0 kcal · 0 g protein · 450 mg caffeine over 90 min · assumed',
      'Yerba maté 09:00 · 50 g · 0 kcal · 0 g protein · 450 mg caffeine · assumed',
    ]);
    expect(rows('Snacks').map((text) => /\d+ mg caffeine/.exec(text)?.[0])).toEqual(['75 mg caffeine', undefined]);
  });

  it('shows a total as a lower bound when an entry lacks the nutrient, and never as zero', async () => {
    await setup([milkEntry, quickAdd]);
    expect(totals().textContent).toContain('368 kcal eaten');
    expect(cells('Fat')).toEqual(['≥ 4 g', '–', 'Logged: not known for 1 of 2 entries']);
    expect(cells('Fibre')).toEqual(['not known', '–']);
    expect(screen.getByText(/Logged totals are assumed/)).toBeTruthy();
    expect(screen.getByText(/No targets without a TDEE\. The estimate looks at the last 42 days and needs 10 weigh-ins, you have 0; 10 days with food, you have 0;/)).toBeTruthy();
  });

  it('today counts from tomorrow until marked complete, and the mark can be removed', async () => {
    const { db, user } = await setup([lunch]);
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Counts for TDEE from tomorrow');
    await user.click(screen.getByRole('button', { name: 'Mark complete' }));
    await user.click(await screen.findByRole('button', { name: 'Not complete yet' }));
    await screen.findByRole('button', { name: 'Mark complete' });
    expect(await db.foodDays.count()).toBe(0);
  });

  it('a past day counts until marked incomplete with one tap', async () => {
    const { db, user } = await setup([{ ...lunch, date: '2026-12-19' }]);
    expect(screen.getByRole('status').textContent).toBe('No food logged yet');
    await pickDay(user, '2026-12-19');
    expect(screen.getByRole('status').textContent).toBe('Counts for TDEE');
    expect(screen.getByText(/the 42 days up to this day and needs .* 10 days with food, you had 0;/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Mark incomplete' }));
    await screen.findByText(/Incomplete day: its intake is left out/);
    expect(await db.foodDays.toArray()).toEqual([{ date: '2026-12-19', status: 'incomplete', schemaVersion: 1 }]);
    await user.click(screen.getByRole('button', { name: 'Mark complete' }));
    await screen.findByRole('button', { name: 'Mark incomplete' });
  });

  it('a day under 500 kcal counts only once it is marked complete, and today says so without a push', async () => {
    const { db, user } = await setup([milkEntry, { ...milkEntry, id: 'day-before', date: '2026-12-19' }]);
    const status = () => screen.getByRole('status').textContent;
    const convention = () => screen.queryByText(/^The 500 kcal are a convention of this app: .*, not advice on how much to eat\.$/);
    expect(status()).toBe('Counts for TDEE from tomorrow, unless it stays under 500 kcal');
    expect(convention()).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Mark complete' }));
    await screen.findByRole('button', { name: 'Not complete yet' });
    expect(status()).toBe('Counts for TDEE');
    await pickDay(user, '2026-12-19');
    expect(status()).toBe('Under 500 kcal logged: counts for TDEE only if marked complete');
    expect(convention()).toBeTruthy();
    expect(screen.getByText(/10 days with food, you had 0;/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Mark complete' }));
    await screen.findByRole('button', { name: 'Mark incomplete' });
    expect(status()).toBe('Counts for TDEE');
    expect(convention()).toBeNull();
    expect(screen.getByText(/10 days with food, you had 1;/)).toBeTruthy();
    expect(await db.foodDays.toArray()).toEqual(['2026-12-19', TODAY].map((date) => ({ date, status: 'complete', schemaVersion: 1 })));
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
    expect(totals().textContent).toMatch(/– of [\d,]+ kcal/);
    expect(cells('Protein')).toEqual(['–', expect.stringMatching(/^\d+–\d+ g$/)]);
    expect(cells('Fibre')).toEqual(['–', expect.stringMatching(/^\d+ g$/)]);
    expect(totals().textContent).toContain('range = recommended band, not an uncertainty · confidence moderate · evidence');
    const marks = within(totals()).getAllByRole('button', { name: /^Evidence/ });
    expect(marks.map((m) => m.getAttribute('aria-label'))).toEqual([
      'Evidence moderate: protein, fibre',
      'Evidence low: energy, fat',
      'Evidence unknown: carbs',
    ]);
    expect(screen.getByRole('status').textContent).toMatch(/^No food logged\. The [\d,]+ kcal in the day log count for TDEE$/);
    await act(() => db.foodEntries.put({ ...mateEntry, date: scenario.at(-1)?.date ?? '' }));
    await screen.findByText(/^Under 500 kcal logged\. The [\d,]+ kcal in the day log count for TDEE$/);
    await pickDay(user, scenario.at(-2)?.date ?? '');
    expect(screen.getByText(/^Targets are for \d\d\.\d\d\.\d{4}, from what was logged up to then and the goal of that day/)).toBeTruthy();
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
    expect(screen.getByText(/Not known yet if today is a training day/)).toBeTruthy();
    await previous();
    expect(screen.getByText(/Counted as a rest day \(assumed\)/)).toBeTruthy();
    await previous();
    expect(screen.queryByText(/rest day|training day/)).toBeNull();
    await previous();
    expect(screen.getByText(/Not known if this was a training day/)).toBeTruthy();
  });
});

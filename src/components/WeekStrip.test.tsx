// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { freshDb } from '../test/db.ts';
import { milkEntry } from '../test/foodFixtures.ts';
import { pickedDay, startAt } from '../test/weekStrip.ts';
import { MISSING } from '../types/quality.ts';
import { WeekStrip } from './WeekStrip.tsx';

const TODAY = '2027-01-02'; // Saturday

beforeEach(() => {
  startAt('#/today?day=today');
});
afterEach(cleanup);

async function setup() {
  const db = freshDb();
  await db.foodEntries.bulkPut([
    { ...milkEntry, date: '2026-12-31' },
    { ...milkEntry, id: 'last-week', date: '2026-12-27' },
  ]);
  await db.workouts.add({ id: 'w1', date: '2027-01-01', timeZone: 'Europe/Prague', source: 'manual', entries: [], schemaVersion: 1 });
  await db.dayLogs.put({
    date: '2026-12-31',
    timeZone: 'Europe/Prague',
    weightKg: { value: 80, quality: 'measured', source: 'manual' },
    intakeKcal: MISSING,
    isTrainingDay: true,
    schemaVersion: 1,
  });
  render(<WeekStrip db={db} today={TODAY} />);
  await screen.findByRole('button', { name: 'Thursday 31.12.2026, logged: food, body' });
  return { db, user: userEvent.setup() };
}

const week = () => screen.getByRole('group').getAttribute('aria-label');
const day = (date: string) => document.querySelector<HTMLButtonElement>(`[data-day="${date}"]`);
/** The steps of a day from the base up. */
const steps = (date: string) => [...(day(date)?.querySelectorAll('rect') ?? [])].map((r) => r.dataset['logged'] === 'true');

describe('WeekStrip', () => {
  it('shows the week of the day over New Year, with what is logged', async () => {
    await setup();
    expect(week()).toBe('Week from 28.12.2026 to 03.01.2027');
    expect([...document.querySelectorAll('[data-day]')].map((b) => b.textContent)).toEqual(['M28', 'T29', 'W30', 'T31', 'F1', 'S2', 'S3']);
    expect(screen.getByRole('button', { name: 'Friday 01.01.2027, logged: training' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Wednesday 30.12.2026, nothing logged' })).toBeTruthy();
    expect(steps('2026-12-31')).toEqual([true, false, true]);
    expect(steps('2027-01-01')).toEqual([false, true, false]);
    expect(day('2027-01-03')?.disabled).toBe(true);
    expect(day('2027-01-03')?.getAttribute('aria-label')).toBe('Sunday 03.01.2027');
    expect(pickedDay()).toBe(TODAY);
  });

  it('follows what is logged while it is open', async () => {
    const { db } = await setup();
    await act(() => db.foodEntries.put({ ...milkEntry, id: 'now', date: TODAY }));
    await screen.findByRole('button', { name: 'Saturday 02.01.2027, logged: food' });
  });

  it('turns the week without picking a day, and not past this week', async () => {
    const { user } = await setup();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next week' }).disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Previous week' }));
    expect(week()).toBe('Week from 21.12.2026 to 27.12.2026');
    await screen.findByRole('button', { name: 'Sunday 27.12.2026, logged: food' });
    expect(pickedDay()).toBeUndefined();
    expect(window.location.hash).toBe('#/today?day=today');
    await user.click(screen.getByRole('button', { name: 'Next week' }));
    expect(pickedDay()).toBe(TODAY);
  });

  it('picks a day with a tap', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: /^Wednesday 30.12.2026/ }));
    expect(pickedDay()).toBe('2026-12-30');
    expect(window.location.hash).toBe('#/today?day=2026-12-30');
  });

  it('moves with the arrow keys, over the edge of the week, and picks with Enter', async () => {
    const { user } = await setup();
    day('2026-12-29')?.focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(day('2026-12-28'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(day('2026-12-27'));
    expect(pickedDay()).toBeUndefined();
    await user.keyboard('{Enter}');
    expect(pickedDay()).toBe('2026-12-27');
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(day('2026-12-28'));
    day(TODAY)?.focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(day(TODAY));
  });
});

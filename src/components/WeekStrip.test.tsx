// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { freshDb } from '../test/db.ts';
import type { FoodEntry } from '../storage/schema/food.ts';
import { milkEntry, quickAdd } from '../test/foodFixtures.ts';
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

describe('WeekStrip on Food', () => {
  const eat = (date: string, nutrients: Partial<FoodEntry['nutrients']>): FoodEntry => ({ ...quickAdd, id: `eaten-${date}`, date, nutrients: { ...quickAdd.nutrients, ...nutrients } });
  /** The parts of the bar of a day, from the bottom, with what else is drawn. */
  const drawn = (date: string) => [...(day(date)?.querySelectorAll<SVGElement>('[data-part]') ?? [])].map((part) => part.dataset['part']);
  const height = (date: string) => {
    const parts = [...(day(date)?.querySelectorAll<SVGElement>('[data-height]') ?? [])].map((part) => Number(part.dataset['height']));
    return parts.reduce((sum, h) => sum + h, Math.max(0, parts.length - 1));
  };
  const label = (date: string) => day(date)?.getAttribute('aria-label');
  const number = (date: string) => day(date)?.querySelector('.week-kcal')?.textContent;

  async function setupFood() {
    startAt('#/food?day=today');
    const db = freshDb();
    await db.foodEntries.bulkPut([
      eat('2026-12-28', { kcal: 2140, proteinG: 150, carbsG: 210, fatG: 65, fibreG: 30 }),
      eat('2026-12-29', { kcal: 1240, proteinG: 100, alcoholG: 20 }),
      eat('2026-12-30', { kcal: 320, proteinG: 10 }),
      eat('2026-12-31', { kcal: 200, proteinG: 25, carbsG: 25, fatG: 0, fibreG: 0 }),
      eat(TODAY, { kcal: 400, proteinG: 100 }),
      eat('2026-12-27', { kcal: 900 }),
    ]);
    await db.foodDays.put({ date: '2026-12-29', status: 'incomplete', schemaVersion: 1 });
    await db.dayLogs.put({
      date: '2026-12-31',
      timeZone: 'Europe/Prague',
      weightKg: MISSING,
      intakeKcal: { value: 1500, quality: 'estimated', source: 'manual' },
      isTrainingDay: null,
      schemaVersion: 1,
    });
    render(<WeekStrip db={db} tab="food" today={TODAY} />);
    await waitFor(() => {
      expect(number(TODAY)).toBe('400');
    });
    return { db, user: userEvent.setup() };
  }

  it('says every kind of day in words, over New Year', async () => {
    await setupFood();
    expect(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', TODAY, '2027-01-03'].map(label)).toEqual([
      'Monday 28.12.2026, 2,140 kcal: protein 600, carbs 840, fat 585, fibre 60, not explained 55 kcal',
      'Tuesday 29.12.2026, at least 1,240 kcal, does not count for the TDEE: protein 400, not explained 840 kcal, of it about 140 from alcohol',
      'Wednesday 30.12.2026, at least 320 kcal, does not count for the TDEE: protein 40, not explained 280 kcal',
      'Thursday 31.12.2026, 1,500 kcal, from the day log: protein 100, carbs 100, not explained 1,300 kcal',
      'Friday 01.01.2027, nothing logged',
      'Saturday 02.01.2027, 400 kcal so far: protein 400 kcal',
      'Sunday 03.01.2027',
    ]);
  });

  it('shows the kcal of the day below its bar', async () => {
    await setupFood();
    expect(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', TODAY, '2027-01-03'].map(number)).toEqual([
      '2,140',
      '≥\u200a1,240',
      '≥\u200a320',
      '1,500',
      '–',
      '400',
      '',
    ]);
    expect(document.querySelector('.pyramid')).toBeNull();
  });

  it('draws the parts from the bottom, a line on top of an incomplete day, and one scale for the week', async () => {
    await setupFood();
    // A rest of 55 kcal is under 2 px, so only the words have it.
    expect(drawn('2026-12-28')).toEqual(['protein', 'carbs', 'fat', 'fibre']);
    expect(drawn('2026-12-29')).toEqual(['protein', 'rest', 'at-least']);
    expect(drawn('2026-12-31')).toEqual(['protein', 'carbs', 'rest']);
    expect([drawn('2027-01-01'), drawn(TODAY), drawn('2027-01-03')]).toEqual([[], ['protein'], []]);
    expect(height('2026-12-28')).toBeCloseTo(52, 6);
    expect(height('2026-12-31')).toBeCloseTo((52 * 1500) / 2140, 6);
    expect(height(TODAY)).toBeCloseTo((52 * 400) / 2140, 6);
  });

  it('counts a low day once it is marked complete, and turns the week like on Today', async () => {
    const { db, user } = await setupFood();
    await act(() => db.foodDays.put({ date: '2026-12-30', status: 'complete', schemaVersion: 1 }));
    await waitFor(() => {
      expect(label('2026-12-30')).toBe('Wednesday 30.12.2026, 320 kcal: protein 40, not explained 280 kcal');
    });
    await user.click(screen.getByRole('button', { name: 'Previous week' }));
    await screen.findByRole('button', { name: 'Sunday 27.12.2026, 900 kcal: protein 40, not explained 860 kcal' });
    expect(pickedDay()).toBeUndefined();
    await user.click(screen.getByRole('button', { name: 'Next week' }));
    await user.click(screen.getByRole('button', { name: /^Tuesday 29.12.2026/ }));
    expect(pickedDay()).toBe('2026-12-29');
    expect(window.location.hash).toBe('#/food?day=2026-12-29');
  });
});

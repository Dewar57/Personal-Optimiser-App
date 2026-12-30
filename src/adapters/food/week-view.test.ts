import { describe, expect, it } from 'vitest';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { DEFAULT_FOOD_SETTINGS } from '../../storage/schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { makeDemoYear } from '../../test/demoYear.ts';
import { milkEntry, NO_FOOD, quickAdd } from '../../test/foodFixtures.ts';
import { MISSING } from '../../types/quality.ts';
import { buildFoodDayView } from './day-view.ts';
import { buildFoodWeek, firstDayFor, type FoodWeekInput } from './week-view.ts';

const WEEK = '2026-12-28';
const TODAY = '2027-01-02';

const week = (patch: Partial<FoodWeekInput> = {}) =>
  buildFoodWeek({ week: WEEK, today: TODAY, logs: [], food: NO_FOOD, energySettings: DEFAULT_ENERGY_SETTINGS, goals: [], ...patch });
const eat = (date: string, kcal: number): FoodEntry => ({ ...quickAdd, id: `${date}-${String(kcal)}`, date, nutrients: { ...quickAdd.nutrients, kcal } });
const log = (date: string, kcal: number): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: MISSING,
  intakeKcal: { value: kcal, quality: 'estimated', source: 'manual' },
  isTrainingDay: null,
  schemaVersion: 1,
});

describe('buildFoodWeek', () => {
  it('has the days up to today, over New Year', () => {
    expect([...week().keys()]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect([...week({ week: '2026-12-21' }).keys()]).toHaveLength(7);
  });

  it('has what was eaten on each day, at least that on a day that does not count for the TDEE', () => {
    const days = week({
      logs: [log('2026-12-31', 1500), log('2027-01-01', 1600)],
      food: {
        entries: [eat('2026-12-28', 2140), eat('2026-12-29', 1240), eat('2026-12-30', 320), eat('2026-12-31', 300), { ...milkEntry, date: TODAY }],
        days: [{ date: '2026-12-29', status: 'incomplete', schemaVersion: 1 }],
      },
    });
    expect([...days.values()].map(({ eaten, count }) => [eaten.total.value, eaten.isAtLeast, eaten.isFromDayLog, count])).toEqual([
      [2140, false, false, 'counts'],
      [1240, true, false, 'incomplete'],
      [320, true, false, 'lowDay'],
      [1500, false, true, 'dayLog'],
      [1600, false, true, 'dayLog'],
      // Today it is only early.
      [117.5, false, false, 'lowDay'],
    ]);
    // The bar has the height of the day log, with the little food at its bottom (Q14).
    expect(days.get('2026-12-31')?.split).toMatchObject({ kcal: 1500, parts: { protein: 40 }, restKcal: 1460 });
    expect(days.get('2027-01-01')?.split).toMatchObject({ kcal: 1600, restKcal: 1600 });
  });

  it('counts a low day that is marked complete, and has nothing where nothing is logged', () => {
    const days = week({ food: { entries: [eat('2026-12-30', 320)], days: [{ date: '2026-12-30', status: 'complete', schemaVersion: 1 }] } });
    expect(days.get('2026-12-30')?.eaten.isAtLeast).toBe(false);
    expect(days.get('2026-12-29')).toMatchObject({ eaten: { total: MISSING, isAtLeast: false }, split: null, target: null });
  });

  it('has the kcal and the target of the Food card on every day, from the days it asks for alone', () => {
    const { tables } = makeDemoYear(1, TODAY);
    const all = { logs: tables.dayLogs, food: { entries: tables.foodEntries, days: tables.foodDays }, energySettings: DEFAULT_ENERGY_SETTINGS, goals: tables.energyGoals };
    let targets = 0;
    for (const start of [WEEK, '2026-12-07', '2026-09-14', '2026-06-01', '2026-01-05']) {
      const from = firstDayFor(start);
      const days = week({
        ...all,
        week: start,
        logs: all.logs.filter((l) => l.date >= from),
        food: { ...all.food, entries: all.food.entries.filter((e) => e.date >= from) },
      });
      for (const [date, day] of days) {
        const card = buildFoodDayView({ ...all, date, today: TODAY, supplements: [], workoutDates: [], foodSettings: DEFAULT_FOOD_SETTINGS });
        expect(day.target, date).toEqual(card.targets?.kcal ?? null);
        expect(day.eaten, date).toEqual(card.eaten);
        expect(day.split, date).toEqual(card.split);
        if (day.target) targets += 1;
      }
    }
    expect(targets).toBeGreaterThan(20);
  });
});

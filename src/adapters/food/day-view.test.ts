import { describe, expect, it } from 'vitest';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { DEFAULT_FOOD_SETTINGS } from '../../storage/schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { energyDrinkEntry, mateEntry, milkEntry, NO_FOOD, quickAdd } from '../../test/foodFixtures.ts';
import { loadGolden } from '../../test/golden.ts';
import { MISSING } from '../../types/quality.ts';
import { buildEnergyView } from '../energy-view.ts';
import { buildFoodDayView, type FoodDayInput } from './day-view.ts';

const DAY = '2026-12-20';
const NEXT = '2026-12-21';

const dayLog = (patch: Partial<DayLog> = {}): DayLog => ({
  date: DAY,
  timeZone: 'Europe/Prague',
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  intakeKcal: MISSING,
  isTrainingDay: null,
  schemaVersion: 1,
  ...patch,
});

const view = (patch: Partial<FoodDayInput> = {}) =>
  buildFoodDayView({
    date: DAY,
    today: NEXT,
    logs: [],
    food: NO_FOOD,
    workoutDates: [],
    foodSettings: DEFAULT_FOOD_SETTINGS,
    energySettings: DEFAULT_ENERGY_SETTINGS,
    goals: [],
    ...patch,
  });

const marked = (status: 'complete' | 'incomplete') => [{ date: DAY, status, schemaVersion: 1 as const }];

describe('buildFoodDayView: entries', () => {
  it('groups the day by meal in settings order, by time, untimed entries last', () => {
    const { meals, totals } = view({
      food: {
        entries: [
          quickAdd,
          energyDrinkEntry,
          { ...milkEntry, id: 'late', time: '09:30' },
          milkEntry,
          { ...milkEntry, id: 'other-day', date: '2026-12-19' },
        ],
        days: [],
      },
    });
    expect(meals.map((m) => [m.name, m.entries.map((e) => e.id)])).toEqual([
      ['Breakfast', ['entry-milk', 'late']],
      ['Snacks', ['entry-energy-drink', 'entry-quick']],
    ]);
    expect(totals.entryCount).toBe(4);
    expect(totals.totals.kcal.total).toEqual({ value: 597.5, quality: 'assumed', source: 'food-log' });
  });

  it('still shows entries of a meal that is no longer in the settings', () => {
    const { meals } = view({ food: { entries: [{ ...milkEntry, meal: 'brunch' }, quickAdd], days: [] } });
    expect(meals.map((m) => m.name)).toEqual(['Snacks', 'brunch']);
  });
});

describe('buildFoodDayView: whether the day counts (plan §4)', () => {
  const manual = dayLog({ intakeKcal: { value: 2400, quality: 'estimated', source: 'manual' } });
  const lunch = { ...milkEntry, id: 'lunch', nutrients: { ...milkEntry.nutrients, kcal: 500 } };
  const entries = [lunch];
  const low = [mateEntry, milkEntry];

  it.each([
    ['a past day', { food: { entries, days: [] } }, 'counts'],
    ['a past day marked incomplete', { food: { entries, days: marked('incomplete') } }, 'incomplete'],
    ['today', { today: DAY, food: { entries, days: [] } }, 'fromTomorrow'],
    ['today marked complete', { today: DAY, food: { entries, days: marked('complete') } }, 'counts'],
    ['no food, kcal in the day log', { logs: [manual] }, 'dayLog'],
    ['no food, kcal in the day log, marked incomplete', { logs: [manual], food: { entries: [], days: marked('incomplete') } }, 'incomplete'],
    ['a past day with under 500 kcal', { food: { entries: low, days: [] } }, 'lowDay'],
    ['a past day with under 500 kcal, marked complete', { food: { entries: low, days: marked('complete') } }, 'counts'],
    ['a past day with under 500 kcal, marked incomplete', { food: { entries: low, days: marked('incomplete') } }, 'incomplete'],
    ['today with under 500 kcal', { today: DAY, food: { entries: low, days: [] } }, 'lowDay'],
    ['today with under 500 kcal, marked complete', { today: DAY, food: { entries: low, days: marked('complete') } }, 'counts'],
    ['today with more food', { today: DAY, food: { entries: [...low, lunch], days: [] } }, 'fromTomorrow'],
    ['under 500 kcal, kcal in the day log', { logs: [manual], food: { entries: low, days: [] } }, 'dayLog'],
    ['nothing at all', {}, 'nothing'],
  ] as const)('%s: %s', (_, patch, count) => {
    expect(view(patch).count).toBe(count);
  });
});

describe('buildFoodDayView: targets', () => {
  const scenario = loadGolden().processEWMA['deficit_half_kg_week']?.input ?? [];
  const logs = scenario.map((r) =>
    dayLog({
      date: r.date,
      weightKg: { value: r.wt, quality: 'measured', source: 'manual' },
      intakeKcal: r.cal ? { value: r.cal, quality: 'estimated', source: 'manual' } : MISSING,
      isTrainingDay: r.training ?? null,
    }),
  );
  const today = logs.at(-1)?.date ?? '';

  it("are the Energy screen's for today", () => {
    const energy = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], today, NO_FOOD, []);
    expect(view({ date: today, today, logs }).targets).toEqual({
      kcal: energy.target?.kcal,
      nutrition: energy.nutrition,
      trainingDay: energy.trainingDay,
    });
  });

  it('use nothing logged after a past day', () => {
    const date = logs[30]?.date ?? '';
    const past = view({ date, today, logs }).targets;
    expect(past).not.toBeNull();
    expect(past).toEqual(view({ date, today, logs: logs.slice(0, 31) }).targets);
    expect(past).not.toEqual(view({ date: today, today, logs }).targets);
  });

  it('take the type of a past day by the current date, and a later first workout changes nothing', () => {
    const date = logs[30]?.date ?? '';
    const unmarked = logs.map((l) => ({ ...l, isTrainingDay: null }));
    const typeOn = (shown: string, workoutDates: string[]) =>
      view({ date: shown, today, logs: unmarked, workoutDates }).targets?.trainingDay;
    expect(typeOn(date, [date])).toEqual({ value: true, quality: 'measured', source: 'workout-log' });
    expect(typeOn(date, [logs[20]?.date ?? ''])).toEqual({ value: false, quality: 'assumed', source: 'default' });
    expect(typeOn(date, [logs[40]?.date ?? ''])).toEqual(MISSING);
    expect(typeOn(today, [date])).toEqual(MISSING);
  });

  it('use the goal of the day shown, not a later one', () => {
    const date = logs[30]?.date ?? '';
    const goals = [{ date: today, goalOffsetKcal: 275, proteinGPerKgRange: [2, 2.4] as [number, number], schemaVersion: 1 as const }];
    expect(view({ date, today, logs, goals }).targets).toEqual(view({ date, today, logs }).targets);
    expect(view({ date: today, today, logs, goals }).targets?.kcal.basis).toMatch(/goal offset of \+275 kcal/);
  });

  it('are missing without a TDEE, with what it lacks on that day', () => {
    const date = logs[8]?.date ?? '';
    const past = view({ date, today, logs });
    expect(past.targets).toBeNull();
    expect(past.missing).toEqual([
      { what: 'weigh-ins', have: 9, need: 10 },
      { what: 'logged-intakes', have: 9, need: 10 },
      { what: 'days-between-weigh-ins', have: 8, need: 13 },
    ]);
    expect(view({ date: today, today, logs }).missing).toEqual([]);
  });
});

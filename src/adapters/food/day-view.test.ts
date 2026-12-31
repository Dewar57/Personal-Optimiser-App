import { describe, expect, it } from 'vitest';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { DEFAULT_FOOD_SETTINGS, type FoodEntry } from '../../storage/schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { energyDrinkEntry, mateEntry, milkEntry, NO_FOOD, quickAdd } from '../../test/foodFixtures.ts';
import { focusSkipped, focusTaken } from '../../test/logRefitFixtures.ts';
import { loadGolden } from '../../test/golden.ts';
import { MISSING } from '../../types/quality.ts';
import { buildEnergyView } from '../energy-view.ts';
import { buildDayWithEntry, groupByMeal, buildFoodDayView, type FoodDayInput } from './day-view.ts';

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
    supplements: [],
    workoutDates: [],
    foodSettings: DEFAULT_FOOD_SETTINGS,
    energySettings: DEFAULT_ENERGY_SETTINGS,
    goals: [],
    ...patch,
  });

const marked = (status: 'complete' | 'incomplete') => [{ date: DAY, status, schemaVersion: 1 as const }];

describe('buildDayWithEntry', () => {
  const day: FoodDayInput = {
    date: DAY,
    today: NEXT,
    logs: [],
    food: { entries: [milkEntry, quickAdd], days: [] },
    supplements: [],
    workoutDates: [],
    foodSettings: DEFAULT_FOOD_SETTINGS,
    energySettings: DEFAULT_ENERGY_SETTINGS,
    goals: [],
  };
  const kcal = (id: string, entry: FoodEntry | null) => buildDayWithEntry(day, id, entry).totals.totals.kcal.total.value;

  it('adds a new entry, puts a changed one in place of the logged one, and leaves one out', () => {
    expect(kcal('new', { ...milkEntry, id: 'new' })).toBe(117.5 + 250 + 117.5);
    expect(kcal(milkEntry.id, { ...milkEntry, nutrients: { ...milkEntry.nutrients, kcal: 50 } })).toBe(300);
    expect(kcal(milkEntry.id, null)).toBe(250);
    expect(day.food.entries).toEqual([milkEntry, quickAdd]);
  });
});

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
      ['Lunch', []],
      ['Dinner', []],
      ['Snacks', ['entry-energy-drink', 'entry-quick']],
    ]);
    expect(totals.entryCount).toBe(4);
    expect(totals.totals.kcal.total).toEqual({ value: 597.5, quality: 'assumed', source: 'food-log' });
  });

  it('still shows entries of a meal that is no longer in the settings', () => {
    const { meals } = view({ food: { entries: [{ ...milkEntry, meal: 'brunch' }, quickAdd], days: [] } });
    expect(meals.map((m) => [m.name, m.totals.entryCount, m.isInSettings])).toEqual([
      ['Breakfast', 0, true],
      ['Lunch', 0, true],
      ['Dinner', 0, true],
      ['Snacks', 1, true],
      ['brunch', 1, false],
    ]);
  });

  it('sums each meal, and counts the entries that do not state a value', () => {
    const { meals } = view({ food: { entries: [quickAdd, energyDrinkEntry, { ...quickAdd, id: 'q2', nutrients: { ...quickAdd.nutrients, proteinG: null } }], days: [] } });
    expect(meals.at(-1)?.totals.totals.kcal).toEqual({ total: { value: 612.5, quality: 'assumed', source: 'food-log' }, unknownEntries: 0 });
    expect(meals.at(-1)?.totals.totals.proteinG).toEqual({ total: { value: 10, quality: 'assumed', source: 'food-log' }, unknownEntries: 1 });
    expect(meals[0]?.totals.totals.kcal.total).toEqual(MISSING);
  });

  it('gives the copy screen only meals with entries', () => {
    expect(groupByMeal([quickAdd, { ...milkEntry, meal: 'brunch' }], DEFAULT_FOOD_SETTINGS).map((m) => m.name)).toEqual(['Snacks', 'brunch']);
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
    expect(view(patch).mark).toBe('food' in patch ? (patch.food.days[0]?.status ?? null) : null);
  });
});

describe('buildFoodDayView: alcohol and caffeine of the day (M3g plan §4.2)', () => {
  const drink = (name: string, nutrients: Partial<FoodEntry['nutrients']>, patch: Partial<FoodEntry> = {}): FoodEntry => ({
    ...milkEntry,
    id: `e-${name}-${patch.time ?? ''}`,
    name,
    nutrients: { ...milkEntry.nutrients, ...nutrients },
    ...patch,
  });
  const beer = drink('Beer', { alcoholG: 19.35 }, { time: '19:00', meal: 'dinner' });
  const wine = drink('Wine', { alcoholG: 20.5 }, { time: '18:00', meal: 'dinner' });
  const coffee = drink('Coffee', { caffeineMg: 90, alcoholG: 0 }, { time: '07:00' });
  const day = (...entries: FoodEntry[]) => view({ food: { entries, days: [] } });

  it('sums the grams with the quality of the day, and names the drinks in the order of the day', () => {
    const { alcohol } = day(beer, wine, { ...beer, id: 'second', time: '21:00' }, coffee, quickAdd);
    expect(alcohol).toEqual({
      total: { value: expect.closeTo(59.2) as number, quality: 'assumed', source: 'food-log' },
      from: ['Wine', 'Beer', 'Beer'],
      notKnownFor: [],
      notKnownSupplements: [],
    });
  });

  it('counts only entries logged in ml as not known', () => {
    const inGrams = drink('Yoghurt', {}, { unit: 'g' });
    const notKnown = drink('Soda', { alcoholG: null, caffeineMg: null });
    const { alcohol, caffeine } = day(milkEntry, inGrams, quickAdd, notKnown, coffee, beer);
    expect(alcohol).toMatchObject({ from: ['Beer'], notKnownFor: ['Mléko polotučné', 'Soda'] });
    expect(caffeine).toMatchObject({ total: { value: 90 }, from: ['Coffee'], notKnownFor: ['Mléko polotučné', 'Soda', 'Beer'] });
  });

  it('counts the leaf of a mate, logged in g', () => {
    expect(day(mateEntry).caffeine).toEqual({ total: { value: 450, quality: 'assumed', source: 'food-log' }, from: ['Yerba maté'], notKnownFor: [], notKnownSupplements: [] });
  });

  it('adds the supplements taken to the caffeine, by time behind the foods, and names the ones not known', () => {
    const creatine = { ...focusTaken, id: 'c1', name: 'Creatine', caffeineMg: null };
    const supplements = [{ ...focusTaken, id: 'late', name: 'Pill', time: null, caffeineMg: 50 }, creatine, focusTaken, { ...focusTaken, date: NEXT, id: 'x' }];
    const { caffeine, alcohol, totals, count } = view({ food: { entries: [coffee], days: [] }, supplements });
    expect(caffeine).toEqual({
      total: { value: 340, quality: 'estimated', source: 'food-log' },
      from: ['Coffee', focusTaken.name, 'Pill'],
      notKnownFor: [],
      notKnownSupplements: ['Creatine'],
    });
    expect(alcohol).toBeNull();
    // They are no food: the totals and the status of the day are those of the coffee.
    expect({ totals, count }).toEqual({ totals: day(coffee).totals, count: day(coffee).count });
  });

  it('shows the caffeine of supplements on a day without food, and none for a skipped or unknown one', () => {
    expect(view({ supplements: [focusTaken] })).toMatchObject({ count: 'nothing', caffeine: { total: { value: 200, source: 'supplement-log' } } });
    expect(view({ supplements: [{ ...focusTaken, caffeineMg: null }] }).caffeine).toBeNull();
    expect(view({ date: focusSkipped.date, today: focusSkipped.date, supplements: [focusSkipped] }).caffeine).toBeNull();
  });

  it('are null, never 0, on a day without any, and on one that would show 0', () => {
    expect(day()).toMatchObject({ alcohol: null, caffeine: null });
    expect(day(milkEntry, quickAdd)).toMatchObject({ alcohol: null, caffeine: null });
    expect(day(coffee).alcohol).toBeNull();
    expect(day(beer).caffeine).toBeNull();
    expect(day(drink('Kefir', { alcoholG: 0.4, caffeineMg: 0.4 }))).toMatchObject({ alcohol: null, caffeine: null });
  });

  it('gives old alcohol units as they are, never as grams', () => {
    const logs = [dayLog({ flags: { alcoholUnits: 2 } })];
    expect(view({ logs })).toMatchObject({ oldAlcoholUnits: 2, alcohol: null });
    expect(view({ logs, food: { entries: [beer], days: [] } })).toMatchObject({ oldAlcoholUnits: 2, alcohol: { total: { value: 19.35 } } });
    expect(view({ logs, date: NEXT }).oldAlcoholUnits).toBeNull();
    expect(view().oldAlcoholUnits).toBeNull();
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

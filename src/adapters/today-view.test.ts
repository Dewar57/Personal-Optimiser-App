import { describe, expect, it } from 'vitest';
import type { DayLog } from '../storage/schema/dayLog.ts';
import { DEFAULT_FOOD_SETTINGS } from '../storage/schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../storage/schema/settings.ts';
import { NO_FOOD } from '../test/foodFixtures.ts';
import { MISSING } from '../types/quality.ts';
import { buildEnergyView } from './energy-view.ts';
import type { FoodDayInput } from './food/day-view.ts';
import { buildTodayView } from './today-view.ts';

const TODAY = '2026-12-20';
const weighed = (date: string, kg: number | null): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: kg === null ? MISSING : { value: kg, quality: 'measured', source: 'manual' },
  intakeKcal: MISSING,
  isTrainingDay: null,
  schemaVersion: 1,
});
const view = (date: string, patch: Partial<FoodDayInput> = {}) =>
  buildTodayView({
    date,
    today: TODAY,
    logs: [],
    food: NO_FOOD,
    supplements: [],
    workoutDates: [],
    foodSettings: DEFAULT_FOOD_SETTINGS,
    energySettings: DEFAULT_ENERGY_SETTINGS,
    goals: [],
    ...patch,
  });

const logs = [
  weighed('2026-11-10', 82),
  weighed('2026-12-01', 81),
  weighed('2026-12-10', 80.6),
  weighed('2026-12-17', 80.2),
  weighed('2026-12-19', null),
  weighed('2026-12-20', 80),
];

describe('buildTodayView', () => {
  it('gives the last weigh-in before the day as a hint', () => {
    expect(view('2026-12-20', { logs }).weightHintKg).toBe(80.2);
    expect(view('2026-12-17', { logs }).weightHintKg).toBe(80.6);
    expect(view('2026-11-10', { logs }).weightHintKg).toBeNull();
  });

  it('has the trend of the Body tab, with its confidence and the level of its rule', () => {
    const { trend } = view(TODAY, { logs });
    const { weighIns } = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], TODAY, NO_FOOD, [], TODAY);
    expect(trend?.kg).toMatchObject({ value: weighIns.at(-1)?.trendWeightKg, quality: 'estimated', evidence: 'unknown', algorithmVersion: 'tdee-regression-v2' });
    expect(trend?.date).toBe(TODAY);
    // Seven days earlier there was no weigh-in, so the one before that is named.
    expect(trend?.change?.since).toBe('2026-12-10');
    const before = weighIns.find((p) => p.date === '2026-12-10')?.trendWeightKg ?? 0;
    expect(trend?.change?.kg).toBeCloseTo((trend?.kg.value ?? 0) - before, 9);
  });

  it('draws only weigh-ins of the last 28 days, and leaves the other days out', () => {
    expect(view(TODAY, { logs }).trend?.line.map((p) => p.date)).toEqual(['2026-12-01', '2026-12-10', '2026-12-17', '2026-12-20']);
  });

  it('shows a past day as it was then', () => {
    const past = view('2026-12-11', { logs, workoutDates: ['2026-12-02', '2026-12-15'] });
    expect(past.log).toBeNull();
    expect(past.trend?.date).toBe('2026-12-10');
    expect(past.lastWorkoutDate).toBe('2026-12-02');
    expect(view('2026-12-01', { logs, workoutDates: ['2026-12-02'] }).lastWorkoutDate).toBeNull();
  });

  it('has the type of the day by training-day-v1, a past day measured against the current date', () => {
    const workoutDates = ['2026-12-02', '2026-12-15'];
    const marked = [{ ...weighed('2026-12-15', null), isTrainingDay: false }, { ...weighed('2026-12-16', null), isTrainingDay: true }];
    const typeOf = (date: string) => view(date, { logs: marked, workoutDates }).trainingDay;
    expect(typeOf('2026-12-15')).toEqual({ value: true, quality: 'measured', source: 'workout-log' });
    expect(typeOf('2026-12-16')).toEqual({ value: true, quality: 'measured', source: 'manual' });
    expect(typeOf('2026-12-10')).toEqual({ value: false, quality: 'assumed', source: 'default' });
    expect(typeOf(TODAY)).toEqual(MISSING);
    expect(typeOf('2026-12-01')).toEqual(MISSING);
  });

  it('has no trend, change or line that nothing stands behind', () => {
    expect(view(TODAY).trend).toBeNull();
    expect(view(TODAY, { logs: [weighed(TODAY, 80)] }).trend).toMatchObject({ kg: { value: 80 }, change: null });
    expect(view(TODAY, { logs: [weighed('2026-10-01', 82)] }).trend).toMatchObject({ date: '2026-10-01', line: [] });
  });
});

import { describe, expect, it } from 'vitest';
import type { BodyMeasurement } from '../storage/schema/body.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { FoodEntry } from '../storage/schema/food.ts';
import { NO_FOOD, quickAdd } from '../test/foodFixtures.ts';
import { MISSING } from '../types/quality.ts';
import { tapeDay } from '../test/logRefitFixtures.ts';
import { csvFileName, exportCsv } from './csv-export.ts';

const TODAY = '2026-01-08';
const day = (date: string, over: Partial<DayLog> = {}): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: 80.4, quality: 'measured', source: 'manual' },
  intakeKcal: MISSING,
  isTrainingDay: null,
  schemaVersion: 1,
  ...over,
});
const typed = (value: number): DayLog['intakeKcal'] => ({ value, quality: 'estimated', source: 'csv-import' });
const entry = (id: string, date: string, kcal: number): FoodEntry => ({
  ...quickAdd,
  id,
  date,
  nutrients: { ...quickAdd.nutrients, kcal },
});
/** The Calories cell of each exported row. */
const calories = (text: string) =>
  text
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',')[2]);

describe('exportCsv', () => {
  it('writes the header and rows sorted by date, with empty cells for unknown values', () => {
    const logs = [
      day('2026-01-07', { intakeKcal: typed(0) }),
      day('2026-01-05', {
        intakeKcal: typed(2100),
        waistCm: { value: 85.5, quality: 'measured', source: 'manual' },
        isTrainingDay: true,
      }),
      day('2026-01-06', { isTrainingDay: false }),
    ];
    expect(exportCsv(logs, NO_FOOD, [], [], TODAY)).toBe(
      'Date,Weight,Calories,Waist,Training\n' +
        '2026-01-05,80.4,2100,85.5,Yes\n' +
        '2026-01-06,80.4,,,No\n' +
        '2026-01-07,80.4,0,,\n',
    );
  });

  it('fills calories from the food log, in whole kcal, also over a typed value', () => {
    const entries = [
      entry('a', '2026-01-05', 1200.2),
      entry('b', '2026-01-05', 800.1),
      entry('c', '2026-01-06', 1900),
    ];
    const logs = [day('2026-01-05'), day('2026-01-06', { intakeKcal: typed(2500) }), day('2026-01-07', { intakeKcal: typed(2200) })];
    expect(calories(exportCsv(logs, { entries, days: [] }, [], [], TODAY))).toEqual(['2000', '1900', '2200']);
  });

  it('writes no partial total: incomplete days and an unfinished today stay empty', () => {
    const entries = [entry('a', '2026-01-07', 900), entry('b', TODAY, 700)];
    const logs = [day('2026-01-07'), day(TODAY)];
    const incomplete = { date: '2026-01-07', status: 'incomplete', schemaVersion: 1 } as const;
    expect(calories(exportCsv(logs, { entries, days: [incomplete] }, [], [], TODAY))).toEqual(['', '']);
    const done = { date: TODAY, status: 'complete', schemaVersion: 1 } as const;
    expect(calories(exportCsv(logs, { entries, days: [incomplete, done] }, [], [], TODAY))).toEqual(['', '700']);
  });

  it('leaves a day under 500 kcal empty until it is marked complete', () => {
    const entries = [entry('a', '2026-01-05', 499.6), entry('b', '2026-01-06', 499), entry('c', '2026-01-07', 0)];
    const complete = { date: '2026-01-07', status: 'complete', schemaVersion: 1 } as const;
    expect(calories(exportCsv([], { entries, days: [complete] }, [], [], TODAY))).toEqual(['500', '', '0']);
  });

  it('gives days without a weight a row with an empty cell, food-only days included', () => {
    const logs = [day('2026-01-05', { weightKg: MISSING }), day('2026-01-06')];
    const food = { entries: [entry('a', '2026-01-04', 2000)], days: [] };
    expect(exportCsv(logs, food, [], [], TODAY)).toBe(
      'Date,Weight,Calories,Waist,Training\n2026-01-04,,2000,,\n2026-01-05,,,,\n2026-01-06,80.4,,,\n',
    );
  });

  it('writes the training day the screens use: workout, mark, then rest once the day is over', () => {
    const logs = [
      day('2026-01-04'),
      day('2026-01-05', { isTrainingDay: false }),
      day('2026-01-06'),
      day('2026-01-07', { isTrainingDay: true }),
      day(TODAY),
    ];
    const training = (workoutDates: string[]) =>
      exportCsv(logs, NO_FOOD, workoutDates, [], TODAY)
        .trim()
        .split('\n')
        .slice(1)
        .map((line) => line.split(',')[4]);
    // Not known before the first workout and today; the mark of the 5th loses to the workout.
    expect(training(['2026-01-05'])).toEqual(['', 'Yes', 'No', 'Yes', '']);
    expect(training([])).toEqual(['', 'No', '', 'Yes', '']);
  });

  it('adds no row for a day with only a workout', () => {
    expect(exportCsv([day('2026-01-06')], NO_FOOD, ['2026-01-05'], [], TODAY)).toBe(
      'Date,Weight,Calories,Waist,Training\n2026-01-06,80.4,,,No\n',
    );
  });

  it('writes the mean waist of the measurements, and the old value on a day that has only that', () => {
    const old = { waistCm: { value: 86, quality: 'measured', source: 'manual' } } as const;
    const logs = [day('2026-01-04', old), day('2026-01-05', old), day('2026-01-06')];
    const limbOnly: BodyMeasurement['sites'] = { upperArmLeft: { readingsCm: [36.2], quality: 'measured', source: 'manual' } };
    const measured: BodyMeasurement[] = [
      { ...tapeDay, date: '2026-01-05' },
      { ...tapeDay, date: '2026-01-06', sites: limbOnly },
      // Nothing else is logged on these two; only a waist gives a row.
      { ...tapeDay, date: '2026-01-02', sites: limbOnly },
      { ...tapeDay, date: '2026-01-03', sites: { waist: { readingsCm: [85.1], quality: 'measured', source: 'manual' } } },
    ];
    expect(exportCsv(logs, NO_FOOD, [], measured, TODAY)).toBe(
      'Date,Weight,Calories,Waist,Training\n2026-01-03,,,85.1,\n2026-01-04,80.4,,86,\n2026-01-05,80.4,,84.7,\n2026-01-06,80.4,,,\n',
    );
  });

  it('names files optimiser-YYYY-MM-DD.csv', () => {
    expect(csvFileName(TODAY)).toBe('optimiser-2026-01-08.csv');
  });
});

// Flat CSV export: one row per logged day, also without a weight. Pure: no Dexie, no DOM.
// The intake is the one the screens use (`food-intake-v2`), so a day logged in
// the Food tab has its calories, and a day that is not over or is marked
// incomplete has an empty cell, never a partial total. An empty cell means not
// known; 0 kcal typed, or logged on a day marked complete, is written as 0. The
// training day is the one the screens use too (`training-day-v1`), so "No" can be
// an assumed rest day. The waist is the mean of the day's readings, or the old
// value of a day that has only that.
import { newDay } from '../storage/dayValues.ts';
import type { BodyMeasurement } from '../storage/schema/body.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import { energyDays, type FoodLog } from './energy-view.ts';
import { waistByDate } from './tape-view.ts';

const COLUMNS = ['Date', 'Weight', 'Calories', 'Waist', 'Training'] as const;

const num = (value: number | null | undefined): string => (value === null || value === undefined ? '' : String(value));
/** Whole kcal, as on the screens; a food total is a sum with float noise. */
const kcal = (value: number | null): string => (value === null ? '' : String(Math.round(value)));

/** `today` is the current local date where the user is, as for the energy view. */
export function exportCsv(
  logs: readonly DayLog[],
  food: FoodLog,
  workoutDates: readonly string[],
  measurements: readonly BodyMeasurement[],
  today: string,
): string {
  const lines: string[] = [COLUMNS.join(',')];
  const waists = waistByDate(measurements, logs);
  const logged = new Set(logs.map((l) => l.date));
  // A day with nothing but a waist has a row too.
  const waistOnly = measurements.filter((m) => waists.has(m.date) && !logged.has(m.date)).map((m) => newDay(m.date, m.timeZone));
  for (const day of energyDays([...logs, ...waistOnly], food, workoutDates, today)) {
    const { value: trained } = day.trainingDay;
    const training = trained === null ? '' : trained ? 'Yes' : 'No';
    lines.push(
      [day.date, num(day.weightKg.value), kcal(day.intakeKcal.value), num(waists.get(day.date)?.cm), training].join(','),
    );
  }
  return `${lines.join('\n')}\n`;
}

/** `optimiser-YYYY-MM-DD.csv`; *.csv is ignored by git. */
export function csvFileName(today: string): string {
  return `optimiser-${today}.csv`;
}

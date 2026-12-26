// Flat CSV export: one row per day with a weight. Pure: no Dexie, no DOM.
// The intake is the one the screens use (`food-intake-v1`), so a day logged in
// the Food tab has its calories, and a day that is not over or is marked
// incomplete has an empty cell, never a partial total. An empty cell means not
// known; a logged 0 kcal is written as 0.
import type { DayLog } from '../storage/schema/dayLog.ts';
import { energyDays, type FoodLog } from './energy-view.ts';

const COLUMNS = ['Date', 'Weight', 'Calories', 'Waist', 'Training'] as const;

export interface CsvExport {
  text: string;
  /** Days without a weight; they are left out of the file. */
  skippedDates: string[];
}

const num = (value: number | null | undefined): string => (value === null || value === undefined ? '' : String(value));
/** Whole kcal, as on the screens; a food total is a sum with float noise. */
const kcal = (value: number | null): string => (value === null ? '' : String(Math.round(value)));

/** `today` is the current local date where the user is, as for the energy view. */
export function exportCsv(logs: readonly DayLog[], food: FoodLog, today: string): CsvExport {
  const lines: string[] = [COLUMNS.join(',')];
  const skippedDates: string[] = [];
  for (const day of energyDays(logs, food, today)) {
    if (day.weightKg.value === null) {
      skippedDates.push(day.date);
      continue;
    }
    const training = day.isTrainingDay === null ? '' : day.isTrainingDay ? 'Yes' : 'No';
    lines.push(
      [day.date, num(day.weightKg.value), kcal(day.intakeKcal.value), num(day.waistCm?.value), training].join(','),
    );
  }
  return { text: `${lines.join('\n')}\n`, skippedDates };
}

/** `optimiser-YYYY-MM-DD.csv`; *.csv is ignored by git. */
export function csvFileName(today: string): string {
  return `optimiser-${today}.csv`;
}

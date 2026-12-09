// Flat CSV export in Trenda's format, so data round-trips through both apps.
// Differences from Trenda: a logged 0 kcal is written as 0 (Trenda wrote ""),
// and an unknown training day is written as "" (Trenda had no unknown).
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { TRENDA_COLUMNS } from './format.ts';

export interface TrendaCsvExport {
  text: string;
  /** Days without a weight; Trenda's format requires one. */
  skippedDates: string[];
}

const num = (value: number | null | undefined): string => (value === null || value === undefined ? '' : String(value));

export function exportTrendaCsv(logs: readonly DayLog[]): TrendaCsvExport {
  const sorted = [...logs].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const lines = [TRENDA_COLUMNS.join(',')];
  const skippedDates: string[] = [];
  for (const log of sorted) {
    if (log.weightKg.value === null) {
      skippedDates.push(log.date);
      continue;
    }
    const training = log.isTrainingDay === null ? '' : log.isTrainingDay ? 'Yes' : 'No';
    lines.push(
      [log.date, num(log.weightKg.value), num(log.intakeKcal.value), num(log.waistCm?.value), training].join(','),
    );
  }
  return { text: `${lines.join('\n')}\n`, skippedDates };
}

/** `trenda-YYYY-MM-DD.csv`; *.csv is ignored by git. */
export function trendaCsvFileName(now: Date): string {
  return `trenda-${now.toISOString().slice(0, 10)}.csv`;
}

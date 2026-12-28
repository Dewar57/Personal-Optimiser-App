// The tape measurements as screens and the CSV show them (M3g plan §2): the new
// records, and the waist that old day logs hold (`DayLog.waistCm`). Pure.
import { utcDays } from '../engines/calendar.ts';
import { meanCm } from '../engines/body/measurements.ts';
import type { BodyMeasurement } from '../storage/schema/body.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import { isPresent } from '../types/quality.ts';

export interface WaistOfDay {
  /** The mean of the readings, or the one old value. */
  cm: number;
  /** From the day log, where it was typed before the measuring form. */
  isOld: boolean;
}

/** The waist of each day that has one. On a day with both, the new one counts. */
export function waistByDate(measurements: readonly BodyMeasurement[], logs: readonly DayLog[]): ReadonlyMap<string, WaistOfDay> {
  const waists = new Map<string, WaistOfDay>();
  for (const { date, waistCm } of logs) if (waistCm !== undefined && isPresent(waistCm)) waists.set(date, { cm: waistCm.value, isOld: true });
  for (const { date, sites } of measurements) if (sites.waist) waists.set(date, { cm: meanCm(sites.waist.readingsCm), isOld: false });
  return waists;
}

export interface TapeView {
  /** The last measuring day, an old waist included. */
  lastDate: string;
  daysAgo: number;
  /** The last waist, which can be from an earlier day. */
  waist: (WaistOfDay & { date: string }) | null;
}

/** For the card Tape: when Kuba last measured, by `today`; null when never. */
export function buildTapeView(measurements: readonly BodyMeasurement[], logs: readonly DayLog[], today: string): TapeView | null {
  const waists = [...waistByDate(measurements, logs)].filter(([date]) => date <= today).sort(([a], [b]) => (a < b ? -1 : 1));
  const lastDate = [...measurements.map((m) => m.date).filter((date) => date <= today), ...waists.map(([date]) => date)].sort().at(-1);
  if (lastDate === undefined) return null;
  const waist = waists.at(-1);
  return { lastDate, daysAgo: utcDays(today) - utcDays(lastDate), waist: waist ? { ...waist[1], date: waist[0] } : null };
}

// Shapes the history of a place for its chart and its table. Presentation only.
import type { TapeHistory } from '../../adapters/tape-view.ts';
import { utcDays } from '../../engines/calendar.ts';
import { TAPE_PLACES } from '../../evidence/tapePlaces.ts';
import type { SiteKey } from '../../types/body.ts';
import { stepTicks, type AxisTicks } from '../energy/chartData.ts';
import type { PlaceSites } from './measureForm.ts';

export interface TapeRow {
  date: string;
  /** The day on the time axis, days since 1970, so that the gaps between the points are true. */
  day: number;
  /** The mean of the day per site; a site not measured on that day is absent. */
  cm: Partial<Record<SiteKey, number>>;
}

/** One row per day on which the place was measured, left or right; ascending. */
export function tapeRows({ sites }: PlaceSites, history: TapeHistory): TapeRow[] {
  const rows = new Map<string, TapeRow>();
  for (const { site } of sites) {
    for (const { date, cm } of history.sites[site].days) {
      const row = rows.get(date) ?? { date, day: utcDays(date), cm: {} };
      row.cm[site] = cm;
      rows.set(date, row);
    }
  }
  return [...rows.values()].sort((a, b) => a.day - b.day);
}

export const isMeasured = ({ sites }: PlaceSites, history: TapeHistory): boolean => sites.some(({ site }) => history.sites[site].days.length > 0);

/** "chest", "upper arm (relaxed)": a name inside a list with commas. */
export const nameInList = (place: PlaceSites['place']): string => TAPE_PLACES[place].name.toLowerCase().replace(/, (.*)$/, ' ($1)');

const CM_STEPS = [1, 2, 5, 10, 20, 50];
const MAX_CM_STEPS = 6;

/** Whole-centimetre ticks around the points, with some room, so that no point stands on the edge. */
export function cmTicks(rows: readonly TapeRow[]): AxisTicks {
  const values = rows.flatMap((r) => Object.values(r.cm));
  const min = Math.min(...values) - 0.2;
  const max = Math.max(...values) + 0.2;
  const step = CM_STEPS.find((s) => max - min <= s * MAX_CM_STEPS) ?? 50;
  return stepTicks(Math.floor(min / step) * step, Math.ceil(max / step) * step, step);
}

const MAX_DAY_GAPS = 3;

/** Whole days from the first to the last point, at most four, evenly apart. */
export function dayTicks(rows: readonly TapeRow[]): number[] {
  const first = rows[0]?.day;
  const last = rows.at(-1)?.day;
  if (first === undefined || last === undefined) return [];
  const gaps = Math.min(MAX_DAY_GAPS, last - first);
  if (gaps === 0) return [first];
  return Array.from({ length: gaps + 1 }, (_, i) => first + Math.round(((last - first) * i) / gaps));
}

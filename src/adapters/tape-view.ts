// The tape measurements as screens and the CSV show them (M3g plan §2): the new
// records, and the waist that old day logs hold (`DayLog.waistCm`). Pure.
import { utcDays } from '../engines/calendar.ts';
import {
  changeSinceFirst,
  differenceCm,
  meanCm,
  methodChangedOn,
  usualDifference,
  type SiteChange,
  type SiteDay,
  type UsualDifference,
} from '../engines/body/measurements.ts';
import { SUFFICIENCY, type Sufficiency } from '../engines/quality/sufficiency.ts';
import type { BodyMeasurement } from '../storage/schema/body.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import { SITE_KEYS, type SiteKey } from '../types/body.ts';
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

/** The whole history of one site. A value counts only where its `Sufficiency` says "enough". */
export interface SiteHistory {
  /** Ascending by date; empty for a site never measured. */
  days: readonly SiteDay[];
  change: SiteChange | null;
  changeSufficiency: Sufficiency;
  usualDifference: UsualDifference | null;
  usualDifferenceSufficiency: Sufficiency;
}

export interface TapeHistory {
  sites: Readonly<Record<SiteKey, SiteHistory>>;
  /** The notes of the measuring days, by date. */
  notes: ReadonlyMap<string, string>;
  /** The days whose waist is from the old day log. */
  oldWaistDates: ReadonlySet<string>;
  /** The first day whose waist is from the measuring form, after days that have only the old one. */
  waistMethodChangedOn: string | null;
}

const byDate = (a: { date: string }, b: { date: string }) => (a.date < b.date ? -1 : 1);

/** Everything measured until `today`, per site, for the page of charts. Old waist values stand in the same series. */
export function buildTapeHistory(measurements: readonly BodyMeasurement[], logs: readonly DayLog[], today: string): TapeHistory {
  const measured = measurements.filter(({ date }) => date <= today).sort(byDate);
  const waists = [...waistByDate(measured, logs)].map(([date, waist]) => ({ date, ...waist })).filter(({ date }) => date <= today).sort(byDate);

  const newDays = (site: SiteKey): SiteDay[] =>
    measured.flatMap(({ date, sites }) => {
      const readings = sites[site]?.readingsCm;
      return readings === undefined ? [] : [{ date, cm: meanCm(readings), differenceCm: differenceCm(readings) }];
    });
  const oldWaists = waists.filter((w) => w.isOld);
  const history = (site: SiteKey): SiteHistory => {
    const days = newDays(site);
    if (site === 'waist') days.push(...oldWaists.map(({ date, cm }) => ({ date, cm, differenceCm: null })));
    days.sort(byDate);
    const difference = usualDifference(days);
    return {
      days,
      change: changeSinceFirst(days),
      changeSufficiency: SUFFICIENCY.siteChange(days.length),
      usualDifference: difference,
      usualDifferenceSufficiency: SUFFICIENCY.siteUsualDifference(difference?.days ?? 0),
    };
  };

  return {
    sites: Object.fromEntries(SITE_KEYS.map((site) => [site, history(site)])) as Record<SiteKey, SiteHistory>,
    notes: new Map(measured.flatMap(({ date, note }) => (note === undefined ? [] : [[date, note]]))),
    oldWaistDates: new Set(oldWaists.map((w) => w.date)),
    waistMethodChangedOn: methodChangedOn(waists),
  };
}

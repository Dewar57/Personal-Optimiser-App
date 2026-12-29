// Numbers of tape readings (M3g plan §4.1). They describe what was measured and
// estimate nothing, so they are no `Estimate`, and no change is called real or not.
import type { SiteKey } from '../../types/body.ts';

/** One or two readings of a site on one day, cm. */
export type ReadingsCm = readonly [number] | readonly [number, number];

/** Two readings further apart than this are better taken again, both (register: nutrition.md, "measure again?"). */
export const MEASURE_AGAIN_ABOVE_CM = { torso: 1, limb: 0.5 } as const;

const TORSO: ReadonlySet<SiteKey> = new Set<SiteKey>(['waist', 'chest', 'shoulders']);

/** To 0.01 cm: exact for two readings to 0.1 cm, and without the noise of binary fractions. */
const toHundredths = (cm: number): number => Math.round(cm * 100) / 100;

/** The mean of the readings, cm; of one reading that reading. */
export function meanCm([first, second]: ReadingsCm): number {
  return toHundredths(second === undefined ? first : (first + second) / 2);
}

/** How far the two readings are apart, cm; null with one. */
export function differenceCm([first, second]: ReadingsCm): number | null {
  return second === undefined ? null : toHundredths(Math.abs(first - second));
}

/** The largest difference of two readings at a site that asks nothing, cm. */
export const measureAgainAboveCm = (site: SiteKey): number => MEASURE_AGAIN_ABOVE_CM[TORSO.has(site) ? 'torso' : 'limb'];

/** Whether the app asks to take both readings again. A question only: it never blocks saving. */
export function shouldMeasureAgain(site: SiteKey, readings: ReadingsCm): boolean {
  const difference = differenceCm(readings);
  return difference !== null && difference > measureAgainAboveCm(site);
}

/** What one site was on one measuring day. */
export interface SiteDay {
  date: string;
  /** The mean of the day's readings, cm. */
  cm: number;
  /** How far the two readings were apart, cm; null with one reading. */
  differenceCm: number | null;
}

export interface SiteChange {
  /** The last day minus the first one, cm. */
  cm: number;
  firstDate: string;
  lastDate: string;
}

/** The change of a site since its first measuring day; null before the second one. `days` ascending. */
export function changeSinceFirst(days: readonly SiteDay[]): SiteChange | null {
  const first = days[0];
  const last = days.at(-1);
  if (first === undefined || last === undefined || first === last) return null;
  return { cm: toHundredths(last.cm - first.cm), firstDate: first.date, lastDate: last.date };
}

export interface UsualDifference {
  /** The mean of the days' differences, cm. */
  cm: number;
  /** The days with two readings behind it. */
  days: number;
}

/** How far the two readings of a day are apart on average; null without a day that has two. Shows part of the measuring error, not all of it. */
export function usualDifference(days: readonly SiteDay[]): UsualDifference | null {
  const differences = days.flatMap(({ differenceCm: cm }) => (cm === null ? [] : [cm]));
  if (differences.length === 0) return null;
  return { cm: toHundredths(differences.reduce((sum, cm) => sum + cm, 0) / differences.length), days: differences.length };
}

/** The first day measured with the new method after days with the old one only; null when only one of them was used. `days` ascending. */
export function methodChangedOn(days: readonly { date: string; isOld: boolean }[]): string | null {
  const firstOld = days.findIndex((d) => d.isOld);
  return firstOld === -1 ? null : (days.slice(firstOld).find((d) => !d.isOld)?.date ?? null);
}

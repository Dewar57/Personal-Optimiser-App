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

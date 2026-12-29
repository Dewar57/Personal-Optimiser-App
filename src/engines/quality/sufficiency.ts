// "Enough data?" (M3g plan §4.6): every limit in one object, which answers
// "enough", or what is missing, how many, and how many days are left at the
// earliest. The limits are conventions (docs/evidence/nutrition.md). Limits
// that set only a confidence stay with their engine.
import { fromUtcDays, utcDays } from '../calendar.ts';
import { TDEE_WINDOW_DAYS } from '../energy/tdee-regression-v2/config.ts';
import { tdeeShortages, type TdeeShortage } from '../energy/tdee-regression-v2/estimateEnergy.ts';

/** Too few measuring days at a tape site. */
export interface TapeShortage {
  what: 'measuring-days' | 'days-with-two-readings';
  have: number;
  need: number;
}

export type Shortage = TdeeShortage | TapeShortage;

export interface NotEnough<M extends Shortage = Shortage> {
  status: 'notEnough';
  /** Never empty. */
  missing: readonly [M, ...M[]];
  /** Days from today to `earliestDate`, 0 for today; null where there is no daily rhythm. */
  daysLeft: number | null;
  /** The first day that can have the value, YYYY-MM-DD. */
  earliestDate: string | null;
}

export type Sufficiency<M extends Shortage = Shortage> = { status: 'enough' } | NotEnough<M>;

/** Measuring days of a site from which there is a change since the first one: arithmetic. */
export const SITE_CHANGE_MIN_DAYS = 2;
/** Days with two readings from which their usual difference is shown: a convention. */
export const SITE_USUAL_DIFFERENCE_MIN_DAYS = 3;

export interface TdeeSufficiencyInput {
  /** The current local date, YYYY-MM-DD. */
  today: string;
  /** Days with a weigh-in, in any order. */
  weighInDates: readonly string[];
  /** Days whose food counts by `food-intake-v3`, in any order. */
  intakeDates: readonly string[];
  /** Today is not marked, so its food counts from tomorrow on. */
  isTodaysFoodOpen: boolean;
}

const isNotEmpty = <M>(list: readonly M[]): list is readonly [M, ...M[]] => list.length > 0;

/**
 * The earliest day comes from the engine's own rule, asked for each coming day
 * as if there were a weigh-in and food on every day from today on. The food of
 * a day counts from the next day (`food-intake-v3`), its weigh-in at once. Old
 * entries that leave the window until then are not counted.
 */
function tdee({ today, weighInDates, intakeDates, isTodaysFoodOpen }: TdeeSufficiencyInput): Sufficiency<TdeeShortage> {
  const firstDay = utcDays(today);
  const logged = (dates: readonly string[]) => new Set(dates.map(utcDays).filter((day) => day <= firstDay));
  const weighIns = logged(weighInDates);
  const intakes = logged(intakeDates);
  const shortagesOn = (day: number) => {
    const inWindow = (days: ReadonlySet<number>) => [...days].filter((d) => d > day - TDEE_WINDOW_DAYS).sort((a, b) => a - b);
    return tdeeShortages(inWindow(weighIns), inWindow(intakes), day);
  };

  const missing = shortagesOn(firstDay);
  if (!isNotEmpty(missing)) return { status: 'enough' };
  // After one window of daily entries nothing can be missing, so the loop always finds the day.
  let day = firstDay;
  weighIns.add(day);
  while (shortagesOn(day).length > 0 && day < firstDay + TDEE_WINDOW_DAYS) {
    if (day > firstDay || isTodaysFoodOpen) intakes.add(day);
    day += 1;
    weighIns.add(day);
  }
  return { status: 'notEnough', missing, daysLeft: day - firstDay, earliestDate: fromUtcDays(day) };
}

/** Tape has no daily rhythm, so no day is named. */
function tapeDays(what: TapeShortage['what'], have: number, need: number): Sufficiency<TapeShortage> {
  return have >= need ? { status: 'enough' } : { status: 'notEnough', missing: [{ what, have, need }], daysLeft: null, earliestDate: null };
}

export const SUFFICIENCY = {
  tdee,
  /** Change at a tape site since its first reading. */
  siteChange: (measuringDays: number) => tapeDays('measuring-days', measuringDays, SITE_CHANGE_MIN_DAYS),
  /** Usual difference of two readings at a tape site. */
  siteUsualDifference: (daysWithTwoReadings: number) => tapeDays('days-with-two-readings', daysWithTwoReadings, SITE_USUAL_DIFFERENCE_MIN_DAYS),
} as const;

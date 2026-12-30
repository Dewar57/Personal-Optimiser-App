import { localDate, localTime } from '../parseNumber.ts';

/** The time a new entry of `date` starts with: now on the current day, none on a past one, where now says nothing (M3d Q39). */
export const timeForEntry = (date: string, now: Date, timeZone: string): string | null =>
  localDate(now, timeZone) === date ? localTime(now, timeZone) : null;

import { utcDays, weekStartOf } from '../engines/calendar.ts';

// Dates shown to the user: day first, as Kuba writes them (Kuba, 2026-12-25).
// Storage and engines keep ISO `YYYY-MM-DD` and `HH:mm` (AGENTS *Style*); only
// these functions turn them around, and they never build a `Date`, so no host
// time zone can shift a day.

/** `2026-12-25` → `25.12.2026`. A string that is not an ISO day is returned as it is. */
export function dayText(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  return `${date.slice(8, 10)}.${date.slice(5, 7)}.${date.slice(0, 4)}`;
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2026-12-24` → `Thursday`. */
export function weekdayText(date: string): string {
  return WEEKDAYS[utcDays(date) - utcDays(weekStartOf(date))] ?? '';
}

/** The day in the header of Today and Food, and of the last such meal on Add food, and only there: `Sat 26 Dec`, with the year when it is not this year. */
export function headerDayText(date: string, today: string): string {
  const year = date.slice(0, 4);
  const day = `${weekdayText(date).slice(0, 3)} ${String(Number(date.slice(8)))} ${MONTHS[Number(date.slice(5, 7)) - 1] ?? ''}`;
  return year === today.slice(0, 4) ? day : `${day} ${year}`;
}

/** Turns every ISO day inside a text around, for texts the engines write. */
export function daysInText(text: string): string {
  return text.replace(/\b\d{4}-\d{2}-\d{2}\b/g, dayText);
}

/** `25.12.2026 18:00`, or just the day when there is no time. */
export function dayTimeText(date: string, time?: string | null): string {
  return time == null || time === '' ? dayText(date) : `${dayText(date)} ${time}`;
}

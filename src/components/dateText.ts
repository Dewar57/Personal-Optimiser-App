// Dates shown to the user: day first, as Kuba writes them (Kuba, 2026-12-25).
// Storage and engines keep ISO `YYYY-MM-DD` and `HH:mm` (AGENTS *Style*); only
// these functions turn them around, and they never build a `Date`, so no host
// time zone can shift a day.

/** `2026-12-25` → `25.12.2026`. A string that is not an ISO day is returned as it is. */
export function dayText(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  return `${date.slice(8, 10)}.${date.slice(5, 7)}.${date.slice(0, 4)}`;
}

/** Turns every ISO day inside a text around, for texts the engines write. */
export function daysInText(text: string): string {
  return text.replace(/\b\d{4}-\d{2}-\d{2}\b/g, dayText);
}

/** `25.12.2026 18:00`, or just the day when there is no time. */
export function dayTimeText(date: string, time?: string | null): string {
  return time == null || time === '' ? dayText(date) : `${dayText(date)} ${time}`;
}

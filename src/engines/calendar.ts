// Calendar arithmetic on ISO `YYYY-MM-DD` day strings. Days are counted in
// UTC so the host time zone never matters (AGENTS.md, Style).

const DAY_MS = 86_400_000;

/** Days since 1970-01-01 for a `YYYY-MM-DD` string. */
export function utcDays(date: string): number {
  return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / DAY_MS;
}

/** Inverse of `utcDays`. */
export function fromUtcDays(days: number): string {
  return new Date(days * DAY_MS).toISOString().slice(0, 10);
}

/** `date` shifted by `days` (may be negative). */
export function addDays(date: string, days: number): string {
  return fromUtcDays(utcDays(date) + days);
}

/** Monday of the calendar week containing `date` (weeks run Monday to Sunday). */
export function weekStartOf(date: string): string {
  const days = utcDays(date);
  const weekday = (new Date(days * DAY_MS).getUTCDay() + 6) % 7; // Monday = 0
  return fromUtcDays(days - weekday);
}

/** Parses user input like "80,4" or "80.4"; '' → null; anything else → 'invalid'. */
export function parseDecimal(input: string): number | null | 'invalid' {
  const s = input.trim().replace(/\s/g, '');
  if (s === '') return null;
  const normalized = s.replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : 'invalid';
}

/** Local calendar date `YYYY-MM-DD` of an instant in an IANA zone. */
export function localDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Local clock time `HH:mm` of an instant in an IANA zone. */
export function localTime(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const get = (type: string): string => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('hour')}:${get('minute')}`;
}

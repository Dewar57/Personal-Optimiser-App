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

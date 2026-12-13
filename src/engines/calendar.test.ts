import { describe, expect, it } from 'vitest';
import { addDays, fromUtcDays, utcDays, weekStartOf } from './calendar.ts';

describe('calendar', () => {
  it('round-trips day numbers', () => {
    expect(fromUtcDays(utcDays('2026-12-13'))).toBe('2026-12-13');
    expect(utcDays('1970-01-02')).toBe(1);
  });

  it('adds days across month, year and leap-day ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(addDays('2026-12-13', -28)).toBe('2026-11-15');
  });

  it('weeks start on Monday', () => {
    expect(weekStartOf('2026-12-13')).toBe('2026-12-07'); // Sunday
    expect(weekStartOf('2026-12-07')).toBe('2026-12-07'); // Monday
    expect(weekStartOf('2027-01-01')).toBe('2026-12-28'); // Friday
  });
});

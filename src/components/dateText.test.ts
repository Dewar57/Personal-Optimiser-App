import { describe, expect, it } from 'vitest';

import { daysInText, dayText, dayTimeText } from './dateText.ts';

describe('dayText', () => {
  it('turns an ISO day around, keeping the leading zeros', () => {
    expect(dayText('2026-12-25')).toBe('25.12.2026');
    expect(dayText('2026-01-05')).toBe('05.01.2026');
  });

  it('returns anything that is not an ISO day unchanged', () => {
    expect(dayText('')).toBe('');
    expect(dayText('not a date')).toBe('not a date');
  });
});

describe('dayTimeText', () => {
  it('adds the time when there is one', () => {
    expect(dayTimeText('2026-12-25', '18:00')).toBe('25.12.2026 18:00');
  });

  it('leaves the day alone when the time is missing', () => {
    expect(dayTimeText('2026-12-25')).toBe('25.12.2026');
    expect(dayTimeText('2026-12-25', null)).toBe('25.12.2026');
    expect(dayTimeText('2026-12-25', '')).toBe('25.12.2026');
  });
});

it('daysInText turns every ISO day in a sentence around', () => {
  expect(daysInText('From 2026-12-01 to 2026-12-25; 7700 kcal/kg.')).toBe('From 01.12.2026 to 25.12.2026; 7700 kcal/kg.');
});

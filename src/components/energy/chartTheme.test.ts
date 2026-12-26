import { describe, expect, it } from 'vitest';

import { tickDate, TOOLTIP_PROPS } from './chartTheme.ts';

describe('tickDate', () => {
  it('writes an ISO day as day.month., without leading zeros', () => {
    expect(tickDate('2026-12-25')).toBe('25.12.');
    expect(tickDate('2026-01-05')).toBe('5.1.');
  });

  it('does not depend on the host time zone or the clock', () => {
    expect(tickDate('2026-03-29')).toBe('29.3.');
    expect(tickDate('2026-10-25')).toBe('25.10.');
  });
});

it('shows the day of a tooltip day first', () => {
  expect(TOOLTIP_PROPS.labelFormatter('2026-12-25')).toBe('25.12.2026');
});

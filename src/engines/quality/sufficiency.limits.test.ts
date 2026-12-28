import { expect, it, vi } from 'vitest';
import { addDays } from '../calendar.ts';
import { SUFFICIENCY } from './sufficiency.ts';

vi.mock('../energy/tdee-regression-v2/config.ts', async (original) => ({
  ...(await original<typeof import('../energy/tdee-regression-v2/config.ts')>()),
  TDEE_MIN_WEIGH_INS: 17,
}));

it('follows a changed constant of the engine', () => {
  const today = '2026-12-28';
  const dates = Array.from({ length: 15 }, (_, i) => addDays(today, -i));
  expect(SUFFICIENCY.tdee({ today, weighInDates: dates, intakeDates: dates, isTodaysFoodOpen: false })).toEqual({
    status: 'notEnough',
    missing: [{ what: 'weigh-ins', have: 15, need: 17 }],
    daysLeft: 2,
    earliestDate: '2026-12-30',
  });
});

import { describe, expect, it } from 'vitest';
import type { Reading } from '../../types/quality.ts';
import { MISSING } from '../../types/quality.ts';
import { addDays } from '../calendar.ts';
import * as limits from '../energy/tdee-regression-v2/config.ts';
import { estimateEnergyRegressionV2 } from '../energy/tdee-regression-v2/estimateEnergy.ts';
import { SITE_CHANGE_MIN_DAYS, SITE_USUAL_DIFFERENCE_MIN_DAYS, SUFFICIENCY, type TdeeSufficiencyInput } from './sufficiency.ts';

const TODAY = '2026-12-28';
const ago = (days: number) => addDays(TODAY, -days);
/** `count` days in a row, the last of them `last` days ago. */
const daily = (count: number, last = 0) => Array.from({ length: count }, (_, i) => ago(last + i));

const { TDEE_MIN_WEIGH_INS, TDEE_MIN_LOGGED_INTAKES, TDEE_MIN_SPAN_DAYS, TDEE_MAX_AGE_DAYS, TDEE_WINDOW_DAYS } = limits;

/** Enough of everything, up to yesterday; each test takes something away. */
const ENOUGH: TdeeSufficiencyInput = {
  today: TODAY,
  weighInDates: daily(20, 1),
  intakeDates: daily(20, 1),
  isTodaysFoodOpen: true,
};
const tdee = (change: Partial<TdeeSufficiencyInput>) => SUFFICIENCY.tdee({ ...ENOUGH, ...change });
/** `count` weigh-ins with a wide enough span: one long ago, the rest in a row. */
const weighIns = (count: number, last: number) => [ago(25), ...daily(count - 1, last)];

describe('SUFFICIENCY.tdee', () => {
  it('needs the weigh-ins of the engine: one below, at and above', () => {
    const need = TDEE_MIN_WEIGH_INS;
    expect(tdee({ weighInDates: weighIns(need - 1, 0) })).toEqual({
      status: 'notEnough',
      missing: [{ what: 'weigh-ins', have: need - 1, need }],
      daysLeft: 1,
      earliestDate: '2026-12-29',
    });
    expect(tdee({ weighInDates: weighIns(need, 0) })).toEqual({ status: 'enough' });
    expect(tdee({ weighInDates: weighIns(need + 1, 0) })).toEqual({ status: 'enough' });
  });

  it('counts a weigh-in of today that is still to come', () => {
    const have = TDEE_MIN_WEIGH_INS - 3;
    expect(tdee({ weighInDates: weighIns(have, 1) })).toMatchObject({ daysLeft: 2, earliestDate: '2026-12-30' });
    expect(tdee({ weighInDates: weighIns(have, 0) })).toMatchObject({ daysLeft: 3, earliestDate: '2026-12-31' });
    expect(tdee({ weighInDates: weighIns(TDEE_MIN_WEIGH_INS - 1, 1) })).toMatchObject({ daysLeft: 0, earliestDate: TODAY });
  });

  it('needs the days with food of the engine: one below, at and above', () => {
    const need = TDEE_MIN_LOGGED_INTAKES;
    expect(tdee({ intakeDates: daily(need - 1, 1) })).toMatchObject({
      missing: [{ what: 'logged-intakes', have: need - 1, need }],
    });
    expect(tdee({ intakeDates: daily(need, 1) })).toEqual({ status: 'enough' });
    expect(tdee({ intakeDates: daily(need + 1, 1) })).toEqual({ status: 'enough' });
  });

  it('counts the food of today from tomorrow, today when it is marked complete, and never when it is marked incomplete', () => {
    const intakeDates = daily(TDEE_MIN_LOGGED_INTAKES - 1, 1);
    expect(tdee({ intakeDates })).toMatchObject({ daysLeft: 1 });
    expect(tdee({ intakeDates: [TODAY, ...intakeDates], isTodaysFoodOpen: false })).toEqual({ status: 'enough' });
    expect(tdee({ intakeDates, isTodaysFoodOpen: false })).toMatchObject({ daysLeft: 2 });
  });

  it('needs the days between the weigh-ins of the engine: one below, at and above', () => {
    const need = TDEE_MIN_SPAN_DAYS;
    const missing = [{ what: 'days-between-weigh-ins', have: need - 1, need }];
    expect(tdee({ weighInDates: daily(need) })).toMatchObject({ missing, daysLeft: 1 });
    expect(tdee({ weighInDates: daily(need, 1) })).toMatchObject({ missing, daysLeft: 0 });
    expect(tdee({ weighInDates: daily(need + 1) })).toEqual({ status: 'enough' });
    expect(tdee({ weighInDates: daily(need + 2) })).toEqual({ status: 'enough' });
  });

  it('has the age limit of the engine: one below, at and above', () => {
    const max = TDEE_MAX_AGE_DAYS;
    for (const age of [max - 1, max]) {
      expect(tdee({ weighInDates: daily(20, age), intakeDates: daily(20, age) })).toEqual({ status: 'enough' });
    }
    // A weigh-in counts at once, food from the next day.
    expect(tdee({ weighInDates: daily(20, max + 1) })).toMatchObject({
      missing: [{ what: 'last-weigh-in', ageDays: max + 1, maxAgeDays: max }],
      daysLeft: 0,
    });
    expect(tdee({ intakeDates: daily(20, max + 1) })).toMatchObject({
      missing: [{ what: 'last-logged-intake', ageDays: max + 1, maxAgeDays: max }],
      daysLeft: 1,
    });
  });

  it('starts from nothing: the days between the weigh-ins take longest', () => {
    const answer = tdee({ weighInDates: [], intakeDates: [] });
    expect(answer).toMatchObject({ daysLeft: TDEE_MIN_SPAN_DAYS });
    expect(answer.status === 'notEnough' && answer.missing.map((m) => m.what)).toEqual([
      'weigh-ins',
      'logged-intakes',
      'days-between-weigh-ins',
    ]);
  });

  it('does not count old entries that leave the window before the day', () => {
    const almostOut = daily(5, TDEE_WINDOW_DAYS - 5);
    // Five more would be enough today, but the old ones are gone by then.
    expect(tdee({ weighInDates: almostOut, intakeDates: almostOut })).toMatchObject({ daysLeft: TDEE_MIN_SPAN_DAYS });
  });

  it('leaves out later days, and takes the days in any order', () => {
    const later = [addDays(TODAY, 1), addDays(TODAY, 2)];
    const few = daily(4, 1);
    expect(tdee({ weighInDates: [...later, ...few], intakeDates: [...few].reverse() })).toEqual(
      tdee({ weighInDates: few, intakeDates: few }),
    );
  });

  it('names the first day on which the engine gives a TDEE, when everything is logged until then', () => {
    const value = (n: number): Reading<number> => ({ value: n, quality: 'measured', source: 'manual' });
    const cases = [
      { weighInDates: [], intakeDates: [] },
      { weighInDates: daily(4), intakeDates: daily(2, 1) },
      { weighInDates: daily(12, 16), intakeDates: daily(3, 30) },
      { weighInDates: daily(6, 34), intakeDates: daily(9, 1) },
      { weighInDates: daily(13, 1), intakeDates: daily(12, 1) },
    ];
    for (const logged of cases) {
      const answer = tdee(logged);
      if (answer.status !== 'notEnough' || answer.daysLeft === null) throw new Error('Expected days left');
      const hasTdeeIn = (days: number) => {
        const today = addDays(TODAY, days);
        const isLogged = (date: string, dates: readonly string[], last: string) => dates.includes(date) || (date >= TODAY && date <= last);
        const all = Array.from({ length: 80 + days }, (_, i) => addDays(today, -i)).map((date) => ({
          date,
          weightKg: isLogged(date, logged.weighInDates, today) ? value(80) : MISSING,
          intakeKcal: isLogged(date, logged.intakeDates, addDays(today, -1)) ? value(2200) : MISSING,
        }));
        return estimateEnergyRegressionV2(all, limits.TDEE_REGRESSION_DEFAULT_CONFIG, today).current !== null;
      };
      expect(hasTdeeIn(answer.daysLeft)).toBe(true);
      for (let days = 0; days < answer.daysLeft; days++) expect(hasTdeeIn(days)).toBe(false);
      expect(answer.earliestDate).toBe(addDays(TODAY, answer.daysLeft));
    }
  });
});

describe('SUFFICIENCY of a tape site', () => {
  it('has a change from 2 measuring days, and names no day', () => {
    expect(SITE_CHANGE_MIN_DAYS).toBe(2);
    expect(SUFFICIENCY.siteChange(1)).toEqual({
      status: 'notEnough',
      missing: [{ what: 'measuring-days', have: 1, need: 2 }],
      daysLeft: null,
      earliestDate: null,
    });
    expect([2, 3].map((n) => SUFFICIENCY.siteChange(n).status)).toEqual(['enough', 'enough']);
  });

  it('has a usual difference from 3 days with two readings, and names no day', () => {
    expect(SITE_USUAL_DIFFERENCE_MIN_DAYS).toBe(3);
    expect(SUFFICIENCY.siteUsualDifference(2)).toEqual({
      status: 'notEnough',
      missing: [{ what: 'days-with-two-readings', have: 2, need: 3 }],
      daysLeft: null,
      earliestDate: null,
    });
    expect([3, 4].map((n) => SUFFICIENCY.siteUsualDifference(n).status)).toEqual(['enough', 'enough']);
  });
});

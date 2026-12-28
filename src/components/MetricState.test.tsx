// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SUFFICIENCY, type NotEnough, type Shortage } from '../engines/quality/sufficiency.ts';
import { metricData } from '../hooks/metricData.ts';
import { MetricState } from './MetricState.tsx';

afterEach(cleanup);

const TDEE_SHORTAGE = { what: 'logged-intakes', have: 3, need: 10 } as const;
const notEnough = (missing: Shortage, daysLeft: number | null, earliestDate: string | null): NotEnough => ({
  status: 'notEnough',
  missing: [missing],
  daysLeft,
  earliestDate,
});
function textOf(state: Parameters<typeof MetricState>[0]['state']): string {
  cleanup();
  return render(<MetricState state={state} />).container.textContent;
}

describe('MetricState', () => {
  it('renders loading, empty and error', () => {
    expect(textOf({ status: 'loading' })).toBe('Loading…');
    expect(textOf({ status: 'empty' })).toBe('Nothing logged yet.');
    render(<MetricState state={{ status: 'error', error: new Error('closed') }} />);
    expect(screen.getByRole('alert').textContent).toBe('Could not read the database: Error: closed');
  });

  it('names what a TDEE lacks and its earliest day', () => {
    expect(textOf(notEnough(TDEE_SHORTAGE, 7, '2027-01-04'))).toBe(
      'Not enough data. The estimate looks at the last 42 days and needs 10 days with food, you have 3.' +
        'At the earliest in 7 days (04.01.2027), if you weigh in and log food every day. ' +
        'The food of a day counts from the next day, or once you mark the day as complete.',
    );
    const weighIns = { what: 'weigh-ins', have: 9, need: 10 } as const;
    expect(textOf(notEnough(weighIns, 1, '2026-12-29'))).toMatch(
      /you have 9\.At the earliest tomorrow \(29\.12\.2026\), if you weigh in and log food every day\.$/,
    );
    expect(textOf(notEnough(weighIns, 0, '2026-12-28'))).toMatch(/you have 9\.At the earliest today, once you have weighed in\.$/);
  });

  it('names the measuring days of a tape site, and no day', () => {
    const lacks = (answer: ReturnType<typeof SUFFICIENCY.siteChange>) => {
      if (answer.status !== 'notEnough') throw new Error('Expected notEnough');
      return textOf(answer);
    };
    expect(lacks(SUFFICIENCY.siteChange(1))).toBe('Not enough data. It needs 1 more measuring day.');
    expect(lacks(SUFFICIENCY.siteChange(0))).toBe('Not enough data. It needs 2 more measuring days.');
    expect(lacks(SUFFICIENCY.siteUsualDifference(2))).toBe('Not enough data. It needs 1 more day with two readings.');
    expect(lacks(SUFFICIENCY.siteUsualDifference(1))).toBe('Not enough data. It needs 2 more days with two readings.');
  });
});

describe('metricData', () => {
  it('is the reason, then empty, then the value', () => {
    const lacking = notEnough(TDEE_SHORTAGE, 7, '2027-01-04');
    expect(metricData(5, lacking)).toBe(lacking);
    expect(metricData(null, { status: 'enough' })).toEqual({ status: 'empty' });
    expect(metricData(0, { status: 'enough' })).toEqual({ status: 'ready', value: 0 });
  });
});

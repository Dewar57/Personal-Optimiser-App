// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { newDay } from '../../storage/dayValues.ts';
import type { BodyMeasurement } from '../../storage/schema/body.ts';
import { freshDb } from '../../test/db.ts';
import type { SiteKey } from '../../types/body.ts';
import { TapePage } from './TapePage.tsx';

const TZ = 'Europe/Prague';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

type Readings = [number] | [number, number];
const measured = (n: number, sites: Partial<Record<SiteKey, Readings>>, note?: string): BodyMeasurement => ({
  date: `2026-12-${String(n).padStart(2, '0')}`,
  timeZone: TZ,
  ...(note === undefined ? {} : { note }),
  sites: Object.fromEntries(Object.entries(sites).map(([site, readingsCm]) => [site, { readingsCm, quality: 'measured', source: 'manual' }])),
  schemaVersion: 1,
});

async function setup(days: BodyMeasurement[], oldWaists: Record<string, number> = {}) {
  const db = freshDb();
  await db.bodyMeasurements.bulkPut(days);
  await db.dayLogs.bulkPut(Object.entries(oldWaists).map(([date, value]) => ({ ...newDay(date, TZ), waistCm: { value, quality: 'measured' as const, source: 'manual' as const } })));
  render(<TapePage db={db} now={new Date('2026-12-28T07:00:00Z')} timeZone={TZ} />);
  await screen.findByText(/^Nothing logged yet|^A tape reading/);
  return userEvent.setup();
}

const place = (name: string) => screen.getByRole('group', { name });
/** The text beside the two numbers, one entry per side. */
const numbers = (name: string) => [...place(name).querySelectorAll('dt, dd')].map((e) => e.textContent.trim());
const CHANGE = 'Change since the first reading';
const DIFFERENCE = 'Two readings of a day differ on average by';
const PART = 'This difference is only part of the measuring error.';

describe('the tape history', () => {
  it('says that nothing is logged, without charts and without a list of places', async () => {
    await setup([]);
    expect(screen.queryByRole('figure')).toBeNull();
    expect(screen.queryByText(/^Not measured yet/)).toBeNull();
  });

  it('shows a change from the second measuring day on', async () => {
    await setup([measured(1, { waist: [85] })]);
    expect(numbers('Waist').slice(0, 2)).toEqual([CHANGE, 'Not enough data. It needs 1 more measuring day.']);
    cleanup();
    await setup([measured(1, { waist: [85] }), measured(8, { waist: [84.3, 84.4] })]);
    expect(numbers('Waist').slice(0, 2)).toEqual([CHANGE, '−0.65 cm 01.12.2026 to 08.12.2026']);
    cleanup();
    await setup([measured(1, { waist: [85] }), measured(8, { waist: [84] }), measured(15, { waist: [86] })]);
    expect(numbers('Waist').slice(0, 2)).toEqual([CHANGE, '+1.00 cm 01.12.2026 to 15.12.2026']);
  });

  it('shows the usual difference from the third day with two readings on, and that it is only part of the error', async () => {
    const two = [measured(1, { waist: [85, 85.2] }), measured(8, { waist: [84, 84.6] }), measured(9, { waist: [84] })];
    await setup(two);
    expect(numbers('Waist').slice(2)).toEqual([DIFFERENCE, 'Not enough data. It needs 1 more day with two readings.']);
    expect(screen.queryByText(PART)).toBeNull();
    cleanup();
    const three = [...two, measured(15, { waist: [84, 84.1] })];
    await setup(three);
    expect(numbers('Waist').slice(2)).toEqual([DIFFERENCE, '0.30 cm from 3 days with two readings']);
    expect(screen.getByText(PART)).toBeTruthy();
    cleanup();
    await setup([...three, measured(22, { waist: [84, 84.7] })]);
    expect(numbers('Waist').slice(2)).toEqual([DIFFERENCE, '0.40 cm from 4 days with two readings']);
  });

  it('has the other places folded in their groups, left and right with their own numbers, and names those never measured', async () => {
    const user = await setup([
      measured(1, { waist: [85], upperArmLeft: [35], upperArmFlexedRight: [38] }),
      measured(20, { upperArmLeft: [35.5], upperArmRight: [36] }),
    ]);
    expect(screen.getByText('Not measured yet: chest, shoulders, forearm, thigh, calf')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^(Torso|Legs)/ })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Upper arm, relaxed' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Arms 2 of 3' }));
    expect(screen.getAllByRole('group', { name: /./ }).map((g) => g.getAttribute('aria-label'))).toEqual(['Waist', 'Upper arm, relaxed', 'Upper arm, flexed']);
    expect(screen.getAllByRole('figure')).toHaveLength(3);
    expect(numbers('Upper arm, relaxed').slice(0, 3)).toEqual([
      CHANGE,
      'Left+0.50 cm 01.12.2026 to 20.12.2026',
      'RightNot enough data. It needs 1 more measuring day.',
    ]);
    expect(numbers('Upper arm, flexed').slice(0, 2)).toEqual([CHANGE, 'LeftNothing logged yet.']);
  });

  it('has the old waist values in the same table, and says where the method changed', async () => {
    await setup([measured(10, { waist: [84] }, 'new tape')], { '2026-12-01': 86, '2026-12-10': 90 });
    expect(screen.getByText(/^Dashed line: since 10\.12\.2026 the waist is measured with the form/)).toBeTruthy();
    expect(numbers('Waist')[1]).toBe('−2.00 cm 01.12.2026 to 10.12.2026');
    const rows = within(screen.getByRole('table', { name: 'Waist, measured days', hidden: true })).getAllByRole('row', { hidden: true });
    expect(rows.map((r) => [...r.children].map((c) => c.textContent))).toEqual([
      ['Day', 'Mean (cm)', 'Note'],
      ['10.12.2026', '84', 'new tape'],
      ['01.12.2026', '86 old entry', ''],
    ]);
  });

  it('opens the day of a row in the form, from anywhere on the row', async () => {
    const user = await setup([measured(10, { waist: [84] }, 'new tape')]);
    await user.click(screen.getByText('Show as table'));
    expect(screen.getByRole('link', { name: '10.12.2026' }).getAttribute('href')).toBe('#/body/measure?day=2026-12-10');
    await user.click(screen.getByText('new tape'));
    expect(window.location.hash).toBe('#/body/measure?day=2026-12-10');
  });
});

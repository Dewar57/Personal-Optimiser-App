// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { buildEnergyView } from '../../adapters/energy-view.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { loadGolden } from '../../test/golden.ts';
import { MISSING } from '../../types/quality.ts';
import { TargetsCard } from './TargetsCard.tsx';
import { TdeeHeadline } from './TdeeHeadline.tsx';
import { WeeklyTable } from './WeeklyTable.tsx';

afterEach(cleanup);

const scenario = loadGolden().processEWMA['deficit_half_kg_week']?.input ?? [];
const logs: DayLog[] = scenario.map((r) => ({
  date: r.date,
  timeZone: 'Europe/Prague',
  weightKg: { value: r.wt, quality: 'measured', source: 'manual' },
  intakeKcal: r.cal ? { value: r.cal, quality: 'estimated', source: 'manual' } : MISSING,
  isTrainingDay: r.training ?? null,
  schemaVersion: 1,
}));
const today = logs.at(-1)?.date ?? '';
const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, today);

describe('TdeeHeadline', () => {
  it('shows the estimate with confidence and basis, and says there is no range', () => {
    render(<TdeeHeadline tdee={view.current} records={view.series.length} />);
    expect(screen.getByText(/confidence: moderate/)).toBeTruthy();
    expect(screen.getByText(/56 records/)).toBeTruthy();
    expect(screen.getByText(/point estimate/)).toBeTruthy();
  });

  it('explains when there is not enough data', () => {
    render(<TdeeHeadline tdee={null} records={3} />);
    expect(screen.getByText(/needs 8 weigh-in records; you have 3/)).toBeTruthy();
  });
});

describe('TargetsCard', () => {
  const props = {
    tdee: view.current,
    target: view.target,
    nutrition: view.nutrition,
    goalOffsetKcal: -550,
    todayIsTrainingDay: true,
  };

  it('lists every target with its evidence level', () => {
    render(<TargetsCard {...props} />);
    for (const name of ['Protein', 'Fat', 'Carbohydrate', 'Fibre', 'Water']) {
      const row = screen.getByRole('row', { name: new RegExp(name) });
      expect(within(row).getAllByRole('cell')[1]?.textContent).toMatch(/^(high|moderate|low|unknown)$/);
    }
    expect(screen.getByText(/goal offset of \u2212550 kcal/)).toBeTruthy();
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('words the calorie floor warning and the unset training flag', () => {
    render(
      <TargetsCard
        {...props}
        target={{ targetKcal: 1500, warning: { code: 'cal-floor-applied', floorKcal: 1500 } }}
        todayIsTrainingDay={null}
      />,
    );
    expect(screen.getByText(/Raised to the 1,500 kcal minimum/)).toBeTruthy();
    expect(screen.getByText(/rest-day fat minimum is used/)).toBeTruthy();
  });

  it('waits for a TDEE', () => {
    render(<TargetsCard {...props} tdee={null} target={null} nutrition={null} />);
    expect(screen.getByText(/once there is a TDEE estimate/)).toBeTruthy();
  });
});

describe('WeeklyTable', () => {
  it('lists the newest week first, with logged days over elapsed days', () => {
    render(<WeeklyTable weeks={view.weeks} />);
    const rows = screen.getAllByRole('row').slice(1);
    const newest = view.weeks.at(-1);
    expect(newest).toBeDefined();
    if (!newest) return;
    expect(within(rows[0] as HTMLElement).getByRole('rowheader').textContent).toBe(newest.weekStart);
    expect(rows[0]?.textContent).toContain(
      `${newest.weightDays}/${newest.daysElapsed} · ${newest.intakeDays}/${newest.daysElapsed}`,
    );
  });

  it('folds weeks past the eighth into a collapsed section', () => {
    const base = view.weeks[0];
    if (!base) throw new Error('scenario has no weeks');
    const tenWeeks = Array.from({ length: 10 }, (_, i) => ({ ...base, weekStart: `2026-01-${10 + i}`, weekEnd: `2026-01-${10 + i}` }));
    render(<WeeklyTable weeks={tenWeeks} />);
    expect(screen.getByText('Older weeks (2)')).toBeTruthy();
  });
});

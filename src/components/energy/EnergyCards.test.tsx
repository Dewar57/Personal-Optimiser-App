// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { buildEnergyView } from '../../adapters/energy-view.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { NO_FOOD } from '../../test/foodFixtures.ts';
import { loadGolden } from '../../test/golden.ts';
import { MISSING, type Reading } from '../../types/quality.ts';
import { dayText } from '../dateText.ts';
import { QualityPanel } from './QualityPanel.tsx';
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
const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], today, NO_FOOD, []);

describe('TdeeHeadline', () => {
  it('shows the estimate with confidence and evidence, says there is no range, and has the basis behind ⓘ', async () => {
    render(<TdeeHeadline tdee={view.current} records={view.series.length} />);
    expect(screen.getByText(/^point estimate, no range · confidence moderate/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Evidence low' })).toBeTruthy();
    expect(screen.queryByText(/56 records/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'About Estimated TDEE' }));
    expect(screen.getByText(/56 records/)).toBeTruthy();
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
    trainingDay: { value: true, quality: 'measured', source: 'workout-log' } as Reading<boolean>,
  };

  it('lists every target with its evidence level and confidence', () => {
    render(<TargetsCard {...props} />);
    const levels = (name: string) => {
      const row = screen.getByRole('listitem', { name });
      const mark = within(row).getByRole('button').getAttribute('aria-label');
      return [mark?.replace(`: ${name}`, ''), /confidence (\w+)/.exec(row.textContent)?.[1]];
    };
    // Evidence from the register; confidence: weight-based from the latest
    // weigh-in (today, so moderate), calorie-based from the TDEE (moderate here).
    expect(levels('Protein')).toEqual(['Evidence moderate', 'moderate']);
    expect(levels('Fat')).toEqual(['Evidence low', 'moderate']);
    expect(levels('Carbohydrate')).toEqual(['Evidence unknown', view.current?.confidence]);
    expect(levels('Fibre')).toEqual(['Evidence moderate', view.current?.confidence]);
    expect(levels('Water')).toEqual(['Evidence low', 'moderate']);
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('shows the kcal target with its own confidence and evidence, and its basis behind ⓘ', async () => {
    render(<TargetsCard {...props} />);
    expect(screen.getByText(/^point estimate, no range · confidence moderate/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Evidence low' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: "About Today's targets" }));
    expect(screen.getByText(/from the TDEE estimate \([\d,]+ kcal\) and a goal offset of \u2212550 kcal/)).toBeTruthy();
    expect(screen.getByText(/treat it as a point estimate/)).toBeTruthy();
  });

  it('says next to each shown range that it is a recommended band', () => {
    render(<TargetsCard {...props} />);
    const target = (name: string) =>
      screen.getByRole('listitem', { name }).textContent.trim();
    expect(target('Protein')).toMatch(/^Protein recommended band, not an uncertainty · confidence \w+ \d+–\d+ g$/);
    expect(target('Water')).toMatch(/^Water recommended band, not an uncertainty · confidence \w+ [\d.]+–[\d.]+ L$/);
    // Fibre has no range, so no phrase.
    expect(target('Fibre')).toMatch(/^Fibre confidence \w+ \d+ g$/);
  });

  it('words the calorie floor warning and a day type that is not known', async () => {
    const floorTarget = buildEnergyView(logs, { ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -1500 }, [], today, NO_FOOD, []).target;
    render(
      <TargetsCard
        {...props}
        target={floorTarget}
        trainingDay={MISSING}
      />,
    );
    expect(screen.getByText(/Raised to the 1,500 kcal app floor \(convention\)/)).toBeTruthy();
    expect(screen.getByText(/Not known yet if today is a training day: .*rest-day fat value is used/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Evidence unknown' }));
    expect(screen.getByText(/the floor is an app convention/)).toBeTruthy();
  });

  it('says when the day counts as rest only by assumption', () => {
    render(<TargetsCard {...props} trainingDay={{ value: false, quality: 'assumed', source: 'default' }} />);
    expect(screen.getByRole('note').textContent).toMatch(/Counted as a rest day \(assumed\)/);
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
    expect(within(rows[0] as HTMLElement).getByRole('rowheader').textContent).toBe(dayText(newest.weekStart));
    expect(screen.getAllByRole('columnheader', { name: 'TDEE evidence' }).length).toBeGreaterThan(0);
    if (newest.avgTdee) {
      const cells = within(rows[0] as HTMLElement).getAllByRole('cell').map((c) => c.textContent);
      expect(cells).toContain(newest.avgTdee.evidence);
    }
    expect(rows[0]?.textContent).toContain(
      `${newest.weightDays}/${newest.daysElapsed} · ${newest.intakeDays}/${newest.daysElapsed}`,
    );
  });

  it('says that unmarked past days count as assumed rest days', async () => {
    render(<WeeklyTable weeks={view.weeks} />);
    await userEvent.click(screen.getByRole('button', { name: 'About Weekly summary' }));
    expect(screen.getByText(/without a workout or a mark counts as a rest day \(assumed\)/)).toBeTruthy();
  });

  it('folds weeks past the eighth into a collapsed section', () => {
    const base = view.weeks[0];
    if (!base) throw new Error('scenario has no weeks');
    const tenWeeks = Array.from({ length: 10 }, (_, i) => ({ ...base, weekStart: `2026-01-${10 + i}`, weekEnd: `2026-01-${10 + i}` }));
    render(<WeeklyTable weeks={tenWeeks} />);
    expect(screen.getByText('Older weeks (2)')).toBeTruthy();
  });
});

describe('QualityPanel', () => {
  it('reports 28-day coverage, the TDEE confidence reason and default settings', () => {
    render(<QualityPanel view={view} />);
    expect(screen.getByText(/Weight logged on 28 of 28 days \(28 measured\)/)).toBeTruthy();
    expect(screen.getByText(/0 filled in by the engine/)).toBeTruthy();
    expect(screen.getByText(/moderate: 56 records \(moderate from 28\)/)).toBeTruthy();
    expect(screen.getByText('Energy settings: defaults.')).toBeTruthy();
  });

  it('flags custom settings and days left out for lack of weight', () => {
    const custom = buildEnergyView(
      [...logs, { ...logs[0], date: '2099-01-01', weightKg: MISSING } as DayLog],
      { ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { calFloor: 1600 } }, [],
      '2099-01-01',
      NO_FOOD,
      [],
    );
    render(<QualityPanel view={custom} />);
    expect(screen.getByText('Custom energy settings')).toBeTruthy();
    expect(screen.getByText(/1 logged day has no weight/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Review in Settings → Advanced' }).getAttribute('href')).toBe('#/settings/advanced');
  });

  it('says why confidence is low', () => {
    const early = buildEnergyView(logs.slice(0, 10), DEFAULT_ENERGY_SETTINGS, [], logs[9]?.date ?? '', NO_FOOD, []);
    render(<QualityPanel view={early} />);
    expect(screen.getByText(/low: 10 records, under the 28 needed for moderate/)).toBeTruthy();
  });
});

import { describe, expect, it } from 'vitest';
import { buildEnergyView } from '../../adapters/energy-view.ts';
import { addDays } from '../../engines/calendar.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { NO_FOOD } from '../../test/foodFixtures.ts';
import { loadGolden } from '../../test/golden.ts';
import { MISSING } from '../../types/quality.ts';
import {
  calendarDays,
  intakeRows,
  intakeSummary,
  kcalTicks,
  kgTicks,
  rangeStart,
  weightRows,
  weightSummary,
  type IntakeRow,
  type WeightRow,
} from './chartData.ts';

const input = loadGolden().processEWMA['missing_calorie_run']?.input ?? [];
const logs: DayLog[] = input
  .filter((_, i) => i !== 10) // one day without any log
  .map((r) => ({
    date: r.date,
    timeZone: 'Europe/Prague',
    weightKg: { value: r.wt, quality: 'measured', source: 'manual' },
    intakeKcal: r.cal ? { value: r.cal, quality: 'estimated', source: 'manual' } : MISSING,
    isTrainingDay: r.training ?? null,
    schemaVersion: 1,
  }));
const first = logs[0]?.date ?? '';
const today = logs.at(-1)?.date ?? '';
const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], today, NO_FOOD, []);

describe('chart data', () => {
  it('has one row per calendar day, with gaps where nothing was logged', () => {
    const rows = weightRows(view, first, today);
    expect(rows).toHaveLength(calendarDays(first, today).length);
    expect(rows[10]).toEqual({ date: input[10]?.date, rawKg: null, trendKg: null });
  });

  it('has logged intake only, and a TDEE on days without an entry too', () => {
    const rows = intakeRows(view, first, today);
    expect(rows.filter((r) => r.loggedKcal === null)).toHaveLength(7);
    const noEntry = rows[10];
    expect(noEntry).toMatchObject({ date: input[10]?.date, loggedKcal: null });
    const later = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], addDays(today, 2), NO_FOOD, []);
    expect(intakeRows(later, first, addDays(today, 2)).at(-1)).toMatchObject({ loggedKcal: null, tdeeEvidence: 'low' });
  });

  it('draws the intake of a day without a weigh-in', () => {
    const noWeight = logs.map((l) => (l.date === today ? { ...l, weightKg: MISSING } : l));
    const v = buildEnergyView(noWeight, DEFAULT_ENERGY_SETTINGS, [], today, NO_FOOD, []);
    expect(intakeRows(v, first, today).at(-1)?.loggedKcal).toBe(input.at(-1)?.cal);
    expect(weightRows(v, first, today).at(-1)).toEqual({ date: today, rawKg: null, trendKg: null });
  });

  it('draws TDEE dashed while low and joins it to the solid line at the switch', () => {
    const rows = intakeRows(view, first, today);
    const firstModerate = rows.findIndex((r) => r.tdeeModerate !== null);
    expect(firstModerate).toBeGreaterThan(0);
    expect(rows[firstModerate]?.tdeeLow).toBe(rows[firstModerate]?.tdeeModerate);
    expect(rows.slice(firstModerate + 1).every((r) => r.tdeeLow === null)).toBe(true);
    expect(rows.filter((r) => r.tdeeLow !== null || r.tdeeModerate !== null).every((r) => r.tdeeEvidence !== null)).toBe(true);
  });

  it('joins the lines at every switch, so that no moderate day between low ones is lost', () => {
    const levels = ['low', 'moderate', 'low', 'moderate', 'moderate', 'moderate', 'low', null, 'moderate'] as const;
    const series = levels.map((confidence, i) => ({
      date: addDays('2026-12-01', i),
      trendWeightKg: 80,
      weighIns: 20,
      loggedIntakes: 20,
      missing: [],
      tdee:
        confidence === null
          ? null
          : { value: 2500 + i, quality: 'estimated' as const, evidence: 'low' as const, confidence, algorithmVersion: 'test', basis: 'test' },
    }));
    const rows = intakeRows({ ...view, series }, '2026-12-01', '2026-12-09');
    const days = (key: 'tdeeLow' | 'tdeeModerate') => rows.flatMap((r, i) => (r[key] === null ? [] : [i]));
    expect(days('tdeeLow')).toEqual([0, 1, 2, 3, 5, 6]);
    expect(days('tdeeModerate')).toEqual([1, 3, 4, 5, 8]);
  });

  it('clamps the range start to the first log', () => {
    expect(rangeStart('2026-02-15', 56, '2026-01-05')).toBe('2026-01-05');
    expect(rangeStart('2026-03-31', 7, '2026-01-05')).toBe('2026-03-25');
    expect(rangeStart('2026-03-31', 'all', '2026-01-05')).toBe('2026-01-05');
  });

  it('writes text summaries', () => {
    expect(weightSummary(weightRows(view, first, today))).toMatch(/^Trend \d+\.\d kg on .*kg vs\..* 41 of 42 days weighed\.$/);
    expect(intakeSummary(intakeRows(view, first, today))).toBe('35 of 42 days with logged intake.');
    expect(weightSummary([])).toBe('No weigh-ins in this range.');
  });
});

describe('axis ticks', () => {
  const w = (rawKg: number | null, trendKg: number | null): WeightRow => ({ date: '2026-12-01', rawKg, trendKg });
  const k = (loggedKcal: number | null, tdee: number | null): IntakeRow => ({
    date: '2026-12-01',
    loggedKcal,
    tdeeLow: null,
    tdeeModerate: tdee,
    tdeeEvidence: tdee === null ? null : 'low',
  });

  it('puts weight ticks on whole kilograms around the data', () => {
    expect(kgTicks([w(78.9, 80.2), w(null, 84.1)])).toEqual({ domain: [78, 85], ticks: [78, 79, 80, 81, 82, 83, 84, 85] });
  });

  it('widens weight steps to 2 kg for a wide span', () => {
    expect(kgTicks([w(70.5, null), w(79.5, null)]).ticks).toEqual([70, 72, 74, 76, 78, 80]);
  });

  it('starts kcal ticks at zero in 500 kcal steps', () => {
    expect(kcalTicks([k(2068, 2755), k(null, 2980)])).toEqual({ domain: [0, 3000], ticks: [0, 500, 1000, 1500, 2000, 2500, 3000] });
  });

  it('uses 1000 kcal steps above 4000 kcal', () => {
    expect(kcalTicks([k(4300, null)]).ticks).toEqual([0, 1000, 2000, 3000, 4000, 5000]);
  });

  it('handles empty rows', () => {
    expect(kcalTicks([]).ticks).toEqual([0, 500]);
    expect(kgTicks([]).ticks).toEqual([0, 1]);
  });
});

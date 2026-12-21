import { describe, expect, it } from 'vitest';
import { LEGACY_DEFAULT_CONFIG } from '../engines/energy/legacy-ewma-v0/config.ts';
import { estimateEnergyLegacyV0 } from '../engines/energy/legacy-ewma-v0/estimateEnergy.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../storage/schema/settings.ts';
import { loadGolden } from '../test/golden.ts';
import { MISSING } from '../types/quality.ts';
import { buildEnergyView, mergedConfig } from './energy-view.ts';

const golden = loadGolden();
const scenario = golden.processEWMA['deficit_half_kg_week']?.input ?? [];
const logs: DayLog[] = scenario.map((r) => ({
  date: r.date,
  timeZone: 'Europe/Prague',
  weightKg: { value: r.wt, quality: 'measured', source: 'manual' },
  intakeKcal: r.cal ? { value: r.cal, quality: 'estimated', source: 'manual' } : MISSING,
  isTrainingDay: r.training ?? null,
  ...(r.waist ? { waistCm: { value: r.waist, quality: 'measured', source: 'manual' } } : {}),
  schemaVersion: 1,
}));
const lastDate = logs.at(-1)?.date ?? '';

describe('buildEnergyView', () => {
  it('reproduces the legacy estimate for stored logs', () => {
    const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, lastDate);
    const direct = estimateEnergyLegacyV0(scenario, LEGACY_DEFAULT_CONFIG);
    expect(view.current).toEqual(direct.current);
    expect(view.customKeys).toEqual([]);
    expect(view.weighIns).toHaveLength(56);
  });

  it('derives today’s targets from the current TDEE and trend weight', () => {
    const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, lastDate);
    const tdee = view.current?.value ?? 0;
    expect(view.target).toEqual({
      kcal: {
        value: Math.round(tdee - 550),
        quality: 'estimated',
        evidence: view.current?.evidence,
        confidence: view.current?.confidence,
        algorithmVersion: 'legacy-ewma-v0',
        basis: `from the TDEE estimate (${Math.round(tdee).toLocaleString('en')} kcal) and a goal offset of −550 kcal; evidence and confidence are the TDEE's`,
      },
      warning: null,
    });
    expect(view.target?.kcal.range).toBeUndefined();
    expect(view.nutrition?.proteinG.range).toEqual([
      Math.round((view.latestTrendWeightKg ?? 0) * 1.6),
      Math.round((view.latestTrendWeightKg ?? 0) * 2.0),
    ]);
    expect(view.isBulking).toBe(false);
  });

  it('passes the TDEE confidence and the latest weigh-in date to the targets', () => {
    const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, lastDate);
    expect(view.nutrition?.fibreG.confidence).toBe(view.current?.confidence);
    expect(view.nutrition?.proteinG.confidence).toBe('moderate');
    expect(view.nutrition?.proteinG.basis).toContain('weigh-in today');
    // Ten days later with no new weigh-in: weight-based targets drop to low.
    const later = new Date(Date.parse(`${lastDate}T00:00:00Z`) + 10 * 86_400_000).toISOString().slice(0, 10);
    const stale = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, later);
    expect(stale.nutrition?.proteinG.confidence).toBe('low');
    expect(stale.nutrition?.proteinG.basis).toContain('weigh-in 10 days ago');
    expect(stale.nutrition?.fibreG.confidence).toBe(stale.current?.confidence);
  });

  it('ignores explicitly undefined overrides', () => {
    expect(mergedConfig({ ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { alpha: undefined } }).config.alpha).toBe(0.1);
  });

  it('applies config overrides and marks them as custom', () => {
    const settings = { ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { alpha: 0.2 } };
    expect(mergedConfig(settings).customKeys).toEqual(['alpha']);
    const view = buildEnergyView(logs, settings, lastDate);
    expect(view.config.alpha).toBe(0.2);
    expect(view.current?.basis).toMatch(/custom config$/);
    expect(view.target?.kcal.basis).toMatch(/custom config$/);
    expect(view.current?.value).not.toBe(buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, lastDate).current?.value);
  });

  it('uses rest-day floors when today’s training flag is unknown, and the logged flag otherwise', () => {
    const unknown = buildEnergyView(
      logs.map((l) => (l.date === lastDate ? { ...l, isTrainingDay: null } : l)),
      DEFAULT_ENERGY_SETTINGS,
      lastDate,
    );
    expect(unknown.todayIsTrainingDay).toBeNull();
    expect(unknown.nutrition?.fatG.basis).toMatch(/rest day/);
    const training = buildEnergyView(
      logs.map((l) => (l.date === lastDate ? { ...l, isTrainingDay: true } : l)),
      DEFAULT_ENERGY_SETTINGS,
      lastDate,
    );
    expect(training.nutrition?.fatG.basis).toMatch(/training day/);
  });

  it('has no targets before the first TDEE', () => {
    const view = buildEnergyView(logs.slice(0, 7), DEFAULT_ENERGY_SETTINGS, logs[6]?.date ?? '');
    expect(view.current).toBeNull();
    expect(view.target).toBeNull();
    expect(view.nutrition).toBeNull();
  });

  it('reports the kcal floor and days without weight', () => {
    const settings = { ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -1500 };
    const withGap = [...logs, { ...logs[0], date: '2027-01-01', weightKg: MISSING } as DayLog];
    const view = buildEnergyView(withGap, settings, '2027-01-01');
    expect(view.target?.warning).toEqual({ code: 'cal-floor-applied', floorKcal: 1500 });
    // The floor is an app convention: evidence unknown, confidence the TDEE's.
    expect(view.target?.kcal.value).toBe(1500);
    expect(view.target?.kcal.evidence).toBe('unknown');
    expect(view.target?.kcal.confidence).toBe(view.current?.confidence);
    expect(view.target?.kcal.basis).toMatch(/goal offset of −1,500 kcal, raised to the 1,500 kcal app floor/);
    expect(view.target?.kcal.basis).toMatch(/app convention, not evidence/);
    expect(view.skippedNoWeight).toEqual(['2027-01-01']);
  });

  it('ignores logs dated after today and fills the weekly table and coverage', () => {
    const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, logs[20]?.date ?? '');
    expect(view.series).toHaveLength(21);
    expect((view.weeks.at(-1)?.weekStart ?? '') <= (logs[20]?.date ?? '')).toBe(true);
    expect(view.coverage.weightKg.measured).toBe(21);
  });

  it('counts filled-in intakes inside the coverage window only', () => {
    const gaps = new Set([5, 50, 51]);
    const withGaps = logs.map((l, i) => (gaps.has(i) ? { ...l, intakeKcal: MISSING } : l));
    const view = buildEnergyView(withGaps, DEFAULT_ENERGY_SETTINGS, lastDate);
    expect(view.series.filter((p) => p.intakeImputed)).toHaveLength(3);
    expect(view.imputedIntakeDaysInWindow).toBe(2);
    expect(view.coverage.intakeKcal.missing).toBe(2);
  });
});

import { describe, expect, it } from 'vitest';
import { addDays } from '../engines/calendar.ts';
import { TDEE_REGRESSION_DEFAULT_CONFIG } from '../engines/energy/tdee-regression-v2/config.ts';
import { estimateEnergyRegressionV2 } from '../engines/energy/tdee-regression-v2/estimateEnergy.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { EnergyGoal } from '../storage/schema/energyGoal.ts';
import type { FoodEntry } from '../storage/schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../storage/schema/settings.ts';
import { NO_FOOD, quickAdd } from '../test/foodFixtures.ts';
import { loadGolden } from '../test/golden.ts';
import { MISSING } from '../types/quality.ts';
import { buildEnergyView, currentTrendWeight, energyDays, kcalTargetOn, mergedConfig, type FoodLog } from './energy-view.ts';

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
  it('has the series and the TDEE of tdee-regression-v2 for stored logs', () => {
    const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []);
    const direct = estimateEnergyRegressionV2(logs, TDEE_REGRESSION_DEFAULT_CONFIG, lastDate);
    expect(view.series).toEqual(direct.series);
    expect(view.current).toEqual(direct.current);
    expect(view.current?.algorithmVersion).toBe('tdee-regression-v2');
    expect(view.algorithmVersion).toBe('tdee-regression-v2');
    expect(view.missing).toEqual([]);
    expect(view.customKeys).toEqual([]);
    expect(view.weighIns).toHaveLength(56);
  });

  it('derives today’s targets from the current TDEE and trend weight', () => {
    const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []);
    const tdee = view.current?.value ?? 0;
    expect(view.target).toEqual({
      kcal: {
        value: Math.round(tdee - 550),
        quality: 'estimated',
        evidence: view.current?.evidence,
        confidence: view.current?.confidence,
        algorithmVersion: 'tdee-regression-v2',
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
    const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []);
    expect(view.nutrition?.fibreG.confidence).toBe(view.current?.confidence);
    expect(view.nutrition?.proteinG.confidence).toBe('moderate');
    expect(view.nutrition?.proteinG.basis).toContain('weigh-in today');
    // Ten days later with no new weigh-in: weight-based targets drop to low.
    const later = new Date(Date.parse(`${lastDate}T00:00:00Z`) + 10 * 86_400_000).toISOString().slice(0, 10);
    const stale = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], later, NO_FOOD, []);
    expect(stale.nutrition?.proteinG.confidence).toBe('low');
    expect(stale.nutrition?.proteinG.basis).toContain('weigh-in 10 days ago');
    expect(stale.nutrition?.fibreG.confidence).toBe(stale.current?.confidence);
  });

  it('ignores explicitly undefined overrides', () => {
    expect(mergedConfig({ ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { alpha: undefined } }).config.alpha).toBe(0.1);
  });

  it('applies config overrides and marks them as custom', () => {
    const settings = { ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { alpha: 0.2, energyDensity: 7000 } };
    expect(mergedConfig(settings).customKeys).toEqual(['alpha', 'energyDensity']);
    const view = buildEnergyView(logs, settings, [], lastDate, NO_FOOD, []);
    expect(view.config.alpha).toBe(0.2);
    expect(view.current?.basis).toMatch(/custom config$/);
    expect(view.target?.kcal.basis).toMatch(/custom config$/);
    const plain = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []);
    expect(view.current?.value).not.toBe(plain.current?.value);
    expect(view.latestTrendWeightKg).not.toBe(plain.latestTrendWeightKg);
  });

  it('does not use the outlier threshold and the fallback intake, and does not count them as custom', () => {
    const settings = { ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { outlierThreshold: 0.2, baselineCals: 3000 } };
    expect(mergedConfig(settings).customKeys).toEqual([]);
    const view = buildEnergyView(logs, settings, [], lastDate, NO_FOOD, []);
    expect(view).toEqual({ ...buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []), config: view.config });
  });

  it('uses rest-day floors when today’s type is not known, and the mark otherwise', () => {
    const unknown = buildEnergyView(
      logs.map((l) => (l.date === lastDate ? { ...l, isTrainingDay: null } : l)),
      DEFAULT_ENERGY_SETTINGS, [],
      lastDate,
      NO_FOOD,
      [],
    );
    expect(unknown.trainingDay).toEqual(MISSING);
    expect(unknown.nutrition?.fatG.basis).toMatch(/rest day/);
    const training = buildEnergyView(
      logs.map((l) => (l.date === lastDate ? { ...l, isTrainingDay: true } : l)),
      DEFAULT_ENERGY_SETTINGS, [],
      lastDate,
      NO_FOOD,
      [],
    );
    expect(training.nutrition?.fatG.basis).toMatch(/training day/);
  });

  it('has no targets without a TDEE, and says what is missing', () => {
    const view = buildEnergyView(logs.slice(0, 7), DEFAULT_ENERGY_SETTINGS, [], logs[6]?.date ?? '', NO_FOOD, []);
    expect(view.current).toBeNull();
    expect(view.target).toBeNull();
    expect(view.nutrition).toBeNull();
    expect(view.missing).toEqual([
      { what: 'weigh-ins', have: 7, need: 10 },
      { what: 'logged-intakes', have: 7, need: 10 },
      { what: 'days-between-weigh-ins', have: 6, need: 13 },
    ]);
  });

  it('has no targets with weigh-ins alone, and none again after a long gap', () => {
    const weightOnly = logs.map((l) => ({ ...l, intakeKcal: MISSING }));
    const view = buildEnergyView(weightOnly, DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []);
    expect([view.target, view.nutrition]).toEqual([null, null]);
    expect(view.missing).toEqual([{ what: 'logged-intakes', have: 0, need: 10 }]);
    expect(view.latestTrendWeightKg).not.toBeNull();
    const daysLater = (days: number) => buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], addDays(lastDate, days), NO_FOOD, []);
    expect(daysLater(14).target).not.toBeNull();
    const gap = daysLater(15);
    expect([gap.current, gap.target, gap.nutrition]).toEqual([null, null, null]);
    expect(gap.missing).toEqual([
      { what: 'last-weigh-in', ageDays: 15, maxAgeDays: 14 },
      { what: 'last-logged-intake', ageDays: 15, maxAgeDays: 14 },
    ]);
  });

  it('names what the engine names as missing, on every day', () => {
    for (let days = -60; days <= 60; days += 1) {
      const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], addDays(lastDate, days), NO_FOOD, []);
      expect(view.missing).toEqual(view.series.at(-1)?.missing ?? view.missing);
      expect(view.tdeeSufficiency.status === 'enough').toBe(view.current !== null);
    }
  });

  it('gives the earliest day of a TDEE with the food of today as it is marked', () => {
    const today = '2026-12-20';
    const dates = Array.from({ length: 10 }, (_, i) => addDays(today, -i));
    const weights = Array.from({ length: 20 }, (_, i) => ({
      ...(logs[0] as DayLog),
      date: addDays(today, -i),
      intakeKcal: MISSING,
    }));
    const entries: FoodEntry[] = dates.map((date) => ({ ...quickAdd, id: `e-${date}`, date, nutrients: { ...quickAdd.nutrients, kcal: 2000 } }));
    const answer = (status?: 'complete' | 'incomplete') =>
      buildEnergyView(
        weights,
        DEFAULT_ENERGY_SETTINGS,
        [],
        today,
        { entries, days: status ? [{ date: today, status, schemaVersion: 1 }] : [] },
        [],
      ).tdeeSufficiency;
    expect(answer()).toMatchObject({ missing: [{ what: 'logged-intakes', have: 9, need: 10 }], daysLeft: 1 });
    expect(answer('complete')).toEqual({ status: 'enough' });
    expect(answer('incomplete')).toMatchObject({ daysLeft: 2, earliestDate: '2026-12-22' });
  });

  it('says what is missing when nothing is logged up to the day', () => {
    for (const days of [[], logs]) {
      const view = buildEnergyView(days, DEFAULT_ENERGY_SETTINGS, [], '2020-01-01', NO_FOOD, []);
      expect(view.missing).toEqual([
        { what: 'weigh-ins', have: 0, need: 10 },
        { what: 'logged-intakes', have: 0, need: 10 },
        { what: 'days-between-weigh-ins', have: 0, need: 13 },
      ]);
      expect([view.series, view.weighIns, view.intakes, view.weeks]).toEqual([[], [], [], []]);
    }
  });

  it('reports the kcal floor', () => {
    const settings = { ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -1500 };
    const view = buildEnergyView(logs, settings, [], lastDate, NO_FOOD, []);
    expect(view.target?.warning).toEqual({ code: 'cal-floor-applied', floorKcal: 1500 });
    // The floor is an app convention: evidence unknown, confidence the TDEE's.
    expect(view.target?.kcal.value).toBe(1500);
    expect(view.target?.kcal.evidence).toBe('unknown');
    expect(view.target?.kcal.confidence).toBe(view.current?.confidence);
    expect(view.target?.kcal.basis).toMatch(/goal offset of −1,500 kcal, raised to the 1,500 kcal app floor/);
    expect(view.target?.kcal.basis).toMatch(/app convention, not evidence/);
  });

  it('counts the food of a day without a weigh-in, and dates the trend weight by the last weigh-in', () => {
    const noWeight = logs.map((l, i) => (i >= 53 ? { ...l, weightKg: MISSING } : l));
    const view = buildEnergyView(noWeight, DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []);
    expect(view.series.at(-1)).toMatchObject({ date: lastDate, weighIns: 39, loggedIntakes: 42 });
    expect(view.weighIns.at(-1)?.date).toBe(logs[52]?.date);
    expect(view.latestTrendWeightKg).toBe(view.weighIns.at(-1)?.trendWeightKg);
    expect(view.nutrition?.proteinG.basis).toContain('weigh-in 3 days ago');
    expect(currentTrendWeight(noWeight, DEFAULT_ENERGY_SETTINGS, lastDate)).toEqual({
      weightKg: view.latestTrendWeightKg,
      date: logs[52]?.date,
    });
  });

  it('gives the weeks the TDEE of every day, with its version, also of days without an entry', () => {
    const view = buildEnergyView(logs.filter((_, i) => i !== 54), DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []);
    const week = view.weeks.at(-1);
    const daily = view.series.filter((p) => p.date >= (week?.weekStart ?? '')).flatMap((p) => (p.tdee ? [p.tdee.value] : []));
    expect(daily).toHaveLength(week?.daysElapsed ?? 0);
    expect(week?.avgTdee?.value).toBeCloseTo(daily.reduce((a, b) => a + b, 0) / daily.length, 9);
    expect([week?.avgTdee?.algorithmVersion, week?.balance?.algorithmVersion]).toEqual(['tdee-regression-v2', 'tdee-regression-v2']);
    expect(week?.intakeDays).toBe((week?.daysElapsed ?? 0) - 1);
  });

  it('ignores logs dated after today and fills the weekly table and coverage', () => {
    const view = buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], logs[20]?.date ?? '', NO_FOOD, []);
    expect(view.series).toHaveLength(21);
    expect((view.weeks.at(-1)?.weekStart ?? '') <= (logs[20]?.date ?? '')).toBe(true);
    expect(view.coverage.weightKg.measured).toBe(21);
  });

  it('leaves missing intakes missing', () => {
    const gaps = new Set([5, 50, 51]);
    const withGaps = logs.map((l, i) => (gaps.has(i) ? { ...l, intakeKcal: MISSING } : l));
    const view = buildEnergyView(withGaps, DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []);
    expect(view.intakes).toHaveLength(53);
    expect(view.series.at(-1)?.loggedIntakes).toBe(40);
    expect(view.coverage).toMatchObject({ windowDays: 42, intakeKcal: { missing: 2 } });
  });
});

describe('buildEnergyView with the food log (food-intake-v3)', () => {
  const entry = (date: string, kcal: number): FoodEntry => ({
    ...quickAdd,
    id: `e-${date}-${kcal}`,
    date,
    nutrients: { ...quickAdd.nutrients, kcal },
  });
  const view = (food: FoodLog, days = logs, today = lastDate) => buildEnergyView(days, DEFAULT_ENERGY_SETTINGS, [], today, food, []);
  const withoutIntake = (date: string) => logs.map((l) => (l.date === date ? { ...l, intakeKcal: MISSING } : l));
  const pastDate = logs[50]?.date ?? '';
  const intakeOf = (v: ReturnType<typeof view>, date: string) => v.intakes.find((i) => i.date === date)?.kcal ?? null;

  it('feeds a past day’s food total to the engine instead of the manual value', () => {
    const v = view({ entries: [entry(pastDate, 1200), entry(pastDate, 900)], days: [] });
    expect(intakeOf(v, pastDate)).toBe(2100);
    // Same as typing 2100 kcal by hand: only the input changes.
    const typed = logs.map((l) =>
      l.date === pastDate ? { ...l, intakeKcal: { value: 2100, quality: 'estimated', source: 'manual' } as const } : l,
    );
    expect(v.series).toEqual(view(NO_FOOD, typed).series);
    expect(v.current).toEqual(view(NO_FOOD, typed).current);
    // A quick add is assumed, and the coverage says so.
    expect(v.coverage.intakeKcal.assumed).toBe(1);
  });

  it('treats a day marked incomplete as a missing intake, even with a manual value', () => {
    const v = view({ entries: [entry(pastDate, 300)], days: [{ date: pastDate, status: 'incomplete', schemaVersion: 1 }] });
    expect(intakeOf(v, pastDate)).toBeNull();
    expect(v.series).toEqual(view(NO_FOOD, withoutIntake(pastDate)).series);
    expect(v.coverage.intakeKcal.missing).toBe(1);
  });

  it('leaves today’s food out until the day is over or marked complete, and keeps today’s weigh-in', () => {
    const entries = [entry(lastDate, 600)];
    const during = view({ entries, days: [] });
    expect(intakeOf(during, lastDate)).toBeNull();
    expect(during.series).toEqual(view(NO_FOOD, withoutIntake(lastDate)).series);
    expect(during.weighIns.at(-1)?.date).toBe(lastDate);

    const marked = view({ entries, days: [{ date: lastDate, status: 'complete', schemaVersion: 1 }] });
    expect(intakeOf(marked, lastDate)).toBe(600);

    const nextDay = new Date(Date.parse(`${lastDate}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    expect(intakeOf(view({ entries, days: [] }, logs, nextDay), lastDate)).toBe(600);
  });

  it.each([0, 15, 499])('lets a day with only %s kcal change nothing until it is marked complete, then counts it with what was logged', (kcal) => {
    const dates = [50, 51, 52].map((i) => logs[i]?.date ?? '');
    const food = (days: FoodLog['days']): FoodLog => ({ entries: dates.map((date) => entry(date, kcal)), days });
    const complete = food(dates.map((date) => ({ date, status: 'complete', schemaVersion: 1 })));
    // Weighed but not logged, and neither weighed nor logged.
    const weighed = logs.map((l) => (dates.includes(l.date) ? { ...l, intakeKcal: MISSING } : l));
    for (const days of [weighed, logs.filter((l) => !dates.includes(l.date))]) {
      const without = view(NO_FOOD, days);
      const unmarked = view(food([]), days);
      expect(unmarked).toEqual(without);
      const fasted = view(complete, days);
      expect(dates.map((date) => intakeOf(fasted, date))).toEqual([kcal, kcal, kcal]);
      expect(fasted.current?.value).toBeLessThan((without.current?.value ?? 0) - 100);
    }
  });

  it.each([0, 300])('gives no TDEE, not one of %s kcal, when no day has more', (kcal) => {
    const days = logs.map((l) => ({ ...l, intakeKcal: MISSING }));
    const v = view({ entries: logs.map((l) => entry(l.date, kcal)), days: [] }, days);
    expect(v.current).toBeNull();
    expect(v.target).toBeNull();
    expect(v.missing).toEqual([{ what: 'logged-intakes', have: 0, need: 10 }]);
  });

  it('keeps the evidence and confidence of the TDEE', () => {
    const plain = view(NO_FOOD).current;
    const fed = view({ entries: logs.slice(0, -1).map((l) => entry(l.date, 2000)), days: [] }).current;
    expect(fed?.evidence).toBe(plain?.evidence);
    expect(fed?.confidence).toBe(plain?.confidence);
    expect(fed?.algorithmVersion).toBe('tdee-regression-v2');
  });

  it('counts food on a day without a day log like that of any day without a weigh-in', () => {
    const days = logs.filter((l) => l.date !== pastDate);
    const v = view({ entries: [entry(pastDate, 2600)], days: [] }, days);
    const without = view(NO_FOOD, days);
    expect(intakeOf(v, pastDate)).toBe(2600);
    expect(v.series.at(-1)).toMatchObject({ weighIns: 41, loggedIntakes: 42 });
    expect(without.series.at(-1)).toMatchObject({ weighIns: 41, loggedIntakes: 41 });
    expect(v.current?.value).not.toBe(without.current?.value);
    expect(v.series.map((p) => p.trendWeightKg)).toEqual(without.series.map((p) => p.trendWeightKg));
    expect(v.coverage.intakeKcal.missing).toBe(0);
    expect(v.coverage.weightKg.missing).toBe(1);
  });

  it('lists days by date and does not add a day that is only marked', () => {
    const first = logs[0];
    if (!first) throw new Error('no logs');
    const days = energyDays(
      [first],
      { entries: [entry('2020-01-01', 500)], days: [{ date: '2020-01-02', status: 'incomplete', schemaVersion: 1 }] },
      [],
      lastDate,
    );
    expect(days.map((d) => d.date)).toEqual(['2020-01-01', first.date]);
    expect(days[0]).toEqual({
      date: '2020-01-01',
      weightKg: MISSING,
      intakeKcal: { value: 500, quality: 'assumed', source: 'food-log' },
      trainingDay: MISSING,
    });
  });
});

describe('buildEnergyView with the workouts (training-day-v1)', () => {
  const unmarked = logs.map((l) => ({ ...l, isTrainingDay: null }));
  const at = (i: number) => logs[i]?.date ?? '';
  const nextDay = new Date(Date.parse(`${lastDate}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const view = (workoutDates: string[], days: DayLog[] = unmarked, today = lastDate, currentDate = today) =>
    buildEnergyView(days, DEFAULT_ENERGY_SETTINGS, [], today, NO_FOOD, workoutDates, currentDate);

  it('gives today the training-day fat value once a workout is logged, over a rest mark and without a day log', () => {
    expect(view([]).nutrition?.fatG.basis).toMatch(/rest day/);
    const marked = unmarked.map((l) => (l.date === lastDate ? { ...l, isTrainingDay: false } : l));
    for (const days of [unmarked, marked, unmarked.slice(0, -1)]) {
      const v = view([lastDate], days);
      expect(v.trainingDay).toEqual({ value: true, quality: 'measured', source: 'workout-log' });
      expect(v.nutrition?.fatG.basis).toMatch(/training day/);
    }
  });

  it('knows by the current date that a past day was a rest day', () => {
    // The day itself, while it was today, and the same day looked at later.
    expect(view([at(10)]).trainingDay).toEqual(MISSING);
    const later = view([at(10)], unmarked, lastDate, nextDay);
    expect(later.trainingDay).toEqual({ value: false, quality: 'assumed', source: 'default' });
    expect(later.nutrition?.fatG).toEqual(view([at(10)]).nutrition?.fatG);
  });

  it('counts unmarked past days as rest in the weekly averages, from the first workout on and without today', () => {
    const intakes = (dates: string[]) => {
      const kcal = unmarked.flatMap((l) => (dates.includes(l.date) && l.intakeKcal.value !== null ? [l.intakeKcal.value] : []));
      return kcal.reduce((a, b) => a + b, 0) / kcal.length;
    };
    // A full week with a workout on its third day, seen on its last day.
    const probe = view([]).weeks.find((w) => w.weekStart > at(0));
    const start = unmarked.findIndex((l) => l.date === probe?.weekStart);
    const week = unmarked.slice(start, start + 7).map((l) => l.date);
    const last = view([week[2] ?? ''], unmarked, week[6]).weeks.at(-1);
    expect(last?.avgIntakeTrainingKcal).toBeCloseTo(intakes(week.slice(2, 3)), 9);
    expect(last?.avgIntakeRestKcal).toBeCloseTo(intakes(week.slice(3, 6)), 9);
    expect(probe?.avgIntakeTrainingKcal).toBeNull();
    expect(probe?.avgIntakeRestKcal).toBeNull();
  });

  it('lets a workout turn a day marked as rest into a training day in the weeks', () => {
    const rest = logs.map((l) => ({ ...l, isTrainingDay: false }));
    expect(view([], rest).weeks.at(-1)?.avgIntakeTrainingKcal).toBeNull();
    expect(view([at(54)], rest).weeks.at(-1)?.avgIntakeTrainingKcal).toBe(logs[54]?.intakeKcal.value);
  });

  it('changes neither the TDEE nor the kcal target, and adds no weeks for days with only a workout', () => {
    const plain = view([]);
    const v = view(['2020-01-01', at(10), lastDate]);
    expect(v.series).toEqual(plain.series);
    expect(v.current).toEqual(plain.current);
    expect(v.target).toEqual(plain.target);
    expect(v.weeks.map((w) => w.weekStart)).toEqual(plain.weeks.map((w) => w.weekStart));
  });
});

describe('buildEnergyView with dated goals (M3g plan §4.5)', () => {
  const change = (date: string, goalOffsetKcal: number, proteinGPerKgRange: [number, number] = [1.6, 2]): EnergyGoal => ({
    date,
    goalOffsetKcal,
    proteinGPerKgRange,
    schemaVersion: 1,
  });
  const view = (goals: EnergyGoal[], today = lastDate) =>
    buildEnergyView(
      logs.filter((l) => l.date <= today),
      DEFAULT_ENERGY_SETTINGS,
      goals,
      today,
      NO_FOOD,
      [],
      lastDate,
    );
  const past = logs[40]?.date ?? '';

  it('keeps kcal, protein and fat of a past day after a new goal, also when the cut becomes a bulk', () => {
    const bulk = change(lastDate, 275, [1.8, 2.2]);
    expect(view([bulk], past)).toEqual(view([], past));
    const today = view([bulk]);
    const asSetting = { ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: 275, proteinGPerKgRange: bulk.proteinGPerKgRange };
    expect(today).toEqual(buildEnergyView(logs, asSetting, [], lastDate, NO_FOOD, [], lastDate));
    expect(today.isBulking).toBe(true);
    expect(today.nutrition?.fatG.value).not.toBe(view([]).nutrition?.fatG.value);
  });

  it('gives the days from an earlier start date the new goal', () => {
    const dayBefore = logs[39]?.date ?? '';
    const goals = [change(past, 0)];
    expect([dayBefore, past, lastDate].map((d) => view(goals, d).goalOffsetKcal)).toEqual([-550, 0, 0]);
  });

  it('says "in a cut" for the protein of a day whose own goal is a cut', () => {
    const dayBefore = logs[39]?.date ?? '';
    const inCut = (goals: EnergyGoal[], d: string) => view(goals, d).nutrition?.proteinG.basis.includes('In a cut, aim for the upper part');
    const days = [dayBefore, past, lastDate];
    // The goal before the first change is a cut (−550 kcal).
    expect(days.map((d) => inCut([], d))).toEqual([true, true, true]);
    expect(days.map((d) => inCut([change(past, 0)], d))).toEqual([true, false, false]);
    expect(days.map((d) => inCut([change(past, 275), change(lastDate, -275)], d))).toEqual([true, false, true]);
  });

  it('changes neither the TDEE nor the weekly table', () => {
    const { series, current, weeks } = view([change(past, 275)]);
    const plain = view([]);
    expect({ series, current, weeks }).toEqual({ series: plain.series, current: plain.current, weeks: plain.weeks });
  });
});

describe('kcalTargetOn', () => {
  it('is the kcal target of the whole view on every day, with its goal, its food and an own config', () => {
    const goals: EnergyGoal[] = [{ date: logs[40]?.date ?? '', goalOffsetKcal: 0, proteinGPerKgRange: [1.6, 2], schemaVersion: 1 }];
    const food: FoodLog = {
      entries: logs.slice(20, 45).map(({ date }, i) => ({ ...quickAdd, id: date, date, nutrients: { ...quickAdd.nutrients, kcal: 300 + i * 100 } })),
      days: [{ date: logs[30]?.date ?? '', status: 'incomplete', schemaVersion: 1 }],
    };
    const settings = { ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { calFloor: 1900 } };
    const targets = logs.map(({ date }) => {
      const target = kcalTargetOn(date, logs, settings, goals, food);
      const upTo = { ...food, entries: food.entries.filter((e) => e.date <= date) };
      expect(target, date).toEqual(buildEnergyView(logs.filter((l) => l.date <= date), settings, goals, date, upTo, [], lastDate).target?.kcal ?? null);
      return target;
    });
    expect(targets[0]).toBeNull();
    expect(targets.at(-1)?.basis).toContain('custom config');
  });
});

describe('currentTrendWeight', () => {
  it('is the trend weight of the Energy screen, from the first weigh-in on', () => {
    expect(currentTrendWeight(logs, DEFAULT_ENERGY_SETTINGS, lastDate)).toEqual({
      weightKg: buildEnergyView(logs, DEFAULT_ENERGY_SETTINGS, [], lastDate, NO_FOOD, []).latestTrendWeightKg,
      date: lastDate,
    });
    const first = logs[0];
    expect(currentTrendWeight(logs, DEFAULT_ENERGY_SETTINGS, first?.date ?? '')).toEqual({ weightKg: first?.weightKg.value, date: first?.date });
  });

  it('is null without a weigh-in', () => {
    expect(currentTrendWeight([], DEFAULT_ENERGY_SETTINGS, lastDate)).toBeNull();
    expect(currentTrendWeight(logs.map((l) => ({ ...l, weightKg: MISSING })), DEFAULT_ENERGY_SETTINGS, lastDate)).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import type { Estimate } from '../../types/quality.ts';
import { weeklySummary, weekStartOf, type WeeklyInputDay } from './weekly.ts';

const tdee = (
  value: number,
  confidence: Estimate<number>['confidence'] = 'low',
  evidence: Estimate<number>['evidence'] = 'low',
): Estimate<number> => ({
  value,
  quality: 'estimated',
  evidence,
  confidence,
  algorithmVersion: 'version-of-the-estimate',
  basis: 'test',
});
const day = (date: string, over: Partial<WeeklyInputDay> = {}): WeeklyInputDay => ({
  date,
  weightKg: 80,
  intakeKcal: 2000,
  isTrainingDay: null,
  tdee: null,
  ...over,
});

describe('weekStartOf', () => {
  it('returns the Monday of the week, across month and year ends', () => {
    expect(weekStartOf('2026-12-13')).toBe('2026-12-07'); // Sunday
    expect(weekStartOf('2026-12-07')).toBe('2026-12-07'); // Monday
    expect(weekStartOf('2027-01-01')).toBe('2026-12-28'); // Friday
  });
});

describe('weeklySummary', () => {
  it('averages weight and logged intake, split by training and rest', () => {
    const [w] = weeklySummary(
      [
        day('2026-12-07', { weightKg: 80, intakeKcal: 2400, isTrainingDay: true }),
        day('2026-12-08', { weightKg: 81, intakeKcal: 2000, isTrainingDay: false }),
        day('2026-12-09', { weightKg: 79, intakeKcal: null, isTrainingDay: true }),
        day('2026-12-10', { weightKg: null, intakeKcal: 1600, isTrainingDay: null }),
      ],
      '2026-12-13',
    );
    expect(w).toMatchObject({
      weekStart: '2026-12-07',
      weekEnd: '2026-12-13',
      daysElapsed: 7,
      weightDays: 3,
      intakeDays: 3,
      avgWeightKg: 80,
      avgIntakeKcal: 2000,
      avgIntakeTrainingKcal: 2400,
      avgIntakeRestKcal: 2000,
      weightChangeKg: null,
    });
  });

  it('counts 0 kcal as a logged value', () => {
    const [w] = weeklySummary([day('2026-12-07', { intakeKcal: 0 }), day('2026-12-08', { intakeKcal: 2000 })], '2026-12-13');
    expect(w?.intakeDays).toBe(2);
    expect(w?.avgIntakeKcal).toBe(1000);
  });

  it('lists empty weeks and computes change against the last week with weight', () => {
    const weeks = weeklySummary(
      [day('2026-11-23', { weightKg: 82 }), day('2026-12-07', { weightKg: 81.5 })],
      '2026-12-08',
    );
    expect(weeks.map((w) => [w.weekStart, w.weightDays, w.weightChangeKg])).toEqual([
      ['2026-11-23', 1, null],
      ['2026-11-30', 0, null],
      ['2026-12-07', 1, -0.5],
    ]);
  });

  it('counts only elapsed days in the current week and ignores future days', () => {
    const weeks = weeklySummary([day('2026-12-07'), day('2026-12-09'), day('2026-12-12')], '2026-12-09');
    expect(weeks).toHaveLength(1);
    expect(weeks[0]?.daysElapsed).toBe(3);
    expect(weeks[0]?.weightDays).toBe(2);
  });

  it('derives balance as an estimate with the lowest TDEE confidence', () => {
    const [w] = weeklySummary(
      [
        day('2026-12-07', { intakeKcal: 2000, tdee: tdee(2500, 'moderate') }),
        day('2026-12-08', { intakeKcal: 2200, tdee: tdee(2300, 'low') }),
      ],
      '2026-12-13',
    );
    expect(w?.avgTdee).toMatchObject({ value: 2400, evidence: 'low', confidence: 'low', algorithmVersion: 'version-of-the-estimate' });
    expect(w?.balance).toMatchObject({ value: -300, evidence: 'low', confidence: 'low', quality: 'estimated', algorithmVersion: 'version-of-the-estimate' });
  });

  it('has no balance without intake or TDEE', () => {
    const [w] = weeklySummary([day('2026-12-07', { intakeKcal: null, tdee: tdee(2500) })], '2026-12-13');
    expect(w?.balance).toBeNull();
    expect(weeklySummary([], '2026-12-13')).toEqual([]);
  });
});

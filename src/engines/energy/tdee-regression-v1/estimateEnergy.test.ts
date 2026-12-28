import { describe, expect, it } from 'vitest';
import { MISSING, type Reading } from '../../../types/quality.ts';
import { addDays } from '../../calendar.ts';
import { TDEE_REGRESSION_DEFAULT_CONFIG as CONFIG } from './config.ts';
import { estimateEnergyRegressionV1, tdeeRegressionConfidence, type TdeeDay } from './estimateEnergy.ts';

const START = '2026-02-10';
/** Date of day `n`; day 1 is START. The first 28 days cross a month end. */
const dayDate = (n: number) => addDays(START, n - 1);

const reading = (value: number | null): Reading<number> =>
  value === null ? MISSING : { value, quality: 'measured', source: 'manual' };

interface Logged {
  weightKg?: number | null;
  intakeKcal?: number | null;
}

/** 2200 kcal eaten and 0.05 kg lost each day: a TDEE of 2200 + 0.05 × 7700 = 2585 kcal. */
const LOSS_KG_PER_DAY = 0.05;
const EXACT_TDEE = 2585;
const exactWeight = (n: number) => 82 - LOSS_KG_PER_DAY * n;

function exactDays(count: number, change: (n: number) => Logged = () => ({})): TdeeDay[] {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const day = { weightKg: exactWeight(n), intakeKcal: 2200, ...change(n) };
    return { date: dayDate(n), weightKg: reading(day.weightKg), intakeKcal: reading(day.intakeKcal) };
  });
}

const estimate = (days: readonly TdeeDay[], today = days.at(-1)?.date ?? START) =>
  estimateEnergyRegressionV1(days, CONFIG, today);
const lastPoint = (days: readonly TdeeDay[], today?: string) => {
  const point = estimate(days, today).series.at(-1);
  if (!point) throw new Error('No point');
  return point;
};
const lastTdee = (days: readonly TdeeDay[], today?: string) => lastPoint(days, today).tdee?.value ?? null;

describe('tdee-regression-v1: TDEE', () => {
  it('gives the exact TDEE of an exact line', () => {
    expect(lastTdee(exactDays(28))).toBeCloseTo(EXACT_TDEE, 6);
    expect(lastTdee(exactDays(60))).toBeCloseTo(EXACT_TDEE, 6);
  });

  it('does not take a steady fast loss for outliers', () => {
    const days = exactDays(28, (n) => ({ weightKg: 82 - 0.2 * n }));
    expect(lastTdee(days)).toBeCloseTo(2200 + 0.2 * 7700, 6);
  });

  it('uses the energy density of the config', () => {
    const { current } = estimateEnergyRegressionV1(exactDays(28), { ...CONFIG, energyDensity: 7000 }, dayDate(28));
    expect(current?.value).toBeCloseTo(2200 + LOSS_KG_PER_DAY * 7000, 6);
  });

  it('hardly moves with one spike of 2 kg', () => {
    const days = exactDays(28, (n) => (n === 27 ? { weightKg: exactWeight(n) + 2 } : {}));
    // By hand: the other 27 days have their middle 12.963 days before the spike and a sum of squared
    // distances of 1664.96. The spike pulls like 1.345 × 0.05 kg: 0.06725 × 12.963 ÷ 1664.96 × 7700.
    // Without Huber weights it would be 2 × 12.5 ÷ 1827 × 7700 = 105 kcal.
    expect((lastTdee(days) ?? NaN) - EXACT_TDEE).toBeCloseTo(-4.03, 2);
  });

  it('gives the mean intake when all weights are equal', () => {
    expect(lastTdee(exactDays(28, () => ({ weightKg: 80 })))).toBeCloseTo(2200, 9);
  });

  it('counts gaps in calendar days', () => {
    const weighedOn = (n: number) => n % 3 !== 0 && (n < 8 || n > 13);
    const days = exactDays(28, (n) => (weighedOn(n) ? {} : { weightKg: null }));
    expect(lastTdee(days)).toBeCloseTo(EXACT_TDEE, 6);
    // The same with no entry at all for these days.
    expect(lastTdee(days.filter((d) => d.weightKg.value !== null))).toBeCloseTo(EXACT_TDEE, 6);
  });

  it('counts the food of a day without a weigh-in, and leaves out missing food', () => {
    const extraFood = exactDays(28, (n) => (n === 10 ? { weightKg: null, intakeKcal: 5000 } : {}));
    expect(lastTdee(extraFood)).toBeCloseTo(EXACT_TDEE + 2800 / 28, 6);
    const noFood = exactDays(28, (n) => (n === 10 ? { intakeKcal: null } : {}));
    expect(lastTdee(noFood)).toBeCloseTo(EXACT_TDEE, 6);
    expect(lastPoint(noFood)).toMatchObject({ weighIns: 28, loggedIntakes: 27 });
  });

  it('counts 0 kcal as a value', () => {
    const days = exactDays(28, (n) => (n === 10 ? { intakeKcal: 0 } : {}));
    expect(lastTdee(days)).toBeCloseTo(EXACT_TDEE - 2200 / 28, 6);
    expect(lastPoint(days).loggedIntakes).toBe(28);
  });

  it('looks at 28 calendar days and at nothing before them', () => {
    const days = exactDays(40, (n) => (n <= 12 ? { weightKg: 100, intakeKcal: 9000 } : {}));
    expect(lastTdee(days)).toBeCloseTo(EXACT_TDEE, 6);
    const oneDayMore = exactDays(40, (n) => (n <= 13 ? { intakeKcal: 9000 } : {}));
    expect(lastTdee(oneDayMore)).toBeCloseTo(EXACT_TDEE + 6800 / 28, 6);
  });

  it('gives the same for any order of the days, and does not change its input', () => {
    const days = exactDays(40, (n) => ({
      weightKg: n % 5 === 0 ? null : exactWeight(n) + (n % 4) / 10,
      intakeKcal: 2000 + (n % 7) * 100,
    }));
    const shuffled = [...days].sort((a, b) => a.date.slice(-1).localeCompare(b.date.slice(-1)));
    expect(shuffled).not.toEqual(days);
    const before = structuredClone(shuffled);
    expect(estimate(shuffled, dayDate(40))).toEqual(estimate(days, dayDate(40)));
    expect(shuffled).toEqual(before);
  });
});

describe('tdee-regression-v1: when it answers', () => {
  it('needs 10 weigh-ins, and names what is missing', () => {
    const weighInsFrom = (first: number) => exactDays(28, (n) => (n === 1 || n >= first ? {} : { weightKg: null }));
    expect(lastPoint(weighInsFrom(20)).tdee?.value).toBeCloseTo(EXACT_TDEE, 6);
    expect(lastPoint(weighInsFrom(20)).missing).toEqual([]);
    expect(lastPoint(weighInsFrom(21))).toMatchObject({
      weighIns: 9,
      tdee: null,
      missing: [{ what: 'weigh-ins', have: 9, need: 10 }],
    });
  });

  it('needs 10 logged intakes', () => {
    const intakesFrom = (first: number) => exactDays(28, (n) => (n >= first ? {} : { intakeKcal: null }));
    expect(lastPoint(intakesFrom(19)).tdee?.value).toBeCloseTo(EXACT_TDEE, 6);
    expect(lastPoint(intakesFrom(20))).toMatchObject({
      loggedIntakes: 9,
      tdee: null,
      missing: [{ what: 'logged-intakes', have: 9, need: 10 }],
    });
  });

  it('needs 13 days between the first and the last weigh-in', () => {
    const { series } = estimate(exactDays(14));
    expect(series.map((p) => p.tdee !== null)).toEqual(Array.from({ length: 14 }, (_, i) => i === 13));
    expect(series[12]?.missing).toEqual([{ what: 'days-between-weigh-ins', have: 12, need: 13 }]);
  });

  it('names everything that is missing on the first day', () => {
    expect(lastPoint(exactDays(1)).missing).toEqual([
      { what: 'weigh-ins', have: 1, need: 10 },
      { what: 'logged-intakes', have: 1, need: 10 },
      { what: 'days-between-weigh-ins', have: 0, need: 13 },
    ]);
  });

  it('stops answering in a long gap: the 28 days end today, not on the last entry', () => {
    const days = exactDays(28);
    expect(lastTdee(days, dayDate(42))).toBeCloseTo(EXACT_TDEE, 6);
    const { series, current } = estimate(days, dayDate(47));
    expect(series).toHaveLength(47);
    expect(series.at(-1)).toMatchObject({ date: dayDate(47), weighIns: 9, loggedIntakes: 9 });
    expect(current).toBeNull();
  });

  it('leaves out days after today, and gives nothing without days', () => {
    expect(estimate(exactDays(40), dayDate(28))).toEqual(estimate(exactDays(28)));
    expect(estimate([])).toEqual({ series: [], current: null });
  });
});

describe('tdee-regression-v1: the estimate', () => {
  it('is an estimate with low evidence, no range, and a basis that names the window and both counts', () => {
    const days = exactDays(28, (n) => (n === 10 ? { weightKg: null } : n < 3 ? { intakeKcal: null } : {}));
    const { series, current } = estimate(days);
    expect(current).toBe(series.at(-1)?.tdee);
    expect(current).toMatchObject({
      quality: 'estimated',
      evidence: 'low',
      confidence: 'moderate',
      algorithmVersion: 'tdee-regression-v1',
    });
    expect(current).not.toHaveProperty('range');
    expect(current).not.toHaveProperty('rangeKind');
    expect(current?.basis).toMatch(/^28 days to 2026-03-09: 27 weigh-ins, 26 logged intakes; .*7700 kcal\/kg \(approximation\)$/);
  });

  it('has moderate confidence from 21 weigh-ins and 21 logged intakes, and never high', () => {
    expect(tdeeRegressionConfidence(21, 21)).toBe('moderate');
    expect(tdeeRegressionConfidence(20, 28)).toBe('low');
    expect(tdeeRegressionConfidence(28, 20)).toBe('low');
    expect(tdeeRegressionConfidence(28, 28)).toBe('moderate');
    expect(estimate(exactDays(28)).series.map((p) => p.tdee?.confidence ?? null)).toEqual(
      Array.from({ length: 28 }, (_, i) => (i < 13 ? null : i < 20 ? 'low' : 'moderate')),
    );
  });
});

describe('tdee-regression-v1: trend weight', () => {
  const trend = (weights: (number | null)[], alpha = CONFIG.alpha) => {
    const days = exactDays(weights.length, (n) => ({ weightKg: weights[n - 1] ?? null }));
    const { series } = estimateEnergyRegressionV1(days, { ...CONFIG, alpha }, dayDate(weights.length));
    return series.map((p) => p.trendWeightKg);
  };

  it('starts at the first weigh-in and keeps its value on days without one', () => {
    expect(trend([null, 80, null])).toEqual([null, 80, 80]);
  });

  it('takes 0.1 of a new weigh-in, however far away it is', () => {
    expect(trend([80, 81])[1]).toBeCloseTo(80.1, 9);
    expect(trend([80, 90])[1]).toBeCloseTo(81, 9);
    expect(trend([80, 81], 0.2)[1]).toBeCloseTo(80.2, 9);
  });

  it('takes 1 − 0.9^n of a weigh-in n days after the last one', () => {
    expect(trend([80, null, null, 81])[3]).toBeCloseTo(80 + (1 - 0.9 ** 3), 9);
  });

  it('does not change past values when a weigh-in is added', () => {
    const weights = [80, 81, null, 79.5, 80.2];
    expect(trend([...weights, 85]).slice(0, 5)).toEqual(trend(weights));
  });
});

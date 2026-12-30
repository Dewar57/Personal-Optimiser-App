import { describe, expect, it } from 'vitest';
import { MISSING, type Reading } from '../../../types/quality.ts';
import { addDays } from '../../calendar.ts';
import { estimateEnergyRegressionV1 } from '../tdee-regression-v1/estimateEnergy.ts';
import { TDEE_REGRESSION_DEFAULT_CONFIG as CONFIG, TDEE_WINDOW_DAYS } from './config.ts';
import { estimateEnergyRegressionV2, tdeeRegressionConfidence, tdeeRegressionOn, type TdeeDay } from './estimateEnergy.ts';

const START = '2026-02-10';
/** Date of day `n`; day 1 is START. The first 42 days cross a month end. */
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
  estimateEnergyRegressionV2(days, CONFIG, today);
const lastPoint = (days: readonly TdeeDay[], today?: string) => {
  const point = estimate(days, today).series.at(-1);
  if (!point) throw new Error('No point');
  return point;
};
const lastTdee = (days: readonly TdeeDay[], today?: string) => lastPoint(days, today).tdee?.value ?? null;

describe('tdee-regression-v2: TDEE', () => {
  it('gives the exact TDEE of an exact line', () => {
    expect(lastTdee(exactDays(42))).toBeCloseTo(EXACT_TDEE, 6);
    expect(lastTdee(exactDays(60))).toBeCloseTo(EXACT_TDEE, 6);
  });

  it('does not take a steady fast loss for outliers', () => {
    const days = exactDays(42, (n) => ({ weightKg: 82 - 0.2 * n }));
    expect(lastTdee(days)).toBeCloseTo(2200 + 0.2 * 7700, 6);
  });

  it('uses the energy density of the config', () => {
    const { current } = estimateEnergyRegressionV2(exactDays(42), { ...CONFIG, energyDensity: 7000 }, dayDate(42));
    expect(current?.value).toBeCloseTo(2200 + LOSS_KG_PER_DAY * 7000, 6);
  });

  it('hardly moves with one spike of 2 kg', () => {
    const days = exactDays(42, (n) => (n === 41 ? { weightKg: exactWeight(n) + 2 } : {}));
    // By hand: the other 41 days have their middle 19.976 days before the spike and a sum of squared
    // distances of 5780.98. The spike pulls like 1.345 × 0.05 kg: 0.06725 × 19.976 ÷ 5780.98 × 7700.
    // Without Huber weights it would be 2 × 19.5 ÷ 6170.5 × 7700 = 49 kcal.
    expect((lastTdee(days) ?? NaN) - EXACT_TDEE).toBeCloseTo(-1.79, 2);
  });

  it('gives the mean intake when all weights are equal', () => {
    expect(lastTdee(exactDays(42, () => ({ weightKg: 80 })))).toBeCloseTo(2200, 9);
  });

  it('counts gaps in calendar days', () => {
    const weighedOn = (n: number) => n % 3 !== 0 && (n < 8 || n > 20);
    const days = exactDays(42, (n) => (weighedOn(n) ? {} : { weightKg: null }));
    expect(lastTdee(days)).toBeCloseTo(EXACT_TDEE, 6);
    // The same with no entry at all for these days.
    expect(lastTdee(days.filter((d) => d.weightKg.value !== null))).toBeCloseTo(EXACT_TDEE, 6);
  });

  it('counts the food of a day without a weigh-in, and leaves out missing food', () => {
    const extraFood = exactDays(42, (n) => (n === 10 ? { weightKg: null, intakeKcal: 5000 } : {}));
    expect(lastTdee(extraFood)).toBeCloseTo(EXACT_TDEE + 2800 / 42, 6);
    const noFood = exactDays(42, (n) => (n === 10 ? { intakeKcal: null } : {}));
    expect(lastTdee(noFood)).toBeCloseTo(EXACT_TDEE, 6);
    expect(lastPoint(noFood)).toMatchObject({ weighIns: 42, loggedIntakes: 41 });
  });

  it('counts 0 kcal as a value', () => {
    const days = exactDays(42, (n) => (n === 10 ? { intakeKcal: 0 } : {}));
    expect(lastTdee(days)).toBeCloseTo(EXACT_TDEE - 2200 / 42, 6);
    expect(lastPoint(days).loggedIntakes).toBe(42);
  });

  it('looks at 42 calendar days and at nothing before them', () => {
    const days = exactDays(54, (n) => (n <= 12 ? { weightKg: 100, intakeKcal: 9000 } : {}));
    expect(lastTdee(days)).toBeCloseTo(EXACT_TDEE, 6);
    const oneDayMore = exactDays(54, (n) => (n <= 13 ? { intakeKcal: 9000 } : {}));
    expect(lastTdee(oneDayMore)).toBeCloseTo(EXACT_TDEE + 6800 / 42, 6);
  });

  it('gives the same for any order of the days, and does not change its input', () => {
    const days = exactDays(50, (n) => ({
      weightKg: n % 5 === 0 ? null : exactWeight(n) + (n % 4) / 10,
      intakeKcal: 2000 + (n % 7) * 100,
    }));
    const shuffled = [...days].sort((a, b) => a.date.slice(-1).localeCompare(b.date.slice(-1)));
    expect(shuffled).not.toEqual(days);
    const before = structuredClone(shuffled);
    expect(estimate(shuffled, dayDate(50))).toEqual(estimate(days, dayDate(50)));
    expect(shuffled).toEqual(before);
  });
});

describe('tdee-regression-v2: when it answers', () => {
  it('needs 10 weigh-ins, and names what is missing', () => {
    const weighInsFrom = (first: number) => exactDays(42, (n) => (n === 1 || n >= first ? {} : { weightKg: null }));
    expect(lastPoint(weighInsFrom(34)).tdee?.value).toBeCloseTo(EXACT_TDEE, 6);
    expect(lastPoint(weighInsFrom(34)).missing).toEqual([]);
    expect(lastPoint(weighInsFrom(35))).toMatchObject({
      weighIns: 9,
      tdee: null,
      missing: [{ what: 'weigh-ins', have: 9, need: 10 }],
    });
  });

  it('needs 10 logged intakes', () => {
    const intakesFrom = (first: number) => exactDays(42, (n) => (n >= first ? {} : { intakeKcal: null }));
    expect(lastPoint(intakesFrom(33)).tdee?.value).toBeCloseTo(EXACT_TDEE, 6);
    expect(lastPoint(intakesFrom(34))).toMatchObject({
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

  it('needs a weigh-in and a logged intake at most 14 days old; 14 days before the day still counts', () => {
    const days = exactDays(42);
    expect(lastTdee(days, dayDate(56))).toBeCloseTo(EXACT_TDEE, 6);
    const { series, current } = estimate(days, dayDate(57));
    expect(series).toHaveLength(57);
    expect(series.at(-1)).toMatchObject({
      date: dayDate(57),
      weighIns: 27,
      loggedIntakes: 27,
      missing: [
        { what: 'last-weigh-in', ageDays: 15, maxAgeDays: 14 },
        { what: 'last-logged-intake', ageDays: 15, maxAgeDays: 14 },
      ],
    });
    expect(current).toBeNull();
  });

  it('checks the age of the last weigh-in and of the last intake apart, and answers again on the day of a new one', () => {
    const noWeight = (last: number) => exactDays(42, (n) => (n > last ? { weightKg: null } : {}));
    expect(lastPoint(noWeight(28)).missing).toEqual([]);
    expect(lastPoint(noWeight(27))).toMatchObject({ tdee: null, missing: [{ what: 'last-weigh-in', ageDays: 15, maxAgeDays: 14 }] });
    const noFood = (last: number) => exactDays(42, (n) => (n > last ? { intakeKcal: null } : {}));
    expect(lastPoint(noFood(28)).missing).toEqual([]);
    expect(lastPoint(noFood(27))).toMatchObject({ tdee: null, missing: [{ what: 'last-logged-intake', ageDays: 15, maxAgeDays: 14 }] });
    const backOnTheLastDay = exactDays(42, (n) => (n > 20 && n < 42 ? { weightKg: null } : {}));
    expect(estimate(backOnTheLastDay).series.slice(-2).map((p) => p.missing.length)).toEqual([1, 0]);
    expect(lastTdee(backOnTheLastDay)).toBeCloseTo(EXACT_TDEE, 6);
  });

  it('names too few and too old together, and only the counts when nothing is left in the 42 days', () => {
    const days = exactDays(9);
    expect(lastPoint(days, dayDate(30)).missing.map((m) => m.what)).toEqual([
      'weigh-ins',
      'logged-intakes',
      'days-between-weigh-ins',
      'last-weigh-in',
      'last-logged-intake',
    ]);
    expect(lastPoint(days, dayDate(60)).missing).toEqual([
      { what: 'weigh-ins', have: 0, need: 10 },
      { what: 'logged-intakes', have: 0, need: 10 },
      { what: 'days-between-weigh-ins', have: 0, need: 13 },
    ]);
  });

  it('leaves out days after today, and gives nothing without days', () => {
    expect(estimate(exactDays(40), dayDate(28))).toEqual(estimate(exactDays(28)));
    expect(estimate([])).toEqual({ series: [], current: null });
  });
});

describe('tdee-regression-v2: the estimate', () => {
  it('is an estimate with low evidence, no range, and a basis that names the window and both counts', () => {
    const days = exactDays(42, (n) => (n === 10 ? { weightKg: null } : n < 3 ? { intakeKcal: null } : {}));
    const { series, current } = estimate(days);
    expect(current).toBe(series.at(-1)?.tdee);
    expect(current).toMatchObject({
      quality: 'estimated',
      evidence: 'low',
      confidence: 'moderate',
      algorithmVersion: 'tdee-regression-v2',
    });
    expect(current).not.toHaveProperty('range');
    expect(current).not.toHaveProperty('rangeKind');
    expect(current?.basis).toMatch(/^42 days to 2026-03-23: 41 weigh-ins, 40 logged intakes; .*7700 kcal\/kg \(approximation\)$/);
  });

  it('has moderate confidence from 32 weigh-ins and 32 logged intakes, and never high', () => {
    expect(tdeeRegressionConfidence(32, 32)).toBe('moderate');
    expect(tdeeRegressionConfidence(31, 42)).toBe('low');
    expect(tdeeRegressionConfidence(42, 31)).toBe('low');
    expect(tdeeRegressionConfidence(42, 42)).toBe('moderate');
    expect(estimate(exactDays(42)).series.map((p) => p.tdee?.confidence ?? null)).toEqual(
      Array.from({ length: 42 }, (_, i) => (i < 13 ? null : i < 31 ? 'low' : 'moderate')),
    );
  });
});

describe('tdeeRegressionOn', () => {
  it('gives the TDEE of one day as the series does, from the days of its window alone', () => {
    const days: TdeeDay[] = Array.from({ length: 90 }, (_, i) => ({
      date: dayDate(i + 1),
      weightKg: reading(i % 3 === 1 ? null : 82 - i * 0.04 + Math.sin(i * 2)),
      intakeKcal: reading(i % 5 === 2 ? null : 2300 + ((i * 97) % 400)),
    }));
    const { series } = estimateEnergyRegressionV2(days, CONFIG, days.at(-1)?.date ?? START);
    expect(series.filter((p) => p.tdee !== null).length).toBeGreaterThan(70);
    for (const { date, tdee } of series) {
      const window = days.filter((d) => d.date > addDays(date, -TDEE_WINDOW_DAYS) && d.date <= date);
      expect(tdeeRegressionOn(window, CONFIG, date), date).toEqual(tdee);
    }
    expect(tdeeRegressionOn([], CONFIG, START)).toBeNull();
  });
});

describe('tdee-regression-v2: trend weight', () => {
  const trend = (weights: (number | null)[], alpha = CONFIG.alpha) => {
    const days = exactDays(weights.length, (n) => ({ weightKg: weights[n - 1] ?? null }));
    const { series } = estimateEnergyRegressionV2(days, { ...CONFIG, alpha }, dayDate(weights.length));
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

  it('is that of tdee-regression-v1, and so is the TDEE of the first 28 days', () => {
    const days = exactDays(60, (n) => ({
      weightKg: n % 6 === 0 ? null : exactWeight(n) + (n % 4) / 10,
      intakeKcal: n % 9 === 0 ? null : 2000 + (n % 7) * 100,
    }));
    const v1 = estimateEnergyRegressionV1(days, CONFIG, dayDate(60)).series;
    const v2 = estimate(days).series;
    expect(v2.map((p) => p.trendWeightKg)).toEqual(v1.map((p) => p.trendWeightKg));
    const values = (series: typeof v1 | typeof v2) => series.map((p) => p.tdee?.value ?? null);
    expect(values(v2).slice(0, 28)).toEqual(values(v1).slice(0, 28));
    expect(values(v2)[28]).not.toEqual(values(v1)[28]);
  });
});

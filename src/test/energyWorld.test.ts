// Checks the simulated world and the candidates themselves, so that a score in
// docs/plans/2026-12-28-tdee-fix.md §2 says something about the method and not
// about a mistake in the simulation.
import { describe, expect, it } from 'vitest';
import { addDays } from '../engines/calendar.ts';
import {
  calendarTrend,
  engineV1,
  engineV1Tdee,
  engineV2,
  engineV2Tdee,
  legacyTdee,
  regressionTdee,
  type LateRule,
} from './energyCandidates.ts';
import {
  isWeekend,
  LATE_PATTERNS,
  SCENARIOS,
  simulate,
  TRUE_KCAL_PER_KG,
  WORLD_START_DATE,
  withLateWeighIns,
  type Method,
  type WorldDay,
} from './energyWorld.ts';
import { expectClose } from './golden.ts';

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const seeds = Array.from({ length: 200 }, (_, i) => i + 1);

/** Days without any chance: a TDEE of 2700, 2200 eaten, and a weight on an exact line. */
function exactDays(count: number, change: (d: WorldDay) => Partial<WorldDay> = () => ({})): WorldDay[] {
  return Array.from({ length: count }, (_, i) => {
    const weightKg = 82 - (i * 500) / TRUE_KCAL_PER_KG;
    const day: WorldDay = {
      day: i + 1,
      date: addDays(WORLD_START_DATE, i),
      trueTdeeKcal: 2700,
      trueWeightKg: weightKg,
      eatenKcal: 2200,
      weighInKg: weightKg,
      late: false,
      loggedBeforeWeighInKg: 0,
      loggedIntakeKcal: 2200,
    };
    return { ...day, ...change(day) };
  });
}

/** The same day, weighed after food or drink. */
const late = (d: WorldDay, extraKg: number, loggedKg = extraKg): Partial<WorldDay> => ({
  weighInKg: d.trueWeightKg + extraKg,
  late: true,
  loggedBeforeWeighInKg: loggedKg,
});

const last = (method: Method, days: WorldDay[]) => method(days).at(-1) ?? NaN;

describe('simulated world', () => {
  it('gives the same person for the same seed, and another one for another seed', () => {
    expect(simulate(SCENARIOS.gaps, 7)).toEqual(simulate(SCENARIOS.gaps, 7));
    expect(simulate(SCENARIOS.gaps, 7)).not.toEqual(simulate(SCENARIOS.gaps, 8));
  });

  it('starts on a Monday', () => {
    expect(new Date(`${WORLD_START_DATE}T00:00:00Z`).getUTCDay()).toBe(1);
    expect([1, 5, 6, 7, 8, 13].map(isWeekend)).toEqual([false, false, true, true, false, true]);
  });

  it('changes the true weight by exactly what was eaten minus what was used', () => {
    const days = simulate(SCENARIOS.cut825, 3);
    const balance = days.slice(0, -1).reduce((sum, d) => sum + d.eatenKcal - d.trueTdeeKcal, 0);
    expect((days.at(-1)?.trueWeightKg ?? 0) - (days[0]?.trueWeightKg ?? 0)).toBeCloseTo(balance / TRUE_KCAL_PER_KG, 9);
  });

  it('has water noise of 0.5 kg, 0.6 correlated from day to day', () => {
    const noise = seeds.map((s) => simulate(SCENARIOS.maintain, s).map((d) => (d.weighInKg ?? NaN) - d.trueWeightKg));
    const variance = mean(noise.flat().map((n) => n ** 2));
    const products = noise.flatMap((n) => n.slice(1).map((v, i) => v * (n[i] ?? NaN)));
    expect(Math.sqrt(variance)).toBeCloseTo(0.5, 1);
    expect(mean(products) / variance).toBeCloseTo(0.6, 1);
  });

  it('changes nothing but the scale on late days, and logs a little more than the scale shows', () => {
    const [random] = LATE_PATTERNS;
    if (!random) throw new Error('No pattern');
    const errors: number[] = [];
    let lateDays = 0;
    for (const seed of seeds) {
      const without = simulate(SCENARIOS.cut550, seed);
      simulate(withLateWeighIns(SCENARIOS.cut550, random, 1), seed).forEach((d, i) => {
        expect((d.weighInKg ?? NaN) - (without[i]?.weighInKg ?? NaN)).toBeCloseTo(d.late ? 1 : 0, 9);
        expect(d.eatenKcal).toBe(without[i]?.eatenKcal);
        if (!d.late) return;
        lateDays += 1;
        errors.push(d.loggedBeforeWeighInKg - 1);
      });
    }
    expect(lateDays / (seeds.length * 70)).toBeCloseTo(0.25, 1);
    // 0.1 for sweat and breath, 0.125 for the toilet, less 0.075 not logged.
    expect(mean(errors)).toBeCloseTo(0.15, 1);
  });
});

// Written apart from each other from §3 of the plan, so an error in one shows.
describe.each([
  { name: 'tdee-regression-v1', windowDays: 28, engine: engineV1, engineTdee: engineV1Tdee },
  { name: 'tdee-regression-v2', windowDays: 42, engine: engineV2, engineTdee: engineV2Tdee },
])('$name and the candidate it comes from', ({ windowDays, engine, engineTdee }) => {
  const manyGaps = { ...SCENARIOS.gaps, name: 'Many gaps', gaps: { weighIns: 0.6, weekendIntakes: 1 } };

  it.each([SCENARIOS.cut825, SCENARIOS.waterSpike, SCENARIOS.cutStarts, SCENARIOS.gaps, manyGaps])(
    'give the same TDEE and trend weight: $name',
    (scenario) => {
      for (const seed of seeds.slice(0, 20)) {
        const days = simulate(scenario, seed);
        const tdee = regressionTdee(windowDays, true)(days);
        const trend = calendarTrend()(days);
        const points = engine(days);
        expect(points).toHaveLength(days.length);
        points.forEach((p, i) => {
          expectClose(p.tdee?.value ?? null, tdee[i] ?? null, `TDEE of day ${i + 1}, seed ${seed}`);
          expectClose(p.trendWeightKg, trend[i] ?? null, `trend of day ${i + 1}, seed ${seed}`);
        });
      }
    },
  );

  it('need only the days of the window for the TDEE of a day', () => {
    const days = simulate(SCENARIOS.gaps, 1);
    expect(engineTdee(days, 60).slice(59)).toEqual(engineTdee(days).slice(59));
  });
});

describe('candidates', () => {
  it('find the exact TDEE on an exact line', () => {
    expect(last(regressionTdee(28, false), exactDays(28))).toBeCloseTo(2700, 6);
    expect(last(regressionTdee(28, true), exactDays(28))).toBeCloseTo(2700, 6);
    expect(last(regressionTdee(21, true), exactDays(28))).toBeCloseTo(2700, 6);
  });

  it('answer after 10 weigh-ins and 13 days between the first and the last', () => {
    expect(regressionTdee(28, true)(exactDays(14)).map((v) => v !== null)).toEqual(
      Array.from({ length: 14 }, (_, i) => i === 13),
    );
    const nineWeighIns = exactDays(28, (d) => (d.day <= 19 ? { weighInKg: null } : {}));
    expect(last(regressionTdee(28, true), nineWeighIns)).toBeNaN();
  });

  // Checked by hand: slope change = extra × distance from the middle of the
  // window ÷ 1827 (the sum of squared distances of 28 days), × 7700 kcal/kg.
  it.each([
    { what: 'one coffee on the last day', isLate: (day: number) => day === 28, kcal: -14.2 },
    { what: 'a coffee every day of the last two weeks', isLate: (day: number) => day > 14, kcal: -103.3 },
    { what: 'a coffee every day', isLate: () => true, kcal: 0 },
  ])('28 days: $what moves the TDEE by $kcal kcal', ({ isLate, kcal }) => {
    const days = exactDays(28, (d) => (isLate(d.day) ? late(d, 0.25) : {}));
    expect(last(regressionTdee(28, false), days) - 2700).toBeCloseTo(kcal, 1);
    expect(last(regressionTdee(28, false, 'subtract'), days) - 2700).toBeCloseTo(0, 6);
  });

  it('v0: one coffee on the last day moves the TDEE by 27.5 kcal', () => {
    const withCoffee = exactDays(60, (d) => (d.day === 60 ? late(d, 0.25) : {}));
    expect(last(legacyTdee(), withCoffee) - last(legacyTdee(), exactDays(60))).toBeCloseTo(-27.5, 6);
  });

  it('skip and count less move the TDEE less than keep', () => {
    const days = exactDays(28, (d) => (d.day === 28 ? late(d, 1) : {}));
    const error = (rule: LateRule) => Math.abs(last(regressionTdee(28, false, rule), days) - 2700);
    expect(error('skip')).toBeCloseTo(0, 6);
    expect(error('less')).toBeGreaterThan(0);
    expect(error('less')).toBeLessThan(error('keep'));
  });

  it('new trend: a reading after a gap of n days counts 1 − 0.9^n', () => {
    const flat = (weighIns: (number | null)[]) =>
      exactDays(weighIns.length).map((d, i) => ({ ...d, weighInKg: weighIns[i] ?? null }));
    expect(last(calendarTrend(), flat([80, 81]))).toBeCloseTo(80.1, 9);
    expect(last(calendarTrend(), flat([80, null, null, 81]))).toBeCloseTo(80 + (1 - 0.9 ** 3), 9);
    expect(calendarTrend()(flat([null, 80, null]))).toEqual([null, 80, 80]);
  });

  it('new trend: a late weigh-in that counts less leaves its waiting time to the next one', () => {
    const days = exactDays(3, (d) => ({ weighInKg: [80, 81, 80][d.day - 1] ?? null, late: d.day === 2 }));
    const second = 80 + (1 - 0.9 ** 0.25);
    expect(calendarTrend('less')(days)[1]).toBeCloseTo(second, 9);
    expect(calendarTrend('less')(days)[2]).toBeCloseTo(80 + (second - 80) * 0.9 ** 1.75, 9);
  });
});

// Checks the bands of docs/plans/2026-12-28-tdee-fix.md §10 themselves: the
// formula against a direct count, then how often each band holds the truth.
import { describe, expect, it } from 'vitest';
import { BAND_LEVELS, estimateWithBands, scatterAround, scoreBands, studentQuantile } from './energyBand.ts';
import { regressionTdee } from './energyCandidates.ts';
import {
  DRIFT_SCENARIOS,
  fourWeeksLater,
  SCENARIOS,
  simulate,
  WATER_NOISE_CORRELATION,
  WATER_NOISE_SD_KG,
} from './energyWorld.ts';
import { expectClose } from './golden.ts';

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Plain least squares, written apart from the engine. */
function slopeOf(points: readonly { day: number; weightKg: number }[]): number {
  const meanDay = mean(points.map((p) => p.day));
  return (
    points.reduce((sum, p) => sum + (p.day - meanDay) * p.weightKg, 0) /
    points.reduce((sum, p) => sum + (p.day - meanDay) ** 2, 0)
  );
}

describe('band', () => {
  // Two-sided 80 % and 90 % quantiles from a printed table of Student's t.
  it.each([
    { freedom: 3, t80: 1.638, t90: 2.353 },
    { freedom: 5, t80: 1.476, t90: 2.015 },
    { freedom: 10, t80: 1.372, t90: 1.812 },
    { freedom: 30, t80: 1.31, t90: 1.697 },
  ])('has the quantiles of Student’s t with $freedom degrees of freedom', ({ freedom, t80, t90 }) => {
    expect(Math.abs(studentQuantile(BAND_LEVELS[80], freedom) / t80 - 1)).toBeLessThan(0.01);
    expect(Math.abs(studentQuantile(BAND_LEVELS[90], freedom) / t90 - 1)).toBeLessThan(0.01);
  });

  it('without correlation is the textbook formula of a line', () => {
    const points = [80, 81, 80.5, 82, 80, 81.5].map((weightKg, i) => ({ day: i * 2, weightKg }));
    const slope = slopeOf(points);
    const meanKg = mean(points.map((p) => p.weightKg));
    const residuals = points.map((p) => p.weightKg - meanKg - slope * (p.day - 5));
    const spread = points.reduce((sum, p) => sum + (p.day - 5) ** 2, 0);
    const textbook = Math.sqrt(residuals.reduce((sum, r) => sum + r * r, 0) / 4 / spread);
    expect(scatterAround(points, slope).slopeSd(0)).toBeCloseTo(textbook, 9);
  });

  // 1,000 people whose noise is known: how far their slopes really scatter.
  it('with the right correlation gives the real scatter of the slope, also with gaps', () => {
    const errors: number[] = [];
    const claimed: number[] = [];
    for (let seed = 1; seed <= 1000; seed++) {
      const points = simulate({ ...SCENARIOS.maintain, to: 28 }, seed)
        .filter((d) => d.day % 7 !== 3 && d.day % 7 !== 4)
        .map((d) => ({ day: d.day, weightKg: (d.weighInKg ?? NaN) - d.trueWeightKg }));
      const slope = slopeOf(points);
      errors.push(slope);
      claimed.push(scatterAround(points, slope).slopeSd(WATER_NOISE_CORRELATION));
    }
    const real = Math.sqrt(mean(errors.map((e) => e * e)));
    expect(Math.sqrt(mean(claimed.map((c) => c * c))) / real).toBeCloseTo(1, 1);
    expect(real).toBeLessThan(WATER_NOISE_SD_KG);
  });

  it('goes around the TDEE of the method of §3', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const days = simulate(SCENARIOS.gaps, seed);
      const tdee = regressionTdee(42, true)(days, days.length).at(-1) ?? null;
      expectClose(estimateWithBands(days, 42)?.tdeeKcal ?? null, tdee, `seed ${seed}`);
    }
  });

  it('is wider when a part of the food is not logged', () => {
    const days = simulate(SCENARIOS.cut550, 1);
    const withGaps = days.map((d) => (d.day % 2 === 0 ? { ...d, loggedIntakeKcal: null } : d));
    const width = (logged: typeof days) => estimateWithBands(logged, 42)?.halfWidthKcal('Own scatter', 80) ?? NaN;
    expect(width(withGaps)).toBeGreaterThan(width(days));
    expect(width(withGaps)).toBeLessThan(width(days) + 200);
  });

  it('gives no band without a TDEE', () => {
    expect(estimateWithBands(simulate({ ...SCENARIOS.maintain, to: 13 }, 1), 42)).toBeNull();
  });
});

// The full numbers are in §10 of the plan (tools/compare-tdee.ts, 600 people).
describe('how often the band of a 42-day window holds the true TDEE', () => {
  const score = (scenario: Parameters<typeof scoreBands>[0]) => scoreBands(fourWeeksLater(scenario), 42, 300, 7).bands;

  it('the textbook formula says 80 % and holds it about half of the time', () => {
    expect(score(SCENARIOS.cut550).Textbook[80].holds).toBeLessThan(0.55);
  });

  it.each([SCENARIOS.cut550, SCENARIOS.gaps])('the own scatter comes close to what it says: $name', (scenario) => {
    const own = score(scenario)['Own scatter'];
    expect(own[80].holds).toBeGreaterThan(0.75);
    expect(own[80].holds).toBeLessThan(0.85);
    expect(own[90].holds).toBeGreaterThan(0.84);
    expect(own[90].holds).toBeLessThan(0.94);
  });

  it('a TDEE that wanders needs the allowance', () => {
    const bands = score(DRIFT_SCENARIOS.wanderCut);
    expect(bands['Own scatter'][80].holds).toBeLessThan(0.75);
    expect(bands['Own scatter + allowance'][80].holds).toBeGreaterThan(0.75);
  });
});

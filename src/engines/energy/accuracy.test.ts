// How close the energy engine comes to a TDEE that is known, on simulated
// people (docs/plans/2026-12-28-tdee-fix.md §2 and §5). The golden parity test
// compares legacy-ewma-v0 with Trenda, not with the truth.
//
// The numbers are those of §2 for the same 600 people. A change of the
// simulated world moves them: run tools/compare-tdee.ts and update both.
import { describe, expect, it } from 'vitest';
import { legacyTdee } from '../../test/energyCandidates.ts';
import { deficitWhenEatingTheTarget, SCENARIOS, scoreMethods, trueTdee, type Scenario } from '../../test/energyWorld.ts';
import { calculateTargets } from './legacy-ewma-v0/calculateTargets.ts';
import { LEGACY_DEFAULT_CONFIG } from './legacy-ewma-v0/config.ts';

const RUNS = 600;
/** The runs are the same each time, so this only allows for rounding. */
const TOLERANCE_KCAL = 2;

function expectNear(actual: number, expected: number, label: string) {
  expect(Math.abs(actual - expected), `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(TOLERANCE_KCAL);
}

const scoreLegacy = (scenario: Scenario) => scoreMethods(scenario, { v0: legacyTdee() }, trueTdee, RUNS).v0;

describe('legacy-ewma-v0 against a known TDEE of 2700 kcal', () => {
  it.each([
    { scenario: SCENARIOS.maintain, bias: 3, meanAbsError: 160 },
    { scenario: SCENARIOS.bulk275, bias: 9, meanAbsError: 146 },
  ])('is right on average: $scenario.name', ({ scenario, bias, meanAbsError }) => {
    const score = scoreLegacy(scenario);
    expectNear(score.bias, bias, 'bias');
    expectNear(score.meanAbsError, meanAbsError, 'mean absolute error');
  });

  // Not wanted, but v0 stays as Trenda had it (rule 5): low weigh-ins on a cut
  // are damped as outliers, so the trend falls too slowly (§1 of the plan).
  it.each([
    { scenario: SCENARIOS.cut550, bias: -139, meanAbsError: 157 },
    { scenario: SCENARIOS.cut825, bias: -381, meanAbsError: 381 },
    { scenario: SCENARIOS.cutStarts, bias: -110, meanAbsError: 149 },
    { scenario: SCENARIOS.firstWeeks, bias: -177, meanAbsError: 193 },
    { scenario: SCENARIOS.gaps, bias: -168, meanAbsError: 179 },
    { scenario: SCENARIOS.waterSpike, bias: -318, meanAbsError: 320 },
  ])('known flaw, reads too low: $scenario.name', ({ scenario, bias, meanAbsError }) => {
    const score = scoreLegacy(scenario);
    expectNear(score.bias, bias, 'bias');
    expectNear(score.meanAbsError, meanAbsError, 'mean absolute error');
  });

  it('known flaw: eating the target of a 550 kcal cut becomes a deficit of almost 1,100 kcal', () => {
    const target = (tdeeKcal: number, goalOffsetKcal: number) =>
      calculateTargets(tdeeKcal, goalOffsetKcal, LEGACY_DEFAULT_CONFIG.calFloor)?.targetKcal ?? NaN;
    const deficits = deficitWhenEatingTheTarget(legacyTdee(), -550, target, 10, 400);
    [661, 757, 789, 875, 972, 1051, 1085, 1070, 1011, 915].forEach((expected, i) => {
      expectNear(deficits[i] ?? NaN, expected, `week ${i + 1}`);
    });
  });
});

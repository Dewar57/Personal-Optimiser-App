import { describe, expect, it } from 'vitest';
import { loadGolden } from '../../../test/golden.ts';
import { loadLegacyEngine } from '../../../test/legacyReference.ts';
import { calculateTargets } from './calculateTargets.ts';

const golden = loadGolden();
const legacy = loadLegacyEngine().MathEngine;

describe('calculateTargets: golden parity (legacy-ewma-v0)', () => {
  golden.calculateTargets.forEach(({ input, output }, i) => {
    const title = `case ${i}: ${JSON.stringify(input)}`;
    if (input.shiftPercent !== 0) {
      // D19: the weekend calorie shift is removed and not ported.
      it.skip(`${title} (D19: weekend shift removed)`, () => undefined);
      return;
    }
    it(title, () => {
      const actual = calculateTargets(input.tdee, input.goalOffset, input.calFloor);
      expect(output.weekdayTarget).toBe(output.weekendTarget);
      expect(actual?.targetKcal).toBe(output.weekdayTarget);
      // A3: structured warning; present exactly when legacy warned.
      expect(actual?.warning !== null).toBe(output.warning !== null);
      if (actual?.warning) expect(actual.warning).toEqual({ code: 'cal-floor-applied', floorKcal: input.calFloor });
    });
  });
});

describe('calculateTargets: differential tests against Trenda source (shift 0)', () => {
  const tdees = [null, 0, Number.NaN, 1200, 1499.4, 1949.5, 2049.49, 2050.5, 2600, 3124.7];
  const offsets = [-750, -550, -500, -250, 0, 150, 300];
  const floors = [1200, 1500, 1800];
  it('agrees on target and on whether a warning is raised', () => {
    for (const tdee of tdees) {
      for (const offset of offsets) {
        for (const floor of floors) {
          const label = JSON.stringify({ tdee, offset, floor });
          const expected = legacy.calculateTargets(tdee, offset, 0, floor);
          const actual = calculateTargets(tdee, offset, floor);
          if (expected === null) {
            expect(actual, label).toBeNull();
            continue;
          }
          expect(expected.weekdayTarget, label).toBe(expected.weekendTarget);
          expect(actual?.targetKcal, label).toBe(expected.weekdayTarget);
          expect(actual?.warning !== null, label).toBe(expected.warning !== null);
        }
      }
    }
  });
});

describe('calculateTargets: behaviour', () => {
  it('rejects a non-integer floor', () => {
    expect(() => calculateTargets(2500, -500, 1500.5)).toThrow(RangeError);
  });

  it('raises the target to the floor with a structured warning', () => {
    expect(calculateTargets(1900, -550, 1500)).toEqual({
      targetKcal: 1500,
      warning: { code: 'cal-floor-applied', floorKcal: 1500 },
    });
  });
});

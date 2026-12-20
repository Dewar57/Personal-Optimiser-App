import { describe, expect, it } from 'vitest';
import { approxWeeklyChangeKg, GOAL_PRESETS_KCAL } from './goal.ts';

describe('approxWeeklyChangeKg', () => {
  it("reproduces Trenda's preset labels at 7700 kcal/kg", () => {
    expect(GOAL_PRESETS_KCAL.map((g) => approxWeeklyChangeKg(g, 7700).value)).toEqual([0, -0.25, -0.5, -0.75, -1, 0.25]);
  });

  it('is a low-confidence approximation, not a measurement', () => {
    const e = approxWeeklyChangeKg(-550, 7700);
    expect(e).toMatchObject({ quality: 'assumed', evidence: 'low', confidence: 'low', algorithmVersion: 'legacy-ewma-v0' });
    expect(e.basis).toMatch(/7700 kcal\/kg, an approximation/);
    expect(e.basis).toMatch(/not a forecast/);
    expect(e.basis).toMatch(/water, glycogen and adaptation/);
  });

  it('follows a custom energy density', () => {
    const e = approxWeeklyChangeKg(-500, 7000);
    expect(e.value).toBe(-0.5);
    expect(e.basis).toMatch(/7000 kcal\/kg/);
  });

  it('rejects a non-positive density', () => {
    expect(() => approxWeeklyChangeKg(-550, 0)).toThrow(RangeError);
    expect(() => approxWeeklyChangeKg(Number.NaN, 7700)).toThrow(RangeError);
  });
});

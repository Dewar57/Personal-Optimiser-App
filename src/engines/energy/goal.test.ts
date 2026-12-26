import { describe, expect, it } from 'vitest';
import { approxWeeklyChangeKg, GOAL_PRESETS_KCAL, goalFitsWeight, weeklyChangePct } from './goal.ts';

describe('approxWeeklyChangeKg', () => {
  it("reproduces Trenda's preset labels at 7700 kcal/kg, and gives 0.5 kg for +550", () => {
    expect(GOAL_PRESETS_KCAL.map((g) => approxWeeklyChangeKg(g, 7700).value)).toEqual([0, -0.25, -0.5, -0.75, -1, 0.25, 0.5]);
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

describe('goals and body weight (goal-rate-v1)', () => {
  const offered = (weightKg: number, density = 7700) => GOAL_PRESETS_KCAL.filter((g) => goalFitsWeight(g, density, weightKg));

  it('gives the weekly change as a share of the weight, with low evidence', () => {
    const e = weeklyChangePct(-550, 7700, 80);
    expect(e.value).toBeCloseTo(-0.625, 9);
    expect(e).toMatchObject({ quality: 'assumed', evidence: 'low', confidence: 'low', algorithmVersion: 'goal-rate-v1' });
    expect(e.basis).toMatch(/share of the trend weight; 7700 kcal\/kg, an approximation/);
  });

  it('lists goals up to 1 % loss and 0.5 % gain per week', () => {
    expect(offered(60)).toEqual([0, -275, -550, 275]);
    expect(offered(80)).toEqual([0, -275, -550, -825, 275]);
    expect(offered(110)).toEqual([0, -275, -550, -825, -1100, 275, 550]);
  });

  it('still lists a goal exactly at the limit', () => {
    expect(offered(100)).toEqual([...GOAL_PRESETS_KCAL]);
    expect(offered(99.9)).toEqual([0, -275, -550, -825, 275]);
    expect(offered(75)).toContain(-825);
    expect(offered(74.9)).not.toContain(-825);
  });

  it('follows a custom energy density, and always lists maintain', () => {
    expect(offered(80, 6000)).not.toContain(-825);
    expect(offered(30)).toContain(0);
  });

  it('rejects a weight that is not positive', () => {
    expect(() => weeklyChangePct(-550, 7700, 0)).toThrow(RangeError);
  });
});

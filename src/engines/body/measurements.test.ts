import { describe, expect, it } from 'vitest';
import { SITE_KEYS } from '../../types/body.ts';
import { differenceCm, meanCm, measureAgainAboveCm, shouldMeasureAgain } from './measurements.ts';

describe('tape readings of a site', () => {
  it('have a mean and a difference without float noise', () => {
    expect(meanCm([84.5, 84.9])).toBe(84.7);
    expect(meanCm([84.5, 84.6])).toBe(84.55);
    expect(differenceCm([84.5, 84.9])).toBe(0.4);
    expect(differenceCm([84.9, 84.5])).toBe(0.4);
    expect(differenceCm([84.5, 84.5])).toBe(0);
  });

  it('one reading is its own mean and has no difference', () => {
    expect(meanCm([36.2])).toBe(36.2);
    expect(differenceCm([36.2])).toBeNull();
    expect(shouldMeasureAgain('waist', [36.2])).toBe(false);
  });

  it('are asked for again above 1.0 cm at the torso and above 0.5 cm at a limb, not at the limit', () => {
    expect(SITE_KEYS.filter((site) => measureAgainAboveCm(site) === 1)).toEqual(['waist', 'chest', 'shoulders']);
    for (const site of SITE_KEYS) {
      const limit = measureAgainAboveCm(site);
      // Tenths that binary fractions cannot hold.
      for (const from of [40.1, 41.3, 57.7]) {
        expect(shouldMeasureAgain(site, [from, Number((from + limit).toFixed(1))]), site).toBe(false);
        expect(shouldMeasureAgain(site, [Number((from + limit).toFixed(1)), from]), site).toBe(false);
        expect(shouldMeasureAgain(site, [from, Number((from + limit + 0.1).toFixed(1))]), site).toBe(true);
      }
    }
  });
});

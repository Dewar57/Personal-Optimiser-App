import { describe, expect, it } from 'vitest';
import { SITE_KEYS } from '../../types/body.ts';
import {
  changeSinceFirst,
  differenceCm,
  meanCm,
  measureAgainAboveCm,
  methodChangedOn,
  shouldMeasureAgain,
  usualDifference,
  type SiteDay,
} from './measurements.ts';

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

describe('the history of a site', () => {
  const day = (n: number, cm: number, apart: number | null = null): SiteDay => ({ date: `2026-12-0${String(n)}`, cm, differenceCm: apart });

  it('changes from the first to the last day, whatever lies between, without float noise', () => {
    expect(changeSinceFirst([day(1, 84.85), day(3, 90), day(8, 84.2)])).toEqual({ cm: -0.65, firstDate: '2026-12-01', lastDate: '2026-12-08' });
    expect(changeSinceFirst([day(1, 84.1), day(2, 84.4)])?.cm).toBe(0.3);
    expect(changeSinceFirst([day(1, 84), day(2, 84)])?.cm).toBe(0);
  });

  it('has no change with no day or one', () => {
    expect(changeSinceFirst([])).toBeNull();
    expect(changeSinceFirst([day(1, 84)])).toBeNull();
  });

  it('has a usual difference from the days with two readings only', () => {
    expect(usualDifference([day(1, 84, 0.4), day(2, 84), day(3, 84, 0), day(4, 84, 0.6)])).toEqual({ cm: 0.33, days: 3 });
    expect(usualDifference([day(1, 84)])).toBeNull();
    expect(usualDifference([])).toBeNull();
  });

  it('marks the first day with the new method after days with the old one', () => {
    const days = (text: string) => text.split('').map((c, i) => ({ date: `2026-12-0${String(i + 1)}`, isOld: c === 'o' }));
    expect(methodChangedOn(days('oonn'))).toBe('2026-12-03');
    expect(methodChangedOn(days('nono'))).toBe('2026-12-03');
    for (const text of ['', 'oo', 'nn', 'no']) expect(methodChangedOn(days(text)), text).toBeNull();
  });
});

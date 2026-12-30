import { describe, expect, it } from 'vitest';
import { isSubPage } from './subPages.ts';

describe('isSubPage', () => {
  it('gives every page below Food, a workout, an exercise, the goal and Settings a ‹', () => {
    for (const path of ['add', 'add/lunch', 'scan', 'quick', 'copy', 'library', 'supplements', 'supplement/s1', 'amount/f1', 'entry/e1', 'recipe/new', 'recipe/new/food/a/b', 'edit/f1/amount']) {
      expect(isSubPage('food', path), path).toBe(true);
    }
    expect(isSubPage('train', 'history/w1')).toBe(true);
    expect(isSubPage('train', 'exercise/x')).toBe(true);
    expect(isSubPage('body', 'goal')).toBe(true);
    expect(isSubPage('body', 'measure')).toBe(true);
    expect(isSubPage('body', 'tape')).toBe(true);
    expect(isSubPage('body', 'cards')).toBe(true);
    expect(isSubPage('today', 'cards')).toBe(true);
    expect(isSubPage('today', 'supplement/s1')).toBe(true);
    expect(isSubPage('today', 'supplement-entry/2026-12-30-s1')).toBe(true);
    expect(isSubPage('settings', '')).toBe(true);
  });

  it('keeps the bar on the tabs, the sections of Train and the workout', () => {
    expect(isSubPage('today', '')).toBe(false);
    expect(isSubPage('food', '')).toBe(false);
    expect(isSubPage('body', '')).toBe(false);
    for (const path of ['', 'routines', 'history', 'volume', 'library', 'workout']) expect(isSubPage('train', path), path).toBe(false);
  });

  it('shows the main page for an address it does not know', () => {
    expect(isSubPage('food', 'nope')).toBe(false);
    // Without an id there is nothing to open.
    expect(isSubPage('food', 'amount')).toBe(false);
    expect(isSubPage('food', 'supplement')).toBe(false);
    expect(isSubPage('today', 'supplement')).toBe(false);
  });
});

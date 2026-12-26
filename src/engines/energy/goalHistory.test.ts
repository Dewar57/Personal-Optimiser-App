import { describe, expect, it } from 'vitest';
import { goalOn, nextChangeDate, type Goal, type GoalChange } from './goalHistory.ts';

const before: Goal = { goalOffsetKcal: -550, proteinGPerKgRange: [1.6, 2] };
const maintain: GoalChange = { date: '2026-12-10', goalOffsetKcal: 0, proteinGPerKgRange: [1.6, 2] };
const bulk: GoalChange = { date: '2026-12-20', goalOffsetKcal: 275, proteinGPerKgRange: [1.8, 2.2] };
const offsetOn = (date: string, changes: readonly GoalChange[]) => goalOn(date, changes, before).goalOffsetKcal;

describe('goalOn', () => {
  it('is the goal before the first change when there is no change', () => {
    expect(goalOn('2026-12-20', [], before)).toEqual(before);
  });

  it('changes on the day of the change, not a day earlier or later', () => {
    expect(offsetOn('2026-12-09', [maintain])).toBe(-550);
    expect(offsetOn('2026-12-10', [maintain])).toBe(0);
    expect(offsetOn('2026-12-11', [maintain])).toBe(0);
  });

  it('holds until the next change, whatever the order of the list', () => {
    for (const changes of [[maintain, bulk], [bulk, maintain]]) {
      expect(['2026-12-09', '2026-12-19', '2026-12-20', '2027-06-01'].map((d) => offsetOn(d, changes))).toEqual([-550, 0, 275, 275]);
    }
  });

  it('gives both parts of the goal and nothing else', () => {
    expect(goalOn('2026-12-20', [bulk], before)).toEqual({ goalOffsetKcal: 275, proteinGPerKgRange: [1.8, 2.2] });
  });
});

describe('nextChangeDate', () => {
  it('is the first change after the day, or null', () => {
    expect(nextChangeDate('2026-12-01', [bulk, maintain])).toBe('2026-12-10');
    expect(nextChangeDate('2026-12-10', [bulk, maintain])).toBe('2026-12-20');
    expect(nextChangeDate('2026-12-20', [bulk, maintain])).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { newDay } from '../storage/dayValues.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import { tapeDay } from '../test/logRefitFixtures.ts';
import { buildTapeView, waistByDate } from './tape-view.ts';

const TODAY = '2026-12-28';
const oldWaist = (date: string, value: number): DayLog => ({ ...newDay(date, 'Europe/Prague'), waistCm: { value, quality: 'measured', source: 'manual' } });
const armDay = { ...tapeDay, date: '2026-12-26', sites: { upperArmLeft: { readingsCm: [36], quality: 'measured', source: 'manual' } } } satisfies typeof tapeDay;

describe('waistByDate', () => {
  it('has the mean of the new readings, and an old value only where there is no new one', () => {
    const waists = waistByDate([tapeDay, armDay], [oldWaist('2026-12-01', 86), oldWaist(tapeDay.date, 90), oldWaist(armDay.date, 85), newDay('2026-12-02', 'Europe/Prague')]);
    expect(Object.fromEntries(waists)).toEqual({
      '2026-12-01': { cm: 86, isOld: true },
      [tapeDay.date]: { cm: 84.7, isOld: false },
      [armDay.date]: { cm: 85, isOld: true },
    });
  });
});

describe('buildTapeView', () => {
  it('names the last measuring day and the last waist, which can be older', () => {
    expect(buildTapeView([tapeDay, armDay], [], TODAY)).toEqual({ lastDate: '2026-12-26', daysAgo: 2, waist: { date: '2026-12-20', cm: 84.7, isOld: false } });
    expect(buildTapeView([armDay], [], TODAY)?.waist).toBeNull();
  });

  it('counts an old waist, and nothing after today', () => {
    expect(buildTapeView([], [oldWaist('2026-12-01', 86)], TODAY)).toEqual({ lastDate: '2026-12-01', daysAgo: 27, waist: { date: '2026-12-01', cm: 86, isOld: true } });
    expect(buildTapeView([{ ...tapeDay, date: '2026-12-29' }], [], TODAY)).toBeNull();
    expect(buildTapeView([], [newDay(TODAY, 'Europe/Prague')], TODAY)).toBeNull();
  });
});

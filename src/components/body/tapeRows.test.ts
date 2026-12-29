import { describe, expect, it } from 'vitest';
import { buildTapeHistory } from '../../adapters/tape-view.ts';
import type { BodyMeasurement } from '../../storage/schema/body.ts';
import { tapeDay } from '../../test/logRefitFixtures.ts';
import { GROUPS } from './measureForm.ts';
import { cmTicks, dayTicks, nameInList, tapeRows, type TapeRow } from './tapeRows.ts';

const site = (cm: number) => ({ readingsCm: [cm] as [number], quality: 'measured' as const, source: 'manual' as const });
const row = (day: number, cm: number): TapeRow => ({ date: '', day, cm: { waist: cm } });

describe('the rows of a place', () => {
  it('put left and right of a day in one row, and leave out the side that was not measured', () => {
    const days: BodyMeasurement[] = [
      { ...tapeDay, date: '2026-12-02', sites: { calfRight: site(38) } },
      { ...tapeDay, date: '2026-12-05', sites: { calfLeft: site(37.5), calfRight: site(38.1) } },
    ];
    const calf = GROUPS.flatMap((g) => g.places).find((p) => p.place === 'calf');
    const rows = calf && tapeRows(calf, buildTapeHistory(days, [], '2026-12-28'));
    expect(rows?.map(({ date, cm }) => [date, cm])).toEqual([
      ['2026-12-02', { calfRight: 38 }],
      ['2026-12-05', { calfLeft: 37.5, calfRight: 38.1 }],
    ]);
    expect((rows?.[1]?.day ?? 0) - (rows?.[0]?.day ?? 0)).toBe(3);
  });
});

describe('the axes', () => {
  it('have whole centimetres around all points, in at most eight ticks', () => {
    expect(cmTicks([row(1, 84.7)]).ticks).toEqual([84, 85]);
    expect(cmTicks([row(1, 84)]).ticks).toEqual([83, 84, 85]);
    for (const span of [0, 1, 5, 9, 14, 40, 90, 150]) {
      const { domain, ticks } = cmTicks([row(1, 45.5), row(2, 45.5 + span)]);
      expect(domain[0]).toBeLessThan(45.5);
      expect(domain[1]).toBeGreaterThan(45.5 + span);
      expect(ticks.length).toBeLessThanOrEqual(8);
    }
  });

  it('have at most four different days, the first and the last among them', () => {
    expect(dayTicks([row(10, 84)])).toEqual([10]);
    expect(dayTicks([row(10, 84), row(11, 84)])).toEqual([10, 11]);
    expect(dayTicks([row(10, 84), row(12, 84), row(110, 84)])).toEqual([10, 43, 77, 110]);
  });
});

it('names a place inside a list without a comma of its own', () => {
  expect(['chest', 'upperArmFlexed'].map((p) => nameInList(p as 'chest'))).toEqual(['chest', 'upper arm (flexed)']);
});

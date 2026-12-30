import { describe, expect, it } from 'vitest';
import type { SupplementEntry } from '../storage/schema/supplement.ts';
import { creatine, focusPill, focusSkipped, focusTaken } from '../test/logRefitFixtures.ts';
import { buildSupplementDay, type SupplementDay } from './supplement-day.ts';

const DAY = focusTaken.date;
const magnesium = { ...creatine, id: 'magnesium', name: 'Hořčík', daily: false };
const names = ({ rows, open, others }: SupplementDay) => ({
  rows: rows.map((r) => (r.kind === 'open' ? `${r.supplement.name}: not logged` : `${r.entry.name}: ${r.entry.status}`)),
  open: open.map((s) => s.id),
  others: others.map((s) => s.id),
});

describe('buildSupplementDay', () => {
  it('shows taken, skipped and not logged as three states', () => {
    const library = [magnesium, focusPill, creatine];
    expect(names(buildSupplementDay(DAY, library, []))).toEqual({
      rows: ['Kofein s L-theaninem: not logged', 'Kreatin: not logged'],
      open: [focusPill.id, 'creatine'],
      others: ['magnesium'],
    });
    const skipped: SupplementEntry = { ...focusSkipped, id: `${DAY}-creatine`, date: DAY, supplementId: 'creatine', name: 'Kreatin' };
    // The entry of another day is not part of it.
    expect(names(buildSupplementDay(DAY, library, [skipped, focusTaken, focusSkipped]))).toEqual({
      rows: ['Kofein s L-theaninem: taken', 'Kreatin: skipped'],
      open: [],
      // A second dose of a daily one is logged from there.
      others: ['magnesium', focusPill.id, 'creatine'],
    });
  });

  it('lists the doses of one supplement by time, one without a time last', () => {
    const at = (id: string, time: string | null) => ({ ...focusTaken, id, time });
    const { rows } = buildSupplementDay(DAY, [focusPill], [at('c', null), at('b', '18:00'), at('a', '07:00')]);
    expect(rows.map((r) => r.kind === 'entry' && r.entry.id)).toEqual(['a', 'b', 'c']);
  });

  it('offers no archived one, but keeps its entry', () => {
    const day = buildSupplementDay(DAY, [{ ...focusPill, archived: true }], [focusTaken]);
    expect(names(day)).toEqual({ rows: ['Kofein s L-theaninem: taken'], open: [], others: [] });
    expect(buildSupplementDay('2026-12-19', [{ ...focusPill, archived: true }], [focusTaken])).toEqual({ rows: [], open: [], others: [] });
  });

  it('does not judge a past day by the daily setting of now', () => {
    // No longer daily: a day without an entry does not mention it; one with an entry keeps it.
    const library = [{ ...focusPill, daily: false }];
    expect(names(buildSupplementDay('2026-12-19', library, [focusTaken])).rows).toEqual([]);
    expect(names(buildSupplementDay(DAY, library, [focusTaken])).rows).toEqual(['Kofein s L-theaninem: taken']);
  });
});

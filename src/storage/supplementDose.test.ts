import { describe, expect, it } from 'vitest';
import { creatine, focusPill, focusTaken } from '../test/logRefitFixtures.ts';
import { SupplementEntrySchema } from './schema/supplement.ts';
import { takenEntry, withDose } from './supplementDose.ts';

const DAY = { date: focusTaken.date, timeZone: focusTaken.timeZone };

describe('takenEntry', () => {
  it('gives the label value back from a value stored per unit, unrounded', () => {
    const pill = { ...focusPill, usualDose: 3, caffeineMgPerUnit: 100 / 3, ingredients: [{ name: 'L-theanin', perUnit: 200 / 3, unit: 'mg' as const }] };
    const entry = takenEntry(pill, DAY, { id: 'a', dose: 3, time: null });
    expect(entry).toMatchObject({ caffeineMg: 100, ingredients: [{ name: 'L-theanin', dose: 200, unit: 'mg' }], time: null });
    expect(SupplementEntrySchema.parse(entry)).toEqual(entry);
  });

  it('keeps a stated 0 a 0 and what is not known not known', () => {
    const caffeineOf = (caffeineMgPerUnit?: number | null) =>
      takenEntry(caffeineMgPerUnit === undefined ? creatine : { ...creatine, caffeineMgPerUnit }, DAY, { id: 'a', dose: 5, time: null }).caffeineMg;
    expect([caffeineOf(), caffeineOf(null), caffeineOf(0)]).toEqual([null, null, 0]);
    expect(takenEntry(creatine, DAY, { id: 'a', dose: 5, time: null })).not.toHaveProperty('ingredients');
  });
});

describe('withDose', () => {
  it('scales the values of the entry, not those of the supplement now', () => {
    expect(withDose(focusTaken, 3)).toEqual({ ...focusTaken, dose: 3, caffeineMg: 300, ingredients: [{ name: 'L-theanin', dose: 600, unit: 'mg' }] });
    expect(withDose({ ...focusTaken, caffeineMg: null }, 1).caffeineMg).toBeNull();
  });

  it('changes nothing for the same dose', () => {
    const odd = { ...focusTaken, dose: 3, caffeineMg: 0.1 + 0.2 };
    expect(withDose(odd, 3)).toEqual(odd);
  });
});

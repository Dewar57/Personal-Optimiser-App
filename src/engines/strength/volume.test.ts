import { describe, expect, it } from 'vitest';
import type { Effort } from '../../types/strength.ts';
import { weeklyVolume, type VolumeExerciseInput, type VolumeWorkoutInput } from './volume.ts';

const bench: VolumeExerciseInput = { id: 'bench', muscles: { direct: ['chest'], indirect: ['triceps', 'frontDelts'] } };
const pushdown: VolumeExerciseInput = { id: 'pushdown', muscles: { direct: ['triceps'], indirect: [] } };
const unmapped: VolumeExerciseInput = { id: 'mystery', muscles: { direct: [], indirect: [] } };
const exercises = [bench, pushdown, unmapped];

const rir = (value: number): Effort => ({ kind: 'rir', value });
const sets = (...efforts: Effort[]) => efforts.map((effort) => ({ type: 'working' as const, effort }));
const workout = (id: string, date: string, entries: VolumeWorkoutInput['entries']): VolumeWorkoutInput => ({ id, date, entries });

describe('weeklyVolume', () => {
  it('counts direct 1, indirect 0.5, and sessions per muscle', () => {
    const v = weeklyVolume(
      [
        workout('w1', '2026-12-07', [
          { exerciseId: 'bench', sets: sets(rir(2), rir(2), rir(1)) },
          { exerciseId: 'pushdown', sets: sets(rir(1), rir(0)) },
        ]),
        workout('w2', '2026-12-10', [{ exerciseId: 'bench', sets: sets(rir(2), rir(2)) }]),
      ],
      exercises,
      '2026-12-07',
      '2026-12-13',
    );
    expect(v.algorithmVersion).toBe('strength-volume-v1');
    expect(v.weeks).toHaveLength(1);
    const { chest, triceps, frontDelts, quads } = v.weeks[0]?.muscles ?? {};
    expect(chest).toEqual({ directSets: 5, indirectSets: 0, fractionalSets: 5, effortUnknownSets: 0, sessions: 2 });
    expect(triceps).toEqual({ directSets: 2, indirectSets: 5, fractionalSets: 4.5, effortUnknownSets: 0, sessions: 1 });
    expect(frontDelts).toEqual({ directSets: 0, indirectSets: 5, fractionalSets: 2.5, effortUnknownSets: 0, sessions: 0 });
    expect(quads?.fractionalSets).toBe(0);
  });

  it('skips warm-ups, counts drop sets, and applies the hard-set threshold inclusively', () => {
    const v = weeklyVolume(
      [
        workout('w1', '2026-12-08', [
          {
            exerciseId: 'pushdown',
            sets: [
              { type: 'warmup', effort: rir(0) },
              { type: 'working', effort: rir(4) },
              { type: 'working', effort: rir(4.5) },
              { type: 'drop', effort: rir(0) },
            ],
          },
        ]),
      ],
      exercises,
      '2026-12-07',
      '2026-12-13',
    );
    expect(v.weeks[0]?.muscles.triceps.directSets).toBe(2);
  });

  it('keeps sets with no usable effort apart, never assumed hard', () => {
    const v = weeklyVolume(
      [workout('w1', '2026-12-08', [{ exerciseId: 'bench', sets: sets(null, { kind: 'rpe', value: 6 }, rir(1)) }])],
      exercises,
      '2026-12-07',
      '2026-12-13',
    );
    const m = v.weeks[0]?.muscles;
    expect([m?.chest.directSets, m?.chest.effortUnknownSets]).toEqual([1, 2]);
    expect([m?.triceps.fractionalSets, m?.triceps.effortUnknownSets]).toEqual([0.5, 1]);
  });

  it('honours a custom threshold and indirect weight', () => {
    const v = weeklyVolume(
      [workout('w1', '2026-12-08', [{ exerciseId: 'bench', sets: sets(rir(1), rir(3)) }])],
      exercises,
      '2026-12-07',
      '2026-12-13',
      { hardSetMaxRir: 2, indirectSetWeight: 0 },
    );
    expect(v.weeks[0]?.muscles.chest.directSets).toBe(1);
    expect(v.weeks[0]?.muscles.triceps.fractionalSets).toBe(0);
    expect(v.config).toEqual({ hardSetMaxRir: 2, indirectSetWeight: 0 });
  });

  it('counts sets of unknown or unmapped exercises as unmapped', () => {
    const v = weeklyVolume(
      [
        workout('w1', '2026-12-08', [
          { exerciseId: 'mystery', sets: sets(rir(1), rir(1)) },
          { exerciseId: 'deleted', sets: [{ type: 'warmup', effort: null }, ...sets(rir(1))] },
        ]),
      ],
      exercises,
      '2026-12-07',
      '2026-12-13',
    );
    expect(v.weeks[0]?.unmappedSets).toBe(3);
  });

  it('returns every calendar week in the range, across a year end, empty ones included', () => {
    const v = weeklyVolume(
      [
        workout('w1', '2026-12-27', [{ exerciseId: 'bench', sets: sets(rir(1)) }]), // Sunday
        workout('w2', '2027-01-11', [{ exerciseId: 'bench', sets: sets(rir(1)) }]),
        workout('w3', '2027-01-20', [{ exerciseId: 'bench', sets: sets(rir(1)) }]), // after `to`
      ],
      exercises,
      '2026-12-21',
      '2027-01-17',
    );
    expect(v.weeks.map((w) => [w.weekStart, w.weekEnd, w.muscles.chest.directSets])).toEqual([
      ['2026-12-21', '2026-12-27', 1],
      ['2026-12-28', '2027-01-03', 0],
      ['2027-01-04', '2027-01-10', 0],
      ['2027-01-11', '2027-01-17', 1],
    ]);
  });
});

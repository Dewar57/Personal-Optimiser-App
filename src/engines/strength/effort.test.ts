import { describe, expect, it } from 'vitest';
import { hardness, rirFromEffort } from './effort.ts';

describe('rirFromEffort', () => {
  it('keeps RIR, converts RPE ≥ 6.5 by 10 − RPE, and leaves null unknown', () => {
    expect(rirFromEffort({ kind: 'rir', value: 2 })).toEqual({ kind: 'exact', rir: 2 });
    expect(rirFromEffort({ kind: 'rpe', value: 10 })).toEqual({ kind: 'exact', rir: 0 });
    expect(rirFromEffort({ kind: 'rpe', value: 8.5 })).toEqual({ kind: 'exact', rir: 1.5 });
    expect(rirFromEffort({ kind: 'rpe', value: 6.5 })).toEqual({ kind: 'exact', rir: 3.5 });
    expect(rirFromEffort(null)).toEqual({ kind: 'unknown' });
  });

  it('maps RPE 6 and below to at least 4 RIR', () => {
    expect(rirFromEffort({ kind: 'rpe', value: 6 })).toEqual({ kind: 'atLeast', rir: 4 });
    expect(rirFromEffort({ kind: 'rpe', value: 2 })).toEqual({ kind: 'atLeast', rir: 4 });
  });
});

describe('hardness', () => {
  it('compares exact RIR with the threshold, inclusive', () => {
    expect(hardness({ kind: 'exact', rir: 4 }, 4)).toBe('hard');
    expect(hardness({ kind: 'exact', rir: 4.5 }, 4)).toBe('notHard');
    expect(hardness({ kind: 'exact', rir: 0 }, 4)).toBe('hard');
  });

  it('is unknown when the minimum RIR does not settle it', () => {
    expect(hardness({ kind: 'atLeast', rir: 4 }, 4)).toBe('unknown');
    expect(hardness({ kind: 'atLeast', rir: 4 }, 3)).toBe('notHard');
    expect(hardness({ kind: 'unknown' }, 4)).toBe('unknown');
  });
});

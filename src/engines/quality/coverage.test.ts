import { describe, expect, it } from 'vitest';
import { MISSING } from '../../types/quality.ts';
import { coverage, type CoverageDay } from './coverage.ts';

const day = (date: string, over: Partial<CoverageDay> = {}): CoverageDay => ({
  date,
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  intakeKcal: { value: 2000, quality: 'estimated', source: 'manual' },
  ...over,
});

describe('coverage', () => {
  it('counts quality per metric over the window, unlogged days as missing', () => {
    const c = coverage(
      [
        day('2026-12-13'),
        day('2026-12-12', { intakeKcal: MISSING }),
        day('2026-12-10', { weightKg: MISSING, intakeKcal: { value: 1800, quality: 'assumed', source: 'default' } }),
        day('2026-11-01'), // outside the window
        day('2026-12-14'), // future
      ],
      '2026-12-13',
      7,
    );
    expect(c).toEqual({
      from: '2026-12-07',
      to: '2026-12-13',
      windowDays: 7,
      weightKg: { measured: 2, estimated: 0, assumed: 0, missing: 5 },
      intakeKcal: { measured: 0, estimated: 1, assumed: 1, missing: 5 },
    });
  });

  it('defaults to 28 days and crosses month ends', () => {
    const c = coverage([day('2026-02-15')], '2026-03-01');
    expect(c.from).toBe('2026-02-02');
    expect(c.weightKg.measured + c.weightKg.missing).toBe(28);
  });

  it('rejects a bad window', () => {
    expect(() => coverage([], '2026-12-13', 0)).toThrow(RangeError);
  });
});

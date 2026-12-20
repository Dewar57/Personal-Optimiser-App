import { describe, expect, it } from 'vitest';
import type { Estimate } from '../../types/quality.ts';
import { fmtInt, fmtSigned, fmtTarget, showsRange } from './format.ts';

const est = (value: number, range?: [number, number]): Estimate<number> => ({
  value,
  ...(range ? { range, rangeKind: 'target' as const } : {}),
  quality: 'assumed',
  evidence: 'moderate',
  confidence: 'moderate',
  algorithmVersion: 'test',
  basis: 'test',
});

describe('format', () => {
  it('rounds integers with separators and a true minus', () => {
    expect(fmtInt(2754.6)).toBe('2,755');
    expect(fmtInt(-550)).toBe('−550');
  });

  it('signs values and leaves zero unsigned', () => {
    expect(fmtSigned(250)).toBe('+250');
    expect(fmtSigned(-0.434, 2)).toBe('−0.43');
    expect(fmtSigned(-0.001, 2)).toBe('0.00');
    expect(fmtSigned(0)).toBe('0');
  });

  it('shows a range, or a single value when the ends round equal', () => {
    expect(fmtTarget(est(130, [130, 162]), 'g')).toBe('130–162 g');
    expect(fmtTarget(est(2.83, [2.83, 3.64]), 'L', 1)).toBe('2.8–3.6 L');
    expect(fmtTarget(est(70, [70, 70]), 'g')).toBe('70 g');
    expect(fmtTarget(est(31.5), 'g')).toBe('32 g');
    expect([est(130, [130, 162]), est(70, [70, 70]), est(31.5)].map((e) => showsRange(e))).toEqual([true, false, false]);
  });
});

import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  isPresent,
  lowerQuality,
  MISSING,
  type Confidence,
  type Estimate,
  type EvidenceLevel,
  type MissingReading,
  type RangeKind,
  type Reading,
} from './quality.ts';

describe('Reading', () => {
  it('missing readings carry no quality', () => {
    expect(MISSING).toEqual({ value: null, source: 'missing' });
    expect('quality' in MISSING).toBe(false);
    expectTypeOf<MissingReading>().not.toHaveProperty('quality');
  });

  it('narrows with isPresent', () => {
    const readings: Reading<number>[] = [{ value: 80.2, quality: 'measured', source: 'manual' }, MISSING];
    const present = readings.filter(isPresent);
    expect(present.map((r) => r.quality)).toEqual(['measured']);
    expectTypeOf(present[0]?.value).toEqualTypeOf<number | undefined>();
  });
});

describe('lowerQuality', () => {
  it('returns the weaker of two qualities', () => {
    expect(lowerQuality('measured', 'estimated')).toBe('estimated');
    expect(lowerQuality('assumed', 'measured')).toBe('assumed');
    expect(lowerQuality('estimated', 'estimated')).toBe('estimated');
  });
});

describe('Estimate', () => {
  it('requires evidence next to confidence', () => {
    expectTypeOf<Estimate<number>>().toHaveProperty('evidence').toEqualTypeOf<EvidenceLevel>();
    expectTypeOf<Estimate<number>>().toHaveProperty('confidence').toEqualTypeOf<Confidence>();
    // @ts-expect-error evidence is required
    const missingEvidence: Estimate<number> = { value: 1, quality: 'assumed', confidence: 'low', algorithmVersion: 'x', basis: '' };
    expect(missingEvidence.value).toBe(1);
  });

  it('a range always carries its kind, and a kind needs a range', () => {
    const base = { value: 1, quality: 'estimated', evidence: 'low', confidence: 'low', algorithmVersion: 'x', basis: '' } as const;
    const withKind: Estimate<number> = { ...base, range: [0, 2], rangeKind: 'sensitivity' };
    const without: Estimate<number> = base;
    // @ts-expect-error rangeKind is required when range is set
    const rangeOnly: Estimate<number> = { ...base, range: [0, 2] };
    // @ts-expect-error rangeKind without a range
    const kindOnly: Estimate<number> = { ...base, rangeKind: 'target' };
    expect([withKind, without, rangeOnly, kindOnly].map((e) => e.value)).toEqual([1, 1, 1, 1]);
    expectTypeOf<RangeKind>().toEqualTypeOf<'sensitivity' | 'target' | 'prediction'>();
  });
});

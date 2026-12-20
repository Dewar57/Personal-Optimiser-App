import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  isPresent,
  MISSING,
  type Confidence,
  type Estimate,
  type EvidenceLevel,
  type MissingReading,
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

describe('Estimate', () => {
  it('requires evidence next to confidence', () => {
    expectTypeOf<Estimate<number>>().toHaveProperty('evidence').toEqualTypeOf<EvidenceLevel>();
    expectTypeOf<Estimate<number>>().toHaveProperty('confidence').toEqualTypeOf<Confidence>();
    // @ts-expect-error evidence is required
    const missingEvidence: Estimate<number> = { value: 1, quality: 'assumed', confidence: 'low', algorithmVersion: 'x', basis: '' };
    expect(missingEvidence.value).toBe(1);
  });
});

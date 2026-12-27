import { describe, expect, it } from 'vitest';
import type { Estimate } from '../../types/quality.ts';
import { targetNotes } from './targetNotes.ts';

const target = (patch: object): Estimate<number> => ({
  value: 100,
  quality: 'estimated',
  evidence: 'low',
  confidence: 'low',
  algorithmVersion: 'test',
  basis: 'test',
  ...patch,
});

describe('targetNotes', () => {
  it('says once what all targets share', () => {
    expect(targetNotes([{ name: 'energy', target: target({}) }])).toBe('line = target · confidence low · evidence low');
  });

  it('names the targets of each level, and the kind of a range', () => {
    const notes = targetNotes([
      { name: 'energy', target: target({ evidence: 'unknown' }) },
      { name: 'protein', target: target({ evidence: 'moderate', range: [90, 110], rangeKind: 'target' }) },
      { name: 'fat', target: target({ evidence: 'unknown' }) },
    ]);
    expect(notes).toMatch(/^line = target · shaded = .+ · confidence low · evidence: protein moderate; energy, fat unknown$/);
  });
});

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
    expect(targetNotes([{ name: 'energy', target: target({}) }])).toBe('line = target · confidence low');
  });

  it('names the targets of each level, and the kind of a range', () => {
    const targets = [
      { name: 'energy', target: target({}) },
      { name: 'protein', target: target({ confidence: 'moderate', range: [90, 110], rangeKind: 'target' }) },
      { name: 'fat', target: target({}) },
    ];
    expect(targetNotes(targets)).toBe(
      'line = target · shaded = recommended band, not an uncertainty · confidence: protein moderate; energy, fat low',
    );
  });

  it('keeps the kind of a range and the confidence where an ⓘ explains the bars (d-34)', () => {
    const targets = [
      { name: 'energy', target: target({}) },
      { name: 'protein', target: target({ range: [90, 110], rangeKind: 'target' }) },
    ];
    expect(targetNotes(targets, true)).toBe('shaded = recommended band · confidence low');
    expect(targetNotes(targets.slice(0, 1), true)).toBe('confidence low');
  });
});

import { describe, expect, it } from 'vitest';
import { expectClose, loadGolden } from '../../../test/golden.ts';
import { loadLegacyEngine } from '../../../test/legacyReference.ts';
import { LEGACY_DEFAULT_CONFIG } from './config.ts';
import { isLegacyIntakeMissing, processEwma } from './processEwma.ts';
import type { LegacyLog } from './types.ts';

const golden = loadGolden();
const legacy = loadLegacyEngine().MathEngine;
const FIELDS = ['effectiveCal', 'trendWt', 'trendCal', 'trendWaist', 'tdee'] as const;

describe('processEwma: golden parity (legacy-ewma-v0)', () => {
  it('uses the fixture default config', () => {
    expect({ ...LEGACY_DEFAULT_CONFIG }).toEqual(golden.meta.defaultConfig);
  });

  for (const [name, scenario] of Object.entries(golden.processEWMA)) {
    it(`matches ${name} within 1e-6 on every row and field`, () => {
      const out = processEwma(scenario.input, LEGACY_DEFAULT_CONFIG);
      expect(out).toHaveLength(scenario.output.length);
      scenario.output.forEach((expected, i) => {
        const actual = out[i];
        expect(actual?.date, `${name}[${i}].date`).toBe(expected.date);
        for (const field of FIELDS) {
          expectClose(actual?.[field] ?? null, expected[field], `${name}[${i}] ${expected.date} ${field}`);
        }
      });
    });
  }
});

// Paths the fixture does not exercise, checked against the legacy source.
const day = (i: number): string => `2026-03-${String(i + 1).padStart(2, '0')}`;
const series = (cals: (number | null)[], extra: (i: number) => Partial<LegacyLog> = () => ({})): LegacyLog[] =>
  cals.map((cal, i) => ({ date: day(i), wt: 80 + ((i * 37) % 11) / 10 - 0.5, cal, training: i % 2 === 0, ...extra(i) }));

const edgeCases: Record<string, LegacyLog[]> = {
  empty: [],
  single: series([2200]),
  'missing intake on record 0': series([null, 2100, 2200, 2300, 2400, 2500, 2600, 2700, 2800]),
  'zero intake counts as missing': series([2100, 0, 2300, 0, 2500, 2600, 2700, 0, 2900]),
  'all intake missing': series(Array.from({ length: 10 }, () => null)),
  'missing early, even-count median': series([2000, 2400, null, 2600, null, 2200, null, 3000, null, null]),
  'unsorted input': [...series([2100, 2200, 2300, 2400, 2500, 2600, 2700, 2800, 2900])].reverse(),
  'outlier swing triggers damped alpha': series([2100, 2100, 2100, 2100, 2100, 2100, 2100, 2100], (i) =>
    i === 4 ? { wt: 83 } : {},
  ),
  'waist gaps and zero waist': series([2100, 2100, 2100, 2100, 2100, 2100, 2100, 2100, 2100], (i) =>
    i === 2 ? { waist: 86 } : i === 5 ? { waist: 0 } : i === 7 ? { waist: 84.5 } : {},
  ),
};

describe('processEwma: differential tests against Trenda source', () => {
  for (const [name, input] of Object.entries(edgeCases)) {
    it(name, () => {
      const expected = legacy.processEWMA(structuredClone(input), { ...LEGACY_DEFAULT_CONFIG });
      const actual = processEwma(input, LEGACY_DEFAULT_CONFIG);
      expect(actual).toHaveLength(expected.length);
      expected.forEach((e, i) => {
        expect(actual[i]?.date).toBe(e.date);
        for (const field of FIELDS) {
          // Legacy may leave fields undefined; the port normalises to null.
          expectClose(actual[i]?.[field] ?? null, e[field] ?? null, `${name}[${i}] ${field}`, 0);
        }
      });
    });
  }
});

describe('processEwma: documented legacy quirks', () => {
  it('starts the intake trend at 0 when record 0 has no intake', () => {
    const out = processEwma(series([null, 2100]), LEGACY_DEFAULT_CONFIG);
    expect(out[0]?.effectiveCal).toBe(0);
    expect(out[1]?.trendCal).toBeCloseTo(210, 10);
  });

  it('treats 0 kcal as missing', () => {
    expect(isLegacyIntakeMissing(0)).toBe(true);
    expect(isLegacyIntakeMissing(null)).toBe(true);
    expect(isLegacyIntakeMissing(undefined)).toBe(true);
    expect(isLegacyIntakeMissing(1)).toBe(false);
  });

  it('returns no TDEE before 8 records', () => {
    const out = processEwma(series(Array.from({ length: 8 }, () => 2000)), LEGACY_DEFAULT_CONFIG);
    expect(out.slice(0, 7).every((r) => r.tdee === null)).toBe(true);
    expect(out[7]?.tdee).not.toBeNull();
  });
});

describe('processEwma: purity', () => {
  it('does not mutate input and is deterministic', () => {
    const input = Object.freeze(
      golden.processEWMA['missing_calorie_run']?.input.map((l) => Object.freeze({ ...l })) ?? [],
    );
    const a = processEwma(input, LEGACY_DEFAULT_CONFIG);
    const b = processEwma(input, LEGACY_DEFAULT_CONFIG);
    expect(a).toEqual(b);
    expect(a[0]).not.toBe(input[0]);
  });
});

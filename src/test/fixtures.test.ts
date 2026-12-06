import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadGolden, readGoldenBytes } from './golden.ts';
import { LEGACY_HTML_PATH, loadLegacyEngine } from './legacyReference.ts';

// Any byte change to these files fails here. The fixture is never edited by
// hand; if the legacy source is replaced, regenerate and review the diff.
const GOLDEN_SHA256 = '4fc5b38ce28bbf2b803cc12bbeff0d9615dc7bc4588165d74193434da3c9eef5';
const LEGACY_HTML_SHA256 = '80f4b06f255e0d012af10b600af4af1e1e3c1b0ae691db167faba457e88716e0';

const sha256 = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

describe('golden fixture integrity', () => {
  it('is byte-identical to the committed contract', () => {
    expect(sha256(readGoldenBytes())).toBe(GOLDEN_SHA256);
  });

  it('declares legacy-ewma-v0 and the expected scenarios', () => {
    const golden = loadGolden();
    expect(golden.meta.algorithmVersion).toBe('legacy-ewma-v0');
    const counts = Object.fromEntries(
      Object.entries(golden.processEWMA).map(([name, s]) => [name, [s.input.length, s.output.length]]),
    );
    expect(counts).toEqual({
      maintenance_flat: [42, 42],
      deficit_half_kg_week: [56, 56],
      weekend_pattern: [42, 42],
      missing_calorie_run: [42, 42],
      water_spike: [42, 42],
      date_gaps: [45, 45],
    });
    expect(golden.calculateTargets).toHaveLength(5);
    expect(golden.calculateMacros).toHaveLength(5);
  });
});

describe('legacy reference source', () => {
  it('is the committed Trenda build', () => {
    expect(sha256(readFileSync(LEGACY_HTML_PATH))).toBe(LEGACY_HTML_SHA256);
  });

  it('reproduces every golden processEWMA value', () => {
    // Confirms that this build generated the fixture (spec §10.2).
    const { DEFAULT_CONFIG, MathEngine } = loadLegacyEngine();
    const golden = loadGolden();
    expect(DEFAULT_CONFIG).toEqual(golden.meta.defaultConfig);
    const round = (v: number | null): number | null => (v === null ? null : Math.round(v * 1e6) / 1e6);
    for (const scenario of Object.values(golden.processEWMA)) {
      const out = MathEngine.processEWMA(scenario.input, DEFAULT_CONFIG).map((p) => ({
        date: p.date,
        effectiveCal: round(p.effectiveCal),
        trendWt: round(p.trendWt),
        trendCal: round(p.trendCal),
        trendWaist: round(p.trendWaist),
        tdee: round(p.tdee),
      }));
      expect(out).toEqual(scenario.output);
    }
  });
});

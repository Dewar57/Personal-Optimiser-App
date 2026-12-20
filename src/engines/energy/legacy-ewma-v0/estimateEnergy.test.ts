import { describe, expect, it } from 'vitest';
import { loadGolden } from '../../../test/golden.ts';
import { LEGACY_DEFAULT_CONFIG } from './config.ts';
import {
  estimateEnergyLegacyV0,
  LEGACY_MODERATE_CONFIDENCE_MIN_RECORDS,
  legacyTdeeConfidence,
} from './estimateEnergy.ts';
import { processEwma } from './processEwma.ts';

const golden = loadGolden();

describe('estimateEnergyLegacyV0', () => {
  it('carries legacy numbers unchanged', () => {
    for (const scenario of Object.values(golden.processEWMA)) {
      const raw = processEwma(scenario.input, LEGACY_DEFAULT_CONFIG);
      const { series } = estimateEnergyLegacyV0(scenario.input, LEGACY_DEFAULT_CONFIG);
      series.forEach((p, i) => {
        expect(p.trendWeightKg).toBe(raw[i]?.trendWt);
        expect(p.trendIntakeKcal).toBe(raw[i]?.trendCal);
        expect(p.tdee?.value ?? null).toBe(raw[i]?.tdee);
      });
    }
  });

  it('labels every TDEE as an estimate of legacy-ewma-v0 without a range', () => {
    const { series, current } = estimateEnergyLegacyV0(
      golden.processEWMA['maintenance_flat']?.input ?? [],
      LEGACY_DEFAULT_CONFIG,
    );
    const tdees = series.flatMap((p) => (p.tdee ? [p.tdee] : []));
    expect(tdees.length).toBeGreaterThan(0);
    for (const t of tdees) {
      expect(t.quality).toBe('estimated');
      expect(t.algorithmVersion).toBe('legacy-ewma-v0');
      expect(t.range).toBeUndefined();
    }
    expect(current).toBe(series.at(-1)?.tdee);
  });

  it('switches confidence from low to moderate at 28 records', () => {
    expect(legacyTdeeConfidence(27)).toBe('low');
    expect(legacyTdeeConfidence(28)).toBe('moderate');
    const { series } = estimateEnergyLegacyV0(
      golden.processEWMA['deficit_half_kg_week']?.input ?? [],
      LEGACY_DEFAULT_CONFIG,
    );
    expect(series[26]?.tdee?.confidence).toBe('low');
    expect(series[27]?.tdee?.confidence).toBe('moderate');
  });

  it('states the evidence level of the method apart from confidence', () => {
    const { series } = estimateEnergyLegacyV0(
      golden.processEWMA['deficit_half_kg_week']?.input ?? [],
      LEGACY_DEFAULT_CONFIG,
    );
    const tdees = series.flatMap((p) => (p.tdee ? [p.tdee] : []));
    expect(tdees.length).toBeGreaterThan(0);
    expect(new Set(tdees.map((t) => t.evidence))).toEqual(new Set(['moderate']));
    expect(tdees[0]?.confidence).toBe('low');
  });

  it('marks imputed intakes and counts them in the basis', () => {
    const { series } = estimateEnergyLegacyV0(
      golden.processEWMA['missing_calorie_run']?.input ?? [],
      LEGACY_DEFAULT_CONFIG,
    );
    expect(series.filter((p) => p.intakeImputed)).toHaveLength(6);
    expect(series[24]?.tdee?.basis).toMatch(/^25 records; 6 of the last 7 intakes imputed/);
  });

  it('returns no current estimate for fewer than 8 records', () => {
    const input = golden.processEWMA['maintenance_flat']?.input.slice(0, 7) ?? [];
    expect(estimateEnergyLegacyV0(input, LEGACY_DEFAULT_CONFIG).current).toBeNull();
  });
});

// Rationale for LEGACY_MODERATE_CONFIDENCE_MIN_RECORDS (decision A2): v0 error
// against the known synthetic truth, pooled over all golden scenarios.
describe('confidence threshold rationale', () => {
  const truthKcal: Record<string, number> = {
    maintenance_flat: 2500,
    deficit_half_kg_week: 2000 + (0.5 * 7700) / 7,
    weekend_pattern: (5 * 2100 + 2 * 3100) / 7 + (0.2 * 7700) / 7,
    missing_calorie_run: (5 * 2100 + 2 * 3100) / 7 + (0.3 * 7700) / 7,
    water_spike: 2200 + (0.3 * 7700) / 7,
    date_gaps: 2100 + (0.4 * 7700) / 7,
  };
  const meanAbsError = (from: number, to: number): number => {
    const errors = Object.entries(golden.processEWMA).flatMap(([name, s]) =>
      s.output.slice(from, to).flatMap((o) => (o.tdee === null ? [] : [Math.abs(o.tdee - (truthKcal[name] ?? 0))])),
    );
    return errors.reduce((a, b) => a + b, 0) / errors.length;
  };

  it('error is clearly lower from the threshold on than in any earlier week', () => {
    const n = LEGACY_MODERATE_CONFIDENCE_MIN_RECORDS;
    const after = meanAbsError(n - 1, 56);
    for (const start of [7, 14, 21]) {
      expect(after).toBeLessThan(0.7 * meanAbsError(start, start + 7));
    }
  });
});

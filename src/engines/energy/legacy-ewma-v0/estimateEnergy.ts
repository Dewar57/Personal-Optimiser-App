// Wraps legacy processEWMA output in Estimate<T> (AGENTS rule 2, spec §5.1).
// Numbers are unchanged; only quality, evidence, confidence and basis are added.
import type { Confidence, Estimate, EvidenceLevel } from '../../../types/quality.ts';
import { LEGACY_ALGORITHM_VERSION, LEGACY_TDEE_LOOKBACK_RECORDS } from './config.ts';
import { isLegacyIntakeMissing, processEwma } from './processEwma.ts';
import type { LegacyConfig, LegacyLog } from './types.ts';

/**
 * Records needed before v0 TDEE confidence rises from 'low' to 'moderate'.
 * On the synthetic golden scenarios the v0 error against the known truth
 * plateaus from about 28 records (mean abs error ~60 kcal vs ~100–150 kcal
 * before). Never 'high' in v0. See docs/plans/2026-12-06-m0-m1.md §2a.
 */
export const LEGACY_MODERATE_CONFIDENCE_MIN_RECORDS = 28;

/**
 * Evidence level of the method: TDEE from self-logged intake plus the
 * trend-weight change (docs/evidence/nutrition.md, "Adaptive TDEE estimate";
 * feature-summary.md, "TDEE and forecasts"). 'low': no study validates this
 * method. The sources support the energy-balance identity, and show that
 * logged intake and the 7700 kcal/kg constant add error. Added in the
 * review-fixes plan, commit 7; lowered from 'moderate' in commit 12 (§9 F2).
 * Metadata only; no value changes.
 */
export const LEGACY_TDEE_EVIDENCE: EvidenceLevel = 'low';

export interface LegacyEnergyPoint {
  date: string;
  trendWeightKg: number;
  trendIntakeKcal: number;
  trendWaistCm: number | null;
  effectiveIntakeKcal: number;
  /** Intake was missing (legacy: null, undefined or 0) and filled by the engine. */
  intakeImputed: boolean;
  tdee: Estimate<number> | null;
}

export interface LegacyEnergyResult {
  series: LegacyEnergyPoint[];
  current: Estimate<number> | null;
}

export function legacyTdeeConfidence(recordCount: number): Confidence {
  return recordCount >= LEGACY_MODERATE_CONFIDENCE_MIN_RECORDS ? 'moderate' : 'low';
}

export function estimateEnergyLegacyV0(logs: readonly LegacyLog[], cfg: Readonly<LegacyConfig>): LegacyEnergyResult {
  const processed = processEwma(logs, cfg);
  const imputed = processed.map((p) => isLegacyIntakeMissing(p.cal));

  const series = processed.map((p, i): LegacyEnergyPoint => {
    const recordCount = i + 1;
    const windowStart = Math.max(0, i - LEGACY_TDEE_LOOKBACK_RECORDS + 1);
    const imputedInWindow = imputed.slice(windowStart, i + 1).filter(Boolean).length;
    const tdee: Estimate<number> | null =
      p.tdee === null
        ? null
        : {
            value: p.tdee,
            quality: 'estimated',
            evidence: LEGACY_TDEE_EVIDENCE,
            confidence: legacyTdeeConfidence(recordCount),
            algorithmVersion: LEGACY_ALGORITHM_VERSION,
            basis:
              `${recordCount} records; ${imputedInWindow} of the last ${i + 1 - windowStart} intakes imputed; ` +
              `trend-weight change over ${LEGACY_TDEE_LOOKBACK_RECORDS} records at ${cfg.energyDensity} kcal/kg (approximation)`,
          };
    return {
      date: p.date,
      trendWeightKg: p.trendWt,
      trendIntakeKcal: p.trendCal,
      trendWaistCm: p.trendWaist,
      effectiveIntakeKcal: p.effectiveCal,
      intakeImputed: imputed[i] ?? false,
      tdee,
    };
  });

  return { series, current: series.at(-1)?.tdee ?? null };
}

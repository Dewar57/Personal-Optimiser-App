// Port of Trenda MathEngine.processEWMA (reference/trenda/Trenda_final.html).
// Behaviour is reproduced exactly, including known flaws (spec §6); fixes ship
// as ewma-v1. Arithmetic keeps the legacy operation order.
import {
  LEGACY_IMPUTATION_WINDOW,
  LEGACY_OUTLIER_ALPHA,
  LEGACY_TDEE_LOOKBACK_RECORDS,
} from './config.ts';
import type { LegacyConfig, LegacyLog, LegacyProcessedLog } from './types.ts';

/** Legacy "missing intake": any falsy value (null, undefined, 0, NaN). */
export function isLegacyIntakeMissing(cal: number | null | undefined): boolean {
  return !cal;
}

/** Legacy median: upper middle for even counts, over values > 0 only. */
function legacyImpute(previous: readonly LegacyProcessedLog[], baselineCals: number): number {
  const pastCals = previous.map((l) => l.effectiveCal).filter((c) => c > 0);
  if (pastCals.length === 0) return baselineCals;
  pastCals.sort((a, b) => a - b);
  return pastCals[Math.floor(pastCals.length / 2)] ?? baselineCals;
}

/** `parseFloat(x) || 0` for the numeric inputs this port accepts. */
function numberOrZero(value: number | null | undefined): number {
  return value === null || value === undefined || Number.isNaN(value) ? 0 : value;
}

/** Ascending by ISO date; code-point order, independent of host locale. */
function byDate(a: LegacyLog, b: LegacyLog): number {
  if (a.date < b.date) return -1;
  if (a.date > b.date) return 1;
  return 0;
}

/**
 * Smooths weight, intake and waist with an EWMA and derives TDEE from the
 * 7-record trend-weight change. Pure: the input is not mutated.
 *
 * Legacy quirks kept on purpose:
 * - missing intake on the first record becomes 0 (not `baselineCals`);
 * - imputed values feed later imputations (spec §6.1);
 * - the lookback counts records, not calendar days (spec §6.5).
 */
export function processEwma(logs: readonly LegacyLog[], cfg: Readonly<LegacyConfig>): LegacyProcessedLog[] {
  const sorted = logs.map((l) => ({ ...l })).sort(byDate);
  const processed: LegacyProcessedLog[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (current === undefined) continue;

    let effectiveCal: number | null | undefined = current.cal;
    if (isLegacyIntakeMissing(effectiveCal) && i > 0) {
      effectiveCal = legacyImpute(processed.slice(Math.max(0, i - LEGACY_IMPUTATION_WINDOW), i), cfg.baselineCals);
    }
    const effective = numberOrZero(effectiveCal);

    const prev = processed[i - 1];
    if (prev === undefined) {
      processed.push({
        ...current,
        effectiveCal: effective,
        trendWt: current.wt,
        trendCal: effective,
        trendWaist: current.waist ? current.waist : null,
        tdee: null,
      });
      continue;
    }

    let dynamicAlpha = cfg.alpha;
    const weightSwing = Math.abs(current.wt - prev.trendWt);
    if (weightSwing > prev.trendWt * cfg.outlierThreshold) {
      dynamicAlpha = LEGACY_OUTLIER_ALPHA;
    }

    const trendWt = current.wt * dynamicAlpha + prev.trendWt * (1 - dynamicAlpha);
    const trendCal = effective * cfg.alpha + prev.trendCal * (1 - cfg.alpha);

    let trendWaist: number | null;
    if (current.waist) {
      trendWaist = prev.trendWaist ? current.waist * cfg.alpha + prev.trendWaist * (1 - cfg.alpha) : current.waist;
    } else {
      trendWaist = prev.trendWaist ? prev.trendWaist : null;
    }

    let tdee: number | null = null;
    const lookback = processed[i - LEGACY_TDEE_LOOKBACK_RECORDS];
    if (i >= LEGACY_TDEE_LOOKBACK_RECORDS && lookback !== undefined) {
      const wtDiff = trendWt - lookback.trendWt;
      const dailyWtChange = wtDiff / LEGACY_TDEE_LOOKBACK_RECORDS;
      tdee = trendCal - dailyWtChange * cfg.energyDensity;
    }

    processed.push({ ...current, effectiveCal: effective, trendWt, trendCal, trendWaist, tdee });
  }

  return processed;
}

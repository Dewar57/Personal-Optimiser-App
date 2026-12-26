// nutrition-targets-v7: daily nutrition targets with ranges, evidence levels
// and confidence (spec D13, D15; review-fixes plan §4, Q2). Builds on the
// legacy macro split (legacy-ewma-v0); fibre and water constants come from
// Trenda's coach modal (reference/trenda/Trenda_final.html, updateCoachModalUI).
//
// For every target: `value` is the lower end (the minimum to aim for),
// `range` the band, `quality: 'assumed'` (rule-based), `evidence` the
// evidence level of the rule (AGENTS rule 7, docs/evidence/feature-summary.md)
// and `confidence` the confidence of the input the target uses (Q2):
// - from calories (carbs, fibre): the TDEE estimate's confidence;
// - from body weight (protein, fat floor, water): the trend weight's,
//   moderate with a weigh-in in the last `recentWeighInDays` days, else low.
//   When the kcal target cuts protein or fat, they use both inputs and take
//   the lower of the two.
// Values are the same as nutrition-targets-v1. v3 changes the fat basis text
// only (review-fixes plan §9 F6): 0.8 g/kg is the minimum (a nutritional
// constraint); the day-type value is a Trenda default (a convention).
// v4 changes the protein basis text only (review-fixes plan §9 F7): the owner
// decision of 2026-12-16, "1.6 g/kg is where the average benefit levelled off,
// imprecisely; the range allows for individual variation".
// v5 sets the carbs evidence to `unknown` and the basis to "remainder of the
// kcal target (convention)" (review-fixes plan §9 F8): carbs are arithmetic,
// not a studied rule; the EFSA carbohydrate range is not used (nutrition.md).
// v6 changes the fibre and water basis text only (review-fixes plan §9 F14):
// the EFSA references (fibre 25 g/day; total water 2.5 L/day men, 2.0 L/day
// women, counting water in food) are named next to the rules.
// v7 changes the protein basis text only (roadmap decision 14): in a cut it adds
// PROTEIN_CUT_NOTE. The note has its own evidence level, `low`; the level of the
// range stays `moderate`.
import type { Confidence, Estimate, EvidenceLevel } from '../../types/quality.ts';
import { utcDays } from '../calendar.ts';
import { calculateMacros } from '../energy/legacy-ewma-v0/calculateMacros.ts';
import { LEGACY_DEFAULT_CONFIG } from '../energy/legacy-ewma-v0/config.ts';
import type { LegacyConfig } from '../energy/legacy-ewma-v0/types.ts';

export const NUTRITION_TARGETS_VERSION = 'nutrition-targets-v7';

/**
 * Added to the protein basis in a cut, and to the protein note on the goal page.
 * Evidence `low`: lean mass held on average near 1.9 g/kg, imprecisely
 * (docs/evidence/nutrition.md, "Protein in cut mode").
 */
export const PROTEIN_CUT_NOTE = 'In a cut, aim for the upper part of the range (evidence: low).';

export interface NutritionTargetsConfig {
  /** Spec D13 default 1.6–2.0 g/kg of trend weight. */
  proteinGPerKgRange: readonly [number, number];
  /** Trenda: 14 g per 1000 kcal of the day's target. */
  fibreGPer1000Kcal: number;
  /** Trenda: 0.035–0.045 L per kg body weight per day. */
  waterLPerKgRange: readonly [number, number];
  /**
   * Trend weight counts as `moderate` confidence when the latest weigh-in is
   * within this many calendar days, today included (convention, Q2).
   */
  recentWeighInDays: number;
  /** Fat floors and the rest of the legacy macro config. */
  macros: Readonly<LegacyConfig>;
}

export const NUTRITION_TARGETS_DEFAULT_CONFIG: Readonly<NutritionTargetsConfig> = Object.freeze({
  proteinGPerKgRange: [1.6, 2.0] as const,
  fibreGPer1000Kcal: 14,
  waterLPerKgRange: [0.035, 0.045] as const,
  recentWeighInDays: 7,
  macros: LEGACY_DEFAULT_CONFIG,
});

export interface NutritionTargetsInput {
  /** Trend weight, as in Trenda. */
  weightKg: number;
  targetKcal: number;
  isBulking: boolean;
  /** The goal of the day is below the TDEE. False with `isBulking` false means maintain. */
  isCutting: boolean;
  isTrainingDay: boolean;
  /** Confidence of the TDEE estimate the kcal target comes from. */
  tdeeConfidence: Confidence;
  /** Day of the latest weigh-in behind the trend weight, YYYY-MM-DD. */
  lastWeighInDate: string;
  /** The day the targets are for, YYYY-MM-DD (engines never read the clock). */
  today: string;
}

/**
 * Evidence level of each rule (docs/evidence/feature-summary.md). Carbs are
 * the remainder of the kcal target (D13), a convention: `unknown` by
 * docs/evidence/README.md.
 */
export const NUTRITION_TARGETS_EVIDENCE: Readonly<Record<keyof NutritionTargets, EvidenceLevel>> = Object.freeze({
  proteinG: 'moderate',
  fatG: 'low',
  carbsG: 'unknown',
  fibreG: 'moderate',
  waterL: 'low',
});

export interface NutritionTargets {
  proteinG: Estimate<number>;
  fatG: Estimate<number>;
  carbsG: Estimate<number>;
  fibreG: Estimate<number>;
  waterL: Estimate<number>;
}

function assertPositiveFinite(name: string, value: number): void {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${name} must be a positive number, got ${value}`);
}

function assertRange(name: string, [low, high]: readonly [number, number]): void {
  assertPositiveFinite(`${name}[0]`, low);
  assertPositiveFinite(`${name}[1]`, high);
  if (low > high) throw new RangeError(`${name} must be ascending, got [${low}, ${high}]`);
}

const sorted = (a: number, b: number): [number, number] => (a <= b ? [a, b] : [b, a]);

const RANK: Record<Confidence, number> = { unknown: 0, low: 1, moderate: 2, high: 3 };
const lower = (a: Confidence, b: Confidence): Confidence => (RANK[a] <= RANK[b] ? a : b);

function daysAgoText(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

/**
 * Confidence of the trend weight: `moderate` with a weigh-in in the last
 * `recentDays` calendar days (today included), otherwise `low`. A convention
 * (review-fixes plan Q2), stated in the basis.
 */
export function trendWeightConfidence(
  lastWeighInDate: string,
  today: string,
  recentDays: number,
): { confidence: Confidence; daysAgo: number; basis: string } {
  const daysAgo = utcDays(today) - utcDays(lastWeighInDate);
  if (!Number.isInteger(daysAgo) || daysAgo < 0) {
    throw new RangeError(`lastWeighInDate must be a day on or before today, got ${lastWeighInDate} for ${today}`);
  }
  const confidence: Confidence = daysAgo < recentDays ? 'moderate' : 'low';
  return {
    confidence,
    daysAgo,
    basis: `trend weight based on a weigh-in ${daysAgoText(daysAgo)} (moderate within ${recentDays} days, a convention)`,
  };
}

function target(
  key: keyof NutritionTargets,
  value: number,
  range: [number, number] | undefined,
  confidence: Confidence,
  basis: string,
): Estimate<number> {
  return {
    value,
    ...(range ? { range, rangeKind: 'target' as const } : {}),
    quality: 'assumed',
    evidence: NUTRITION_TARGETS_EVIDENCE[key],
    confidence,
    algorithmVersion: NUTRITION_TARGETS_VERSION,
    basis,
  };
}

export function calculateNutritionTargets(
  input: NutritionTargetsInput,
  cfg: Readonly<NutritionTargetsConfig>,
): NutritionTargets {
  const { weightKg, targetKcal, isBulking, isCutting, isTrainingDay, tdeeConfidence } = input;
  assertPositiveFinite('weightKg', weightKg);
  assertPositiveFinite('targetKcal', targetKcal);
  if (isBulking && isCutting) throw new RangeError('a day cannot be both a bulk and a cut');
  assertRange('proteinGPerKgRange', cfg.proteinGPerKgRange);
  assertRange('waterLPerKgRange', cfg.waterLPerKgRange);
  assertPositiveFinite('fibreGPer1000Kcal', cfg.fibreGPer1000Kcal);
  if (!Number.isInteger(cfg.recentWeighInDays) || cfg.recentWeighInDays < 1) {
    throw new RangeError(`recentWeighInDays must be a positive integer, got ${cfg.recentWeighInDays}`);
  }

  const weight = trendWeightConfidence(input.lastWeighInDate, input.today, cfg.recentWeighInDays);
  const fromWeight = `Confidence: ${weight.basis}.`;
  const fromKcal = `Confidence: the TDEE estimate's (${tdeeConfidence}).`;
  const fromBoth = `Confidence: the lower of the TDEE estimate's (${tdeeConfidence}) and the trend weight's (${weight.basis}), since the kcal target cuts it.`;
  const bothConfidence = lower(weight.confidence, tdeeConfidence);

  const [proteinLowPerKg, proteinHighPerKg] = cfg.proteinGPerKgRange;
  const low = calculateMacros(weightKg, targetKcal, isBulking, isTrainingDay, proteinLowPerKg, cfg.macros);
  const high = calculateMacros(weightKg, targetKcal, isBulking, isTrainingDay, proteinHighPerKg, cfg.macros);
  // Legacy split: when protein + fat exceed the target, carbs go to 0 and fat
  // is cut first, then protein.
  const squeezed = low.c === 0 || high.c === 0;
  const proteinReduced =
    low.p < Math.round(weightKg * proteinLowPerKg) || high.p < Math.round(weightKg * proteinHighPerKg);
  const squeezeNote = squeezed ? '; kcal target too low for the full range, fat reduced toward its minimum' : '';

  const fatPerKgUsed = isBulking
    ? isTrainingDay
      ? cfg.macros.bulkTrainFatPerKg
      : cfg.macros.bulkFatPerKg
    : isTrainingDay
      ? cfg.macros.minFatPerKg
      : cfg.macros.baseFatPerKg;
  const dayType = `${isBulking ? 'bulk' : 'cut/maintain'}, ${isTrainingDay ? 'training' : 'rest'} day`;
  const [waterLowPerKg, waterHighPerKg] = cfg.waterLPerKgRange;

  return {
    proteinG: target(
      'proteinG',
      low.p,
      sorted(low.p, high.p),
      proteinReduced ? bothConfidence : weight.confidence,
      `${proteinLowPerKg}–${proteinHighPerKg} g/kg of trend weight (spec D13). ` +
        '1.6 g/kg is where the average benefit levelled off, imprecisely; the range allows for individual variation' +
        (proteinReduced ? '; reduced by the kcal target' : '') +
        `. ${isCutting ? `${PROTEIN_CUT_NOTE} ` : ''}${proteinReduced ? fromBoth : fromWeight}`,
    ),
    fatG: target(
      'fatG',
      low.f,
      sorted(low.f, high.f),
      squeezed ? bothConfidence : weight.confidence,
      `fat for ${dayType}: 0.8 g/kg minimum (nutritional constraint); ${fatPerKgUsed} g/kg on this day type is a Trenda default (convention)${squeezeNote}. ` +
        (squeezed ? fromBoth : fromWeight),
    ),
    carbsG: target(
      'carbsG',
      low.c,
      sorted(low.c, high.c),
      tdeeConfidence,
      `remainder of the kcal target (convention): kcal left after protein and fat, at 4 kcal/g${squeezeNote}. ${fromKcal}`,
    ),
    fibreG: target(
      'fibreG',
      (targetKcal / 1000) * cfg.fibreGPer1000Kcal,
      undefined,
      tdeeConfidence,
      `${cfg.fibreGPer1000Kcal} g per 1000 kcal of the day's target. EFSA's adequate intake for adults is 25 g/day (a reference, not this target). ${fromKcal}`,
    ),
    waterL: target(
      'waterL',
      weightKg * waterLowPerKg,
      [weightKg * waterLowPerKg, weightKg * waterHighPerKg],
      weight.confidence,
      `${waterLowPerKg * 1000}–${waterHighPerKg * 1000} ml per kg body weight per day (rule of thumb). EFSA reference for total water: 2.5 L/day for men, 2.0 L/day for women, counting water in food, so it does not compare one-to-one with drinks. ${fromWeight}`,
    ),
  };
}

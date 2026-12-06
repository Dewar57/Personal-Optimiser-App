// nutrition-targets-v1: daily nutrition targets with ranges and evidence
// levels (spec D13, D15). Builds on the legacy macro split (legacy-ewma-v0);
// fibre and water constants come from Trenda's coach modal
// (reference/trenda/Trenda_final.html, updateCoachModalUI).
//
// For every target: `value` is the lower end (the minimum to aim for),
// `range` the band, `quality: 'assumed'` (rule-based), and `confidence` the
// evidence level of the rule (AGENTS rule 7).
import type { Estimate } from '../../types/quality.ts';
import { calculateMacros } from '../energy/legacy-ewma-v0/calculateMacros.ts';
import { LEGACY_DEFAULT_CONFIG } from '../energy/legacy-ewma-v0/config.ts';
import type { LegacyConfig } from '../energy/legacy-ewma-v0/types.ts';

export const NUTRITION_TARGETS_VERSION = 'nutrition-targets-v1';

export interface NutritionTargetsConfig {
  /** Spec D13 default 1.6–2.0 g/kg of trend weight. */
  proteinGPerKgRange: readonly [number, number];
  /** Trenda: 14 g per 1000 kcal of the day's target. */
  fibreGPer1000Kcal: number;
  /** Trenda: 0.035–0.045 L per kg body weight per day. */
  waterLPerKgRange: readonly [number, number];
  /** Fat floors and the rest of the legacy macro config. */
  macros: Readonly<LegacyConfig>;
}

export const NUTRITION_TARGETS_DEFAULT_CONFIG: Readonly<NutritionTargetsConfig> = Object.freeze({
  proteinGPerKgRange: [1.6, 2.0] as const,
  fibreGPer1000Kcal: 14,
  waterLPerKgRange: [0.035, 0.045] as const,
  macros: LEGACY_DEFAULT_CONFIG,
});

export interface NutritionTargetsInput {
  /** Trend weight, as in Trenda. */
  weightKg: number;
  targetKcal: number;
  isBulking: boolean;
  isTrainingDay: boolean;
}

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

function target(
  value: number,
  range: [number, number] | undefined,
  confidence: Estimate<number>['confidence'],
  basis: string,
): Estimate<number> {
  return {
    value,
    ...(range ? { range } : {}),
    quality: 'assumed',
    confidence,
    algorithmVersion: NUTRITION_TARGETS_VERSION,
    basis,
  };
}

export function calculateNutritionTargets(
  input: NutritionTargetsInput,
  cfg: Readonly<NutritionTargetsConfig>,
): NutritionTargets {
  const { weightKg, targetKcal, isBulking, isTrainingDay } = input;
  assertPositiveFinite('weightKg', weightKg);
  assertPositiveFinite('targetKcal', targetKcal);
  assertRange('proteinGPerKgRange', cfg.proteinGPerKgRange);
  assertRange('waterLPerKgRange', cfg.waterLPerKgRange);
  assertPositiveFinite('fibreGPer1000Kcal', cfg.fibreGPer1000Kcal);

  const [proteinLowPerKg, proteinHighPerKg] = cfg.proteinGPerKgRange;
  const low = calculateMacros(weightKg, targetKcal, isBulking, isTrainingDay, proteinLowPerKg, cfg.macros);
  const high = calculateMacros(weightKg, targetKcal, isBulking, isTrainingDay, proteinHighPerKg, cfg.macros);
  // Legacy split: when protein + fat exceed the target, carbs go to 0 and fat
  // is cut first, then protein.
  const squeezed = low.c === 0 || high.c === 0;
  const proteinReduced =
    low.p < Math.round(weightKg * proteinLowPerKg) || high.p < Math.round(weightKg * proteinHighPerKg);
  const squeezeNote = squeezed ? '; kcal target too low for the full range, fat reduced toward its minimum' : '';

  const dayType = `${isBulking ? 'bulk' : 'cut/maintain'}, ${isTrainingDay ? 'training' : 'rest'} day`;
  const [waterLowPerKg, waterHighPerKg] = cfg.waterLPerKgRange;

  return {
    proteinG: target(
      low.p,
      sorted(low.p, high.p),
      'moderate',
      `${proteinLowPerKg}–${proteinHighPerKg} g/kg of trend weight (spec D13)` +
        (proteinReduced ? '; reduced by the kcal target' : ''),
    ),
    fatG: target(
      low.f,
      sorted(low.f, high.f),
      'low',
      `fat floor for ${dayType}: a nutritional minimum, not a hormone target${squeezeNote}`,
    ),
    carbsG: target(low.c, sorted(low.c, high.c), 'low', `remaining kcal after protein and fat, at 4 kcal/g${squeezeNote}`),
    fibreG: target(
      (targetKcal / 1000) * cfg.fibreGPer1000Kcal,
      undefined,
      'moderate',
      `${cfg.fibreGPer1000Kcal} g per 1000 kcal of the day's target`,
    ),
    waterL: target(
      weightKg * waterLowPerKg,
      [weightKg * waterLowPerKg, weightKg * waterHighPerKg],
      'low',
      `${waterLowPerKg * 1000}–${waterHighPerKg * 1000} ml per kg body weight per day (rule of thumb)`,
    ),
  };
}

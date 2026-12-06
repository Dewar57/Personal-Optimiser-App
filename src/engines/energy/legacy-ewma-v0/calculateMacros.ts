// Port of Trenda MathEngine.calculateMacros. 4 kcal/g protein and carbs,
// 9 kcal/g fat. The fat floors are nutritional constraints (D13), not
// hormone claims.
import type { LegacyConfig, LegacyMacros } from './types.ts';

const KCAL_PER_G_PROTEIN = 4;
const KCAL_PER_G_CARBS = 4;
const KCAL_PER_G_FAT = 9;

/**
 * Splits a kcal target into protein, fat and carbs (grams, rounded).
 * Fat per kg depends on goal and day type: cut/maintain uses the lower
 * `minFatPerKg` on training days and `baseFatPerKg` on rest days; bulk uses
 * `bulkTrainFatPerKg` / `bulkFatPerKg`. If protein + fat exceed the target,
 * carbs go to 0, fat is cut first down to its absolute minimum, then protein.
 */
export function calculateMacros(
  weightKg: number,
  targetKcal: number,
  isBulking: boolean,
  isTrainingDay: boolean,
  proteinGPerKg: number,
  cfg: Readonly<LegacyConfig>,
): LegacyMacros {
  const fatMultiplier = isBulking
    ? isTrainingDay
      ? cfg.bulkTrainFatPerKg
      : cfg.bulkFatPerKg
    : isTrainingDay
      ? cfg.minFatPerKg
      : cfg.baseFatPerKg;

  let proteinG = weightKg * proteinGPerKg;
  let fatG = weightKg * fatMultiplier;

  const proteinKcal = proteinG * KCAL_PER_G_PROTEIN;
  const fatKcal = fatG * KCAL_PER_G_FAT;
  const remainingKcal = targetKcal - proteinKcal - fatKcal;

  let carbsG = Math.max(0, remainingKcal / KCAL_PER_G_CARBS);

  if (remainingKcal < 0) {
    carbsG = 0;
    fatG = (targetKcal - proteinKcal) / KCAL_PER_G_FAT;
    const absoluteMinFatG =
      weightKg * (isBulking ? (isTrainingDay ? cfg.bulkTrainFatPerKg : cfg.bulkFatPerKg) : cfg.minFatPerKg);
    if (fatG < absoluteMinFatG) {
      fatG = absoluteMinFatG;
      proteinG = (targetKcal - fatG * KCAL_PER_G_FAT) / KCAL_PER_G_PROTEIN;
    }
  }

  return { p: Math.round(proteinG), f: Math.round(fatG), c: Math.round(carbsG) };
}

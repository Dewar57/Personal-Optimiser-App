import type { NutritionTargets } from '../../engines/nutrition/targets-v7.ts';
import type { Estimate } from '../../types/quality.ts';
import type { Rated } from '../EvidenceMark.tsx';

/** Why the TDEE estimate has its level (docs/evidence/nutrition.md, "Adaptive TDEE estimate"). */
export const TDEE_EVIDENCE_REASON =
  'No study validates this way to estimate the TDEE, from logged intake and the weight trend. Logged intake is often too low, and 7700 kcal/kg is an approximation.';

/** docs/evidence/nutrition.md, "Fibre". */
const FIBRE_EVIDENCE_REASON = 'In pooled studies the benefits were greatest from 25 to 29 g a day.';

export interface NamedTarget {
  name: string;
  target: Estimate<number>;
  /** Why its rule has the evidence level it has, with the basis of the target. */
  reason: string;
}

/** The targets of a day with the reason for the evidence level of each. */
export function ratedTargets(kcal: Estimate<number>, nutrition: NutritionTargets | null): Record<'energy', NamedTarget> & Partial<Record<keyof NutritionTargets, NamedTarget>> {
  const sentence = (text: string) => `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}${text.endsWith('.') ? '' : '.'}`;
  const named = (name: string, target: Estimate<number>, before = ''): NamedTarget => ({ name, target, reason: before + sentence(target.basis) });
  const energy = named('energy', kcal, kcal.evidence === 'unknown' ? '' : `${TDEE_EVIDENCE_REASON} `);
  if (nutrition === null) return { energy };
  return {
    energy,
    proteinG: named('protein', nutrition.proteinG),
    carbsG: named('carbs', nutrition.carbsG),
    fatG: named('fat', nutrition.fatG),
    fibreG: named('fibre', nutrition.fibreG, `${FIBRE_EVIDENCE_REASON} `),
    waterL: named('water', nutrition.waterL),
  };
}

export const toRated = ({ name, target, reason }: NamedTarget): Rated => ({ name, evidence: target.evidence, reason });

import type { NutritionTargets } from '../../engines/nutrition/targets-v7.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import type { Estimate } from '../../types/quality.ts';
import type { Rated } from '../EvidenceMark.tsx';

/** Why the TDEE estimate has its level. */
export const TDEE_EVIDENCE_REASON = `${EVIDENCE.tdee.sentence}.`;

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
    fibreG: named('fibre', nutrition.fibreG, `${EVIDENCE.fibre.sentence}. `),
    waterL: named('water', nutrition.waterL),
  };
}

export const toRated = ({ name, target, reason }: NamedTarget): Rated => ({ name, evidence: target.evidence, reason });

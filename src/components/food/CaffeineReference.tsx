import { CAFFEINE_REFERENCE_MG } from '../../engines/nutrition/foodMath.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import { EvidenceMark } from '../EvidenceMark.tsx';

const { level, sentence } = EVIDENCE.caffeineReference;

/** EFSA's reference for a day, in the same words beside every amount of a mate entry: a fact, never a warning (M3g plan §4.2). */
export function CaffeineReference() {
  return (
    <>
      For comparison: up to {CAFFEINE_REFERENCE_MG} mg of caffeine a day, from all sources{' '}
      <EvidenceMark level={level} items={[{ name: 'caffeine reference', reason: `${sentence}.` }]} />
    </>
  );
}

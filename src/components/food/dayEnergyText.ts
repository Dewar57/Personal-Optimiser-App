import type { FoodWeekDay } from '../../adapters/food/week-view.ts';
import { MACRO_PARTS } from '../../engines/nutrition/macroEnergy.ts';
import { isPresent } from '../../types/quality.ts';
import { fmtInt } from '../energy/format.ts';

/**
 * A day of the week strip in words: "2,140 kcal, target 2,150: protein 600,
 * carbs 840, fat 585, fibre 60, not explained 55 kcal" (design step 2, §5).
 * A macro without energy, or not known, is not named: its energy is in the rest.
 */
export function dayEnergyText({ eaten, target, split, isToday, mark }: FoodWeekDay): string {
  const { total, isAtLeast, isFromDayLog } = eaten;
  const goal = target ? `, target ${fmtInt(target.value)}` : '';
  if (!isPresent(total) || split === null) return `nothing logged${goal && `${goal} kcal`}`;
  const amount =
    `${isAtLeast ? 'at least ' : ''}${fmtInt(total.value)} kcal` +
    (isToday && mark !== 'complete' ? ' so far' : '') +
    (isFromDayLog ? ', from the day log' : '') +
    (isAtLeast ? ', does not count for the TDEE' : '');
  const alcohol = Math.round(split.alcoholKcal);
  const parts = [
    ...MACRO_PARTS.map((part) => [part, split.parts[part]] as const),
    ['not explained', split.restKcal] as const,
  ].flatMap(([name, kcal]) => (Math.round(kcal) > 0 ? [`${name} ${fmtInt(kcal)}`] : []));
  const made = parts.length > 0 ? `: ${parts.join(', ')} kcal${alcohol > 0 ? `, of it about ${fmtInt(alcohol)} from alcohol` : ''}` : '';
  return `${amount}${goal}${made}`;
}

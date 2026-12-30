import type { Estimate } from '../../types/quality.ts';
import { fmtInt, showsRange } from '../energy/format.ts';

export interface LeftText {
  /** "at most", "≥" or nothing. */
  before: string;
  number: string;
  /** "kcal left" or "g over". */
  after: string;
}

/**
 * What is left up to a target, or how much is over it, without a verdict (design step 2, §4).
 * It counts with the rounded numbers on the screen, so that eaten and left add up.
 * `isAtLeast`: more was eaten than `value` says, so less is left.
 */
export function leftText(target: Estimate<number>, value: number, unit: string, isAtLeast: boolean): LeftText {
  const [from, to] = (target.range && showsRange(target) ? target.range : [target.value, target.value]).map(Math.round) as [number, number];
  const eaten = Math.round(value);
  if (eaten > to) return { before: isAtLeast ? '≥' : '', number: fmtInt(eaten - to), after: `${unit} over` };
  const most = fmtInt(to - eaten);
  if (isAtLeast) return { before: 'at most', number: most, after: `${unit} left` };
  // Inside a band nothing more is needed, and up to its end there is still room.
  const least = fmtInt(Math.max(0, from - eaten));
  return { before: '', number: least === most ? most : `${least}–${most}`, after: `${unit} left` };
}

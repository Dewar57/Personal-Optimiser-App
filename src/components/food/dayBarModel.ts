// The heights of the parts of a day's bar in the week strip (design step 2, §5).
import { MACRO_PARTS, type MacroEnergy, type MacroPart } from '../../engines/nutrition/macroEnergy.ts';

export type BarPart = MacroPart | 'rest';

/** A known part is at least this high, px; a rest below it is only told in words. */
export const MIN_PART = 2;
/** Between two parts, px. */
export const PART_GAP = 1;

export interface DrawnPart {
  part: BarPart;
  /** Of its lower edge, above the base line, px. */
  bottom: number;
  height: number;
}

/** Makes the heights fit into `space`: the largest gives what is too much, and takes what is left. */
function fit(heights: number[], space: number): number[] {
  let fitted = heights;
  const sum = () => fitted.reduce((total, h) => total + h, 0);
  const largest = () => Math.max(...fitted);
  const left = space - sum();
  if (left >= 0) {
    const first = fitted.indexOf(largest());
    return fitted.map((h, i) => (i === first ? h + left : h));
  }
  // The largest goes down to the next one, then both go on together. Every round ends at one more height, so there are few.
  for (let round = 0; round < heights.length; round += 1) {
    const top = largest();
    const tops = fitted.filter((h) => h === top).length;
    const next = Math.max(MIN_PART, ...fitted.filter((h) => h < top));
    const to = Math.max(next, top - Math.max(0, sum() - space) / tops);
    fitted = fitted.map((h) => (h === top ? to : h));
  }
  return fitted;
}

/**
 * The parts from the bottom, `height` px together with their gaps: the height
 * is always that of the logged kcal. A bar too low for all its parts keeps the
 * largest ones. Nothing without energy.
 */
export function barParts({ parts, restKcal, kcal }: MacroEnergy, height: number): DrawnPart[] {
  if (Math.round(kcal) <= 0) return [];
  const known = MACRO_PARTS.map((part): { part: BarPart; kcal: number } => ({ part, kcal: parts[part] })).filter((p) => Math.round(p.kcal) > 0);
  const hasRest = known.length === 0 || (restKcal / kcal) * height >= MIN_PART;
  const all = hasRest ? [...known, { part: 'rest' as const, kcal: restKcal }] : known;

  const room = Math.max(1, Math.floor((height + PART_GAP) / (MIN_PART + PART_GAP)));
  const kept = [...all].sort((a, b) => b.kcal - a.kcal).slice(0, room);
  const drawn = all.filter((p) => kept.includes(p));

  const space = Math.max(height, MIN_PART) - PART_GAP * (drawn.length - 1);
  const heights = fit(
    drawn.map((p) => Math.max(MIN_PART, (p.kcal / kcal) * space)),
    space,
  );
  let bottom = 0;
  return drawn.map(({ part }, i) => {
    const own = { part, bottom, height: heights[i] ?? MIN_PART };
    bottom += own.height + PART_GAP;
    return own;
  });
}

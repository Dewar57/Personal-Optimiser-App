// Where the logged kcal of a day come from, `macro-energy-v1` (design step 2
// plan §5, decision 58). The factors are those of Reg. (EU) 1169/2011 Annex
// XIV; the way of splitting is a convention of this app (docs/evidence/
// nutrition.md, Conventions: food log). It never changes the logged kcal, and
// like the totals it is arithmetic on logged food, so it has a quality and is
// no `Estimate`.
import { lowerQuality, type DataQuality, type PresentReading } from '../../types/quality.ts';
import { ATWATER_KCAL_PER_G, type EntryInput } from './foodMath.ts';

export const MACRO_ENERGY_VERSION = 'macro-energy-v1';

/** In the order of the bar, from the bottom. */
export const MACRO_PARTS = ['protein', 'carbs', 'fat', 'fibre'] as const;
export type MacroPart = (typeof MACRO_PARTS)[number];

const NUTRIENT = { protein: 'proteinG', carbs: 'carbsG', fat: 'fatG', fibre: 'fibreG' } as const satisfies Record<MacroPart, string>;

/** Energy by macro, kcal. */
type Parts = Record<MacroPart, number>;

export interface MacroEnergy {
  /** The kcal of the day as they were passed in; the parts and the rest add up to them. */
  kcal: number;
  parts: Parts;
  /** What no macro explains: values that are not known, alcohol, quick adds, rounding. Never spread over the macros. */
  restKcal: number;
  /** The part of `restKcal` that known alcohol explains. */
  alcoholKcal: number;
  /** Of the weakest value in it, at best `estimated`. */
  quality: DataQuality;
  algorithmVersion: typeof MACRO_ENERGY_VERSION;
}

const mapParts = (one: (part: MacroPart) => number): Parts => Object.fromEntries(MACRO_PARTS.map((p) => [p, one(p)])) as Parts;
const sumOf = (parts: Parts): number => MACRO_PARTS.reduce((sum, p) => sum + parts[p], 0);

/** Makes the parts smaller together when they explain more than `kcal`. */
function fitted(parts: Parts, kcal: number): Parts {
  const sum = sumOf(parts);
  return sum > kcal ? mapParts((p) => (parts[p] * kcal) / sum) : parts;
}

/**
 * Splits `dayKcal`, the kcal that count as eaten on the day: the total of
 * `entries`, or the kcal of the day log, which then can be more or less than
 * the logged food (Q14). The split is worked out for each entry and then added
 * up, so that one entry never explains the energy of another. A macro that is
 * not known counts as nothing: its energy is in the rest (rule 3).
 */
export function macroEnergy(entries: readonly EntryInput[], dayKcal: PresentReading<number>): MacroEnergy {
  const kcal = dayKcal.value;
  const byEntry = entries.map(({ nutrients }) => {
    const parts = fitted(
      mapParts((p) => ATWATER_KCAL_PER_G[NUTRIENT[p]] * (nutrients[NUTRIENT[p]] ?? 0)),
      nutrients.kcal,
    );
    const restKcal = Math.max(0, nutrients.kcal - sumOf(parts));
    return { parts, alcoholKcal: Math.min(restKcal, ATWATER_KCAL_PER_G.alcoholG * (nutrients.alcoholG ?? 0)) };
  });
  const parts = fitted(
    mapParts((p) => byEntry.reduce((sum, e) => sum + e.parts[p], 0)),
    kcal,
  );
  const restKcal = Math.max(0, kcal - sumOf(parts));
  return {
    kcal,
    parts,
    restKcal,
    alcoholKcal: Math.min(
      restKcal,
      byEntry.reduce((sum, e) => sum + e.alcoholKcal, 0),
    ),
    quality: entries.reduce<DataQuality>((q, e) => lowerQuality(q, e.quality), lowerQuality('estimated', dayKcal.quality)),
    algorithmVersion: MACRO_ENERGY_VERSION,
  };
}

// Supplement math (M3g plan §4.3, spec D36). Arithmetic on label values, not
// physiology: what stands on a label for a dose, per unit of that dose and back.
// The caller keeps "not known" apart; nothing here turns it into 0.
import { lowerQuality, type DataQuality, type PresentReading, type Reading } from '../../types/quality.ts';
import type { CaffeineDose } from './foodMath.ts';

/** Micrograms in a unit of mass. */
const UG_IN = { µg: 1, mg: 1000, g: 1_000_000 } as const;
export type MassUnit = keyof typeof UG_IN;

/** Without the noise of binary fractions: 200 mg in 0.2 g are 1000 mg per g, and never a hair more. */
const clean = (value: number, digits: number): number => Number(value.toPrecision(digits));

/**
 * A label value for a whole dose, per unit of that dose: 200 mg in 2 pieces are
 * 100 mg per piece. Not rounded for show, so that `amountInDose` gives the label value back.
 */
export const amountPerUnit = (amount: number, dose: number): number => clean(amount / dose, 15);

/** The amount in a dose, from the amount per unit. */
export const amountInDose = (perUnit: number, dose: number): number => clean(perUnit * dose, 12);

/** The same mass in another unit. */
export const convertMass = (value: number, from: MassUnit, to: MassUnit): number =>
  from === to ? value : clean((value * UG_IN[from]) / UG_IN[to], 15);

/** An amount that belongs to `dose`, for another dose. The same dose gives the same number, without rounding noise. */
export const amountInOtherDose = (amount: number, dose: number, other: number): number =>
  dose === other ? amount : amountInDose(amountPerUnit(amount, dose), other);

// ---- Caffeine of the log ---------------------------------------------------------

/**
 * The parts of a supplement entry that an engine may see (D36): of its
 * ingredients only the caffeine. The others are logged and shown, and have no
 * field here on purpose.
 */
export type SupplementEntryInput =
  | { status: 'taken'; time: string | null; caffeineMg: number | null; quality: DataQuality }
  | { status: 'skipped' };

/** One dose per entry taken with caffeine, in the order given. A skipped one has none, one not known is not listed. */
export function supplementCaffeineDoses(entries: readonly SupplementEntryInput[]): CaffeineDose[] {
  return entries.flatMap((e): CaffeineDose[] =>
    e.status === 'taken' && e.caffeineMg !== null && e.caffeineMg > 0
      ? [{ time: e.time, overMin: null, caffeineMg: { value: e.caffeineMg, quality: e.quality, source: 'supplement-log' } }]
      : [],
  );
}

/**
 * The caffeine of a day from both logs: the total of the foods (`dayTotals`)
 * and the supplements taken. The quality is the lower one, at best `estimated`
 * like every total of a day (M2 Q3; convention). An amount that is not known
 * adds nothing, so the caller says for which entries that is. The source is
 * the food log as soon as a food is part of the sum. Missing when neither log
 * has a value.
 */
export function dayCaffeine(foods: Reading<number>, supplements: readonly SupplementEntryInput[]): Reading<number> {
  const doses = supplementCaffeineDoses(supplements).map((d) => d.caffeineMg);
  if (doses.length === 0) return foods;
  const known: PresentReading<number>[] = foods.source === 'missing' ? doses : [foods, ...doses];
  return {
    value: known.reduce((sum, d) => sum + d.value, 0),
    quality: known.reduce<DataQuality>((q, d) => lowerQuality(q, d.quality), 'estimated'),
    source: foods.source === 'missing' ? 'supplement-log' : 'food-log',
  };
}

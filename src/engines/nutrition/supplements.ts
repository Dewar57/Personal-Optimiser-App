// Supplement math (M3g plan §4.3, spec D36). Arithmetic on label values, not
// physiology: what stands on a label for a dose, per unit of that dose and back.
// The caller keeps "not known" apart; nothing here turns it into 0.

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

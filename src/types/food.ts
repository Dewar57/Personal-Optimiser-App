// Shared food vocabulary (spec D25 and D32, M3d plan Q14). Storage schemas and
// the nutrition engine both build on these lists.

/** What `nutrients` and serving amounts refer to (Q14). Recipes are per 100 g. */
export const NUTRIENT_BASES = ['100g', '100ml'] as const;
export type NutrientBasis = (typeof NUTRIENT_BASES)[number];

/** Unit of an amount: grams or millilitres (Q14). */
export const AMOUNT_UNITS = ['g', 'ml'] as const;
export type AmountUnit = (typeof AMOUNT_UNITS)[number];

export const BASIS_UNIT: Readonly<Record<NutrientBasis, AmountUnit>> = { '100g': 'g', '100ml': 'ml' };

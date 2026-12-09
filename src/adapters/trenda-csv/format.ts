/** Trenda's CSV columns, in export order (reference/trenda/Trenda_final.html). */
export const TRENDA_COLUMNS = ['Date', 'Weight', 'Calories', 'Waist', 'Training'] as const;
export type TrendaColumn = (typeof TRENDA_COLUMNS)[number];

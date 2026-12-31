import type { EatenKcal } from '../../adapters/food/day-intake.ts';
import type { FoodDayView } from '../../adapters/food/day-view.ts';
import { LOW_DAY_KCAL } from '../../engines/nutrition/foodIntake.ts';
import type { NutrientTotal } from '../../engines/nutrition/foodMath.ts';
import type { Food, FoodEntry, FoodSource } from '../../storage/schema/food.ts';
import { BASIS_UNIT } from '../../types/food.ts';
import { isPresent } from '../../types/quality.ts';
import { fmtInt } from '../energy/format.ts';

/** An amount of food with at most one decimal, e.g. "37.5". */
export const fmtAmount = (amount: number): string => amount.toLocaleString('en', { maximumFractionDigits: 1 });

/** How long after a tap that logs the page may change, ms, while a tick shows: the second tap of a double tap must not land on what comes into its place. */
export const LOGGED_TICK_MS = 400;

/** A wrapping line of controls. */
export const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0' } as const;

/** Where a food's values come from, in words (plan §5). */
export const FOOD_SOURCE_LABELS: Readonly<Record<FoodSource, string>> = {
  label: 'label',
  own: 'own estimate',
  fdc: 'USDA FoodData Central',
  ndb: 'NutriDatabáze',
  off: 'Open Food Facts',
  recipe: 'own recipe',
};

/** The line under a food's name where one is picked: brand, energy, quality. */
export const foodSummary = (f: Food): string =>
  [...(f.brand ? [f.brand] : []), `${fmtInt(f.nutrients.kcal)} kcal per 100 ${BASIS_UNIT[f.basis]}`, f.quality].join(' · ');

/** "80 mg caffeine"; null when it is not known or rounds to 0, which is most foods. */
export const caffeineText = ({ caffeineMg }: { caffeineMg?: number | null | undefined }): string | null =>
  caffeineMg != null && Math.round(caffeineMg) > 0 ? `${fmtInt(caffeineMg)} mg caffeine` : null;

/** "250 ml"; null for a quick add, which has no amount. */
export const amountText = ({ amount, unit }: Pick<FoodEntry, 'amount' | 'unit'>): string | null =>
  amount === null || unit === null ? null : `${fmtAmount(amount)} ${unit}`;

/** How many entries a copied meal has, in words. */
export const foodCount = (n: number): string => `${String(n)} ${n === 1 ? 'food' : 'foods'}`;

/** The parts of what an entry holds, in the same words on the day and on Add food. Amount and caffeine: none or one. */
export function entryParts(entry: FoodEntry) {
  const { nutrients, drunkOverMin, quality } = entry;
  const amount = amountText(entry);
  const caffeine = caffeineText(nutrients);
  return {
    amount: amount === null ? [] : [amount],
    kcal: `${fmtInt(nutrients.kcal)} kcal`,
    protein: nutrients.proteinG === null ? 'protein not known' : `${fmtInt(nutrients.proteinG)} g protein`,
    caffeine: caffeine === null ? [] : [drunkOverMin === undefined ? caffeine : `${caffeine} over ${String(drunkOverMin)} min`],
    quality,
  };
}

/** What an entry holds, on one line. */
export function entryValues(entry: FoodEntry): string[] {
  const { amount, kcal, protein, caffeine, quality } = entryParts(entry);
  return [...amount, kcal, protein, ...caffeine, quality];
}

/** A typed number that is no barcode, on the scan page and in the search. */
export const NOT_A_BARCODE = 'Not a valid barcode: type all 8, 12 or 13 digits and check them.';

/** The parent page of what is opened from the day. */
export const DAY_VIEW = { href: '#/food', label: 'the day' };

/** Stands for "no meal picked" in an address that goes on after the meal. */
export const NO_MEAL = '-';

/** A sum with entries that do not state the value is a lower bound (rule 3). */
export function loggedText({ total, unknownEntries }: NutrientTotal, unit: string, entryCount: number): string {
  if (entryCount === 0) return '–';
  if (!isPresent(total)) return 'not known';
  return `${unknownEntries > 0 ? '≥ ' : ''}${fmtInt(total.value)} ${unit}`;
}

/** "1,240", "≥ 1,240" on a day that does not count for the TDEE (Q15), "–" without anything logged. */
export const eatenText = ({ total, isAtLeast }: EatenKcal): string => (isPresent(total) ? `${isAtLeast ? '≥ ' : ''}${fmtInt(total.value)}` : '–');

/**
 * The kcal of a day as Today and Food show them. Without food, or with a low day that is not
 * marked complete, the kcal typed into the day log in December are what was eaten (Q13).
 */
export function dayKcal({ eaten, totals }: FoodDayView) {
  const { total, isFromDayLog } = eaten;
  return {
    value: total.value,
    text: eatenText(eaten),
    isFromDayLog,
    note: isFromDayLog
      ? `From the day log; ${totals.entryCount === 0 ? 'no food is logged' : `the food logged is under ${String(LOW_DAY_KCAL)} kcal`}.`
      : null,
  };
}

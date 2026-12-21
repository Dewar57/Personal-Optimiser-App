import type { FoodSource } from '../../storage/schema/food.ts';

/** An amount of food with at most one decimal, e.g. "37.5". */
export const fmtAmount = (amount: number): string => amount.toLocaleString('en', { maximumFractionDigits: 1 });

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

/** Stands for "no meal picked" in an address that goes on after the meal. */
export const NO_MEAL = '-';

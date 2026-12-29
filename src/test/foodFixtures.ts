// Synthetic food-log records for storage tests; not taken from any real label
// or database.
import type { Food, FoodDay, FoodEntry } from '../storage/schema/food.ts';

const STAMP = '2026-12-21T10:00:00.000Z';

/** A seeded starter food (fixed `fdc-…` id, plan §2). */
export const fdcOats: Food = {
  id: 'fdc-173904',
  kind: 'food',
  name: 'Ovesné vločky',
  nameEn: 'Oats',
  basis: '100g',
  nutrients: { kcal: 379, proteinG: 13.2, fatG: 6.5, carbsG: 60, fibreG: 10, caffeineMg: 0 },
  servings: [],
  source: 'fdc',
  quality: 'estimated',
  sourceRef: { fdcId: 173904 },
  favourite: false,
  archived: false,
  revision: 1,
  createdAt: STAMP,
  updatedAt: STAMP,
  schemaVersion: 1,
};

/** A drink per 100 ml, typed from a label. */
export const labelMilk: Food = {
  id: 'milk-1',
  kind: 'food',
  name: 'Mléko polotučné',
  barcode: '4006381333931',
  basis: '100ml',
  nutrients: { kcal: 47, proteinG: 3.4, fatG: 1.5, carbsG: 4.9, fibreG: null },
  densityGPerMl: 1.03,
  densityQuality: 'measured',
  servings: [{ label: '1 hrnek', amount: 250, unit: 'ml' }],
  source: 'label',
  quality: 'measured',
  favourite: true,
  archived: false,
  revision: 2,
  createdAt: STAMP,
  updatedAt: '2026-12-21T11:00:00.000Z',
  schemaVersion: 1,
};

export const porridge: Food = {
  id: 'recipe-porridge',
  kind: 'recipe',
  name: 'Ovesná kaše',
  basis: '100g',
  nutrients: { kcal: 110, proteinG: 4.5, fatG: 3.1, carbsG: 15, fibreG: 1.8 },
  servings: [{ label: '1 porce', amount: 350, unit: 'g' }],
  source: 'recipe',
  quality: 'estimated',
  recipe: {
    ingredients: [
      { foodId: fdcOats.id, amount: 80, unit: 'g' },
      { foodId: labelMilk.id, amount: 250, unit: 'ml' },
    ],
    rawTotalG: 337,
    cookedYieldG: 360,
  },
  favourite: false,
  archived: false,
  revision: 1,
  createdAt: STAMP,
  updatedAt: STAMP,
  schemaVersion: 1,
};

export const milkEntry: FoodEntry = {
  id: 'entry-milk',
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  time: '07:45',
  meal: 'breakfast',
  foodId: labelMilk.id,
  name: labelMilk.name,
  amount: 250,
  unit: 'ml',
  portion: 'serving',
  nutrients: { kcal: 117.5, proteinG: 8.5, fatG: 3.75, carbsG: 12.25, fibreG: null },
  quality: 'estimated',
  source: 'label',
  foodRevision: 2,
  schemaVersion: 1,
};

export const quickAdd: FoodEntry = {
  id: 'entry-quick',
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  time: null,
  meal: 'snacks',
  foodId: null,
  name: 'Quick add',
  amount: null,
  unit: null,
  portion: null,
  nutrients: { kcal: 250, proteinG: 10, fatG: null, carbsG: null, fibreG: null },
  quality: 'assumed',
  source: 'quick-add',
  schemaVersion: 1,
};

/** A caffeinated drink typed from a label, with a stated zero for alcohol (D33). */
export const energyDrink: Food = {
  id: 'energy-drink-1',
  kind: 'food',
  name: 'Energetický nápoj',
  basis: '100ml',
  nutrients: { kcal: 45, proteinG: 0, fatG: 0, carbsG: 11, fibreG: null, caffeineMg: 30, alcoholG: 0 },
  servings: [{ label: '1 plechovka', amount: 250, unit: 'ml' }],
  source: 'label',
  quality: 'measured',
  favourite: false,
  archived: false,
  revision: 1,
  createdAt: STAMP,
  updatedAt: STAMP,
  schemaVersion: 1,
};

export const energyDrinkEntry: FoodEntry = {
  id: 'entry-energy-drink',
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  time: '14:10',
  meal: 'snacks',
  foodId: energyDrink.id,
  name: energyDrink.name,
  amount: 250,
  unit: 'ml',
  portion: 'serving',
  nutrients: { kcal: 112.5, proteinG: 0, fatG: 0, carbsG: 27.5, fibreG: null, caffeineMg: 75, alcoholG: 0 },
  quality: 'estimated',
  source: 'label',
  foodRevision: 1,
  schemaVersion: 1,
};

/** Yerba mate typed from a bag, per 100 g of dry leaf (D36). */
export const mateLeaf: Food = {
  id: 'mate-1',
  kind: 'food',
  name: 'Yerba maté',
  nameEn: 'Yerba mate',
  basis: '100g',
  nutrients: { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0, fibreG: 0 },
  caffeineMgPerG: 9,
  servings: [],
  source: 'own',
  quality: 'assumed',
  favourite: false,
  archived: false,
  revision: 1,
  createdAt: STAMP,
  updatedAt: STAMP,
  schemaVersion: 1,
};

/** A gourd of 50 g, drunk over an hour and a half. */
export const mateEntry: FoodEntry = {
  id: 'entry-mate',
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  time: '08:00',
  meal: 'breakfast',
  foodId: mateLeaf.id,
  name: mateLeaf.name,
  amount: 50,
  unit: 'g',
  portion: 'weighed',
  drunkOverMin: 90,
  nutrients: { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0, fibreG: 0, caffeineMg: 450 },
  quality: 'assumed',
  source: 'own',
  foodRevision: 1,
  schemaVersion: 1,
};

export const incompleteDay: FoodDay = { date: '2026-12-19', status: 'incomplete', schemaVersion: 1 };

/** An empty food log: the energy view then uses the day logs' own intake. */
export const NO_FOOD: { entries: FoodEntry[]; days: FoodDay[] } = { entries: [], days: [] };

/** For `<FoodScreen seed>`: keeps the starter foods out of a test's library. */
export const noSeed = (): Promise<void> => Promise.resolve();

import { describe, expect, expectTypeOf, it } from 'vitest';
import { nutrientsForAmount, recipeNutrients, type EntryInput, type RecipeFoodInput } from '../../engines/nutrition/foodMath.ts';
import { fdcOats, mateEntry, mateLeaf } from '../../test/foodFixtures.ts';
import {
  DEFAULT_FOOD_SETTINGS,
  EntryNutrientsSchema,
  FoodDaySchema,
  FoodEntrySchema,
  FoodSchema,
  FoodSettingsSchema,
  isStarterFoodId,
  NutrientsSchema,
  type Food,
  type FoodEntry,
} from './food.ts';

const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }): string[] =>
  r.error?.issues.map((i) => i.path.map(String).join('.')) ?? [];

const STAMP = '2026-12-21T10:00:00.000Z';

// Synthetic values; not taken from any real label or database.
const labelFood: Food = {
  id: '6f1c2b3a-4d5e-4f60-8a7b-9c0d1e2f3a4b',
  kind: 'food',
  name: 'Bílý jogurt',
  nameEn: 'Plain yoghurt',
  brand: 'Testovací mlékárna',
  barcode: '4006381333931',
  basis: '100g',
  nutrients: { kcal: 64, proteinG: 4.2, fatG: 3, carbsG: 4.8, fibreG: null, sugarsG: 4.8, saturatedFatG: 2, saltG: 0.13 },
  servings: [{ label: '1 kelímek', amount: 150, unit: 'g' }],
  source: 'label',
  quality: 'measured',
  favourite: false,
  archived: false,
  revision: 1,
  createdAt: STAMP,
  updatedAt: STAMP,
  schemaVersion: 1,
};

const recipe: Food = {
  id: 'b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e',
  kind: 'recipe',
  name: 'Ovesná kaše',
  basis: '100g',
  nutrients: { kcal: 110, proteinG: 4.5, fatG: 3.1, carbsG: 15, fibreG: 1.8 },
  servings: [{ label: '1 porce', amount: 350, unit: 'g' }],
  source: 'recipe',
  quality: 'estimated',
  recipe: {
    ingredients: [
      { foodId: 'fdc-173904', amount: 80, unit: 'g' },
      { foodId: 'milk-1', amount: 250, unit: 'ml' },
    ],
    rawTotalG: 337,
    cookedYieldG: 360,
  },
  favourite: true,
  archived: false,
  revision: 3,
  createdAt: STAMP,
  updatedAt: STAMP,
  schemaVersion: 1,
};

const entry: FoodEntry = {
  id: '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
  date: '2026-12-21',
  timeZone: 'Europe/Prague',
  time: '07:45',
  meal: 'breakfast',
  foodId: labelFood.id,
  name: labelFood.name,
  amount: 150,
  unit: 'g',
  portion: 'weighed',
  nutrients: { kcal: 96, proteinG: 6.3, fatG: 4.5, carbsG: 7.2, fibreG: null },
  quality: 'measured',
  source: 'label',
  foodRevision: 1,
  schemaVersion: 1,
};

const quickAdd: FoodEntry = {
  id: '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e',
  date: '2026-12-21',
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

describe('NutrientsSchema', () => {
  it('keeps missing values as null and optional ones absent', () => {
    const n = { kcal: 120, proteinG: null, fatG: null, carbsG: null, fibreG: null };
    expect(NutrientsSchema.parse(n)).toEqual(n);
  });

  it('requires kcal and every core macro key, even when null', () => {
    expect(NutrientsSchema.safeParse({ proteinG: 1, fatG: 1, carbsG: 1, fibreG: 1 }).success).toBe(false);
    expect(NutrientsSchema.safeParse({ kcal: 100, proteinG: 1, fatG: 1, carbsG: 1 }).success).toBe(false);
  });

  it('enforces bounds', () => {
    const base = { kcal: 100, proteinG: 1, fatG: 1, carbsG: 1, fibreG: 1 };
    expect(NutrientsSchema.safeParse({ ...base, kcal: -1 }).success).toBe(false);
    expect(NutrientsSchema.safeParse({ ...base, kcal: 902 }).success).toBe(true); // lard (Q71)
    expect(NutrientsSchema.safeParse({ ...base, kcal: 902.1 }).success).toBe(false);
    expect(NutrientsSchema.safeParse({ ...base, proteinG: 100.1 }).success).toBe(false);
    expect(NutrientsSchema.safeParse({ ...base, fibreG: -0.1 }).success).toBe(false);
    expect(NutrientsSchema.safeParse({ ...base, saltG: Number.NaN }).success).toBe(false);
  });
});

describe('caffeine and alcohol (D33)', () => {
  const base = { kcal: 45, proteinG: 0, fatG: 0, carbsG: 11, fibreG: null };
  const entryBase = { kcal: 112.5, proteinG: 0, fatG: 0, carbsG: 27.5, fibreG: null };
  const withNutrients = (nutrients: object) => FoodEntrySchema.safeParse({ ...entry, nutrients: { ...entryBase, ...nutrients } });

  it('are optional per 100, and null, 0 and absent stay as given', () => {
    for (const n of [base, { ...base, caffeineMg: 30, alcoholG: 0 }, { ...base, caffeineMg: null, alcoholG: null }]) {
      expect(NutrientsSchema.parse(n)).toEqual(n);
    }
  });

  it('are bounded per 100', () => {
    expect(NutrientsSchema.safeParse({ ...base, caffeineMg: 10_000, alcoholG: 100 }).success).toBe(true);
    expect(paths(NutrientsSchema.safeParse({ ...base, caffeineMg: 10_001 }))).toEqual(['caffeineMg']);
    expect(paths(NutrientsSchema.safeParse({ ...base, caffeineMg: -1 }))).toEqual(['caffeineMg']);
    expect(paths(NutrientsSchema.safeParse({ ...base, alcoholG: 100.1 }))).toEqual(['alcoholG']);
    expect(paths(NutrientsSchema.safeParse({ ...base, alcoholG: -0.1 }))).toEqual(['alcoholG']);
  });

  it('counts alcohol, not caffeine, in the 100 g mass check', () => {
    const nutrients = { kcal: 600, proteinG: 5, fatG: 30, carbsG: 50, fibreG: 5 };
    expect(FoodSchema.safeParse({ ...labelFood, nutrients: { ...nutrients, alcoholG: 10, caffeineMg: 500 } }).success).toBe(true);
    expect(paths(FoodSchema.safeParse({ ...labelFood, nutrients: { ...nutrients, alcoholG: 15 } }))).toEqual(['nutrients']);
  });

  it('are optional in an entry snapshot, a quick add included', () => {
    for (const n of [{}, { caffeineMg: 75, alcoholG: 0 }, { caffeineMg: null, alcoholG: null }]) {
      expect(withNutrients(n).data?.nutrients).toEqual({ ...entryBase, ...n });
    }
    expect(FoodEntrySchema.safeParse({ ...quickAdd, nutrients: { ...quickAdd.nutrients, alcoholG: 20 } }).success).toBe(true);
  });

  it('are bounded in an entry snapshot', () => {
    expect(withNutrients({ caffeineMg: 1000, alcoholG: 1000 }).success).toBe(true);
    expect(paths(withNutrients({ caffeineMg: 1001 }))).toEqual(['nutrients.caffeineMg']);
    expect(paths(withNutrients({ alcoholG: -1 }))).toEqual(['nutrients.alcoholG']);
  });
});

describe('yerba mate per gram of dry leaf (D36)', () => {
  const parse = (change: object, food: Food = mateLeaf) => FoodSchema.safeParse({ ...food, ...change });

  it('is optional on a food per 100 g, and bounded', () => {
    expect(FoodSchema.parse(mateLeaf)).toEqual(mateLeaf);
    expect(FoodSchema.parse(labelFood)).not.toHaveProperty('caffeineMgPerG');
    for (const caffeineMgPerG of [0, 100]) expect(parse({ caffeineMgPerG }).success).toBe(true);
    for (const caffeineMgPerG of [-1, 100.1, null, '9']) expect(paths(parse({ caffeineMgPerG }))).toEqual(['caffeineMgPerG']);
  });

  it('is not for a drink, a recipe or beside caffeine per 100 g', () => {
    expect(paths(parse({ basis: '100ml' }))).toEqual(['caffeineMgPerG']);
    expect(paths(parse({ caffeineMgPerG: 9 }, recipe))).toEqual(['caffeineMgPerG']);
    expect(paths(parse({ nutrients: { ...mateLeaf.nutrients, caffeineMg: 900 } }))).toEqual(['caffeineMgPerG']);
    expect(paths(parse({ nutrients: { ...mateLeaf.nutrients, caffeineMg: 0 } }))).toEqual(['caffeineMgPerG']);
    expect(parse({ nutrients: { ...mateLeaf.nutrients, caffeineMg: null } }).success).toBe(true);
  });

  it('takes the length of a session in whole minutes, only on an entry of a food', () => {
    const length = (drunkOverMin: unknown) => FoodEntrySchema.safeParse({ ...mateEntry, drunkOverMin });
    expect(FoodEntrySchema.parse(mateEntry)).toEqual(mateEntry);
    expect(FoodEntrySchema.parse(entry)).not.toHaveProperty('drunkOverMin');
    for (const min of [1, 720]) expect(length(min).success).toBe(true);
    for (const min of [0, 721, 7.5, null]) expect(paths(length(min))).toEqual(['drunkOverMin']);
    // Without a start it still has a length.
    expect(FoodEntrySchema.safeParse({ ...mateEntry, time: null }).success).toBe(true);
    expect(paths(FoodEntrySchema.safeParse({ ...quickAdd, drunkOverMin: 60 }))).toEqual(['drunkOverMin']);
  });
});

describe('isStarterFoodId', () => {
  it('knows the foods the app adds itself, and no others', () => {
    expect(['fdc-173904', 'drink-beer-10', 'drink-cola'].every(isStarterFoodId)).toBe(true);
    const others = ['ndb-0101001', 'milk-1', 'drink-', 'drink', 'fdc-', 'fdc-x', 'my-drink-1', labelFood.id];
    expect(others.filter(isStarterFoodId)).toEqual([]);
  });
});

describe('FoodSchema', () => {
  it('accepts a label food and a recipe', () => {
    expect(FoodSchema.parse(labelFood)).toEqual(labelFood);
    expect(FoodSchema.parse(recipe)).toEqual(recipe);
  });

  it('accepts a food with every macro missing (Q12)', () => {
    const f = { ...labelFood, nutrients: { kcal: 50, proteinG: null, fatG: null, carbsG: null, fibreG: null } };
    expect(FoodSchema.safeParse(f).success).toBe(true);
  });

  it('rejects an invalid barcode check digit', () => {
    expect(paths(FoodSchema.safeParse({ ...labelFood, barcode: '4006381333932' }))).toEqual(['barcode']);
    expect(paths(FoodSchema.safeParse({ ...labelFood, barcode: '12345' }))).toEqual(['barcode']);
  });

  it('ties quality to the source (plan §5)', () => {
    expect(paths(FoodSchema.safeParse({ ...labelFood, quality: 'estimated' }))).toEqual(['quality']);
    expect(FoodSchema.safeParse({ ...labelFood, source: 'own', quality: 'assumed' }).success).toBe(true);
    expect(paths(FoodSchema.safeParse({ ...labelFood, source: 'own', quality: 'measured' }))).toEqual(['quality']);
    const fdc = { ...labelFood, source: 'fdc', sourceRef: { fdcId: 173904 } };
    expect(FoodSchema.safeParse({ ...fdc, quality: 'estimated' }).success).toBe(true);
    expect(paths(FoodSchema.safeParse({ ...fdc, quality: 'measured' }))).toEqual(['quality']);
    const off = { ...labelFood, source: 'off', sourceRef: { offCode: labelFood.barcode, retrievedOn: '2026-12-21' } };
    expect(FoodSchema.safeParse({ ...off, quality: 'assumed' }).success).toBe(true);
    expect(FoodSchema.safeParse({ ...off, quality: 'measured' }).success).toBe(true);
    expect(paths(FoodSchema.safeParse({ ...off, quality: 'estimated' }))).toEqual(['quality']);
  });

  it('needs the source reference of a database food', () => {
    expect(paths(FoodSchema.safeParse({ ...labelFood, source: 'fdc', quality: 'estimated' }))).toEqual(['sourceRef']);
    const ndb = { ...labelFood, source: 'ndb', quality: 'estimated', ediblePortion: 0.85 };
    expect(paths(FoodSchema.safeParse({ ...ndb, sourceRef: { ndbCode: '0101001' } }))).toEqual(['sourceRef']);
    expect(FoodSchema.safeParse({ ...ndb, sourceRef: { ndbCode: '0101001', ndbVersion: '2025' } }).success).toBe(true);
    expect(paths(FoodSchema.safeParse({ ...labelFood, source: 'off', quality: 'assumed' }))).toEqual(['sourceRef']);
  });

  it('bounds the edible portion to (0, 1]', () => {
    expect(FoodSchema.safeParse({ ...labelFood, ediblePortion: 1 }).success).toBe(true);
    expect(FoodSchema.safeParse({ ...labelFood, ediblePortion: null }).success).toBe(true);
    expect(FoodSchema.safeParse({ ...labelFood, ediblePortion: 0 }).success).toBe(false);
    expect(FoodSchema.safeParse({ ...labelFood, ediblePortion: 1.1 }).success).toBe(false);
  });

  it('rejects macros above 100 g per 100 g, but not per 100 ml', () => {
    const heavy = { kcal: 400, proteinG: 0, fatG: 0, carbsG: 99, fibreG: 5 };
    expect(paths(FoodSchema.safeParse({ ...labelFood, nutrients: heavy }))).toEqual(['nutrients']);
    const syrup = { ...labelFood, basis: '100ml', servings: [], nutrients: heavy, densityGPerMl: 1.33 };
    expect(FoodSchema.safeParse(syrup).success).toBe(true);
  });

  it('rejects sugars above carbohydrate and saturates above fat, beyond rounding, but not in a recipe', () => {
    const base = { kcal: 100, proteinG: 1, fatG: 2, carbsG: 10, fibreG: 1 };
    const parse = (food: Food, change: Partial<Food['nutrients']>) => FoodSchema.safeParse({ ...food, nutrients: { ...base, ...change } });
    expect(parse(labelFood, { sugarsG: 11 }).success).toBe(true);
    expect(paths(parse(labelFood, { sugarsG: 11.5 }))).toEqual(['nutrients.sugarsG']);
    expect(paths(parse(labelFood, { saturatedFatG: 3.5 }))).toEqual(['nutrients.saturatedFatG']);
    expect(parse(labelFood, { carbsG: null, sugarsG: 11.5 }).success).toBe(true);
    // Computed: cooking down concentrates the rounding of its ingredients.
    expect(parse(recipe, { sugarsG: 14, saturatedFatG: 6 }).success).toBe(true);
  });

  it('keeps servings in the food unit, unique by label', () => {
    expect(paths(FoodSchema.safeParse({ ...labelFood, servings: [{ label: 'sklenice', amount: 250, unit: 'ml' }] }))).toEqual(['servings']);
    const twice = [
      { label: '1 kelímek', amount: 150, unit: 'g' },
      { label: '1 KELÍMEK', amount: 140, unit: 'g' },
    ];
    expect(paths(FoodSchema.safeParse({ ...labelFood, servings: twice }))).toEqual(['servings']);
    expect(FoodSchema.safeParse({ ...labelFood, servings: [{ label: '1 kus', amount: 0, unit: 'g' }] }).success).toBe(false);
  });

  it('accepts a drink per 100 ml with ml servings and an unknown density (Q14)', () => {
    const milk = {
      ...labelFood,
      basis: '100ml',
      servings: [{ label: '1 sklenice', amount: 250, unit: 'ml' }],
      densityGPerMl: null,
    };
    expect(FoodSchema.safeParse(milk).success).toBe(true);
    expect(paths(FoodSchema.safeParse({ ...labelFood, densityGPerMl: 1.03 }))).toEqual(['densityGPerMl']);
    expect(FoodSchema.safeParse({ ...milk, densityGPerMl: 3 }).success).toBe(false);
    // Q60: the quality goes with a density; one from before v9 has none.
    expect(FoodSchema.safeParse({ ...milk, densityGPerMl: 1.03 }).success).toBe(true);
    expect(FoodSchema.safeParse({ ...milk, densityGPerMl: 1.03, densityQuality: 'assumed' }).success).toBe(true);
    expect(FoodSchema.safeParse({ ...milk, densityGPerMl: 1.03, densityQuality: 'estimated' }).success).toBe(false);
    expect(paths(FoodSchema.safeParse({ ...milk, densityQuality: 'measured' }))).toEqual(['densityQuality']);
  });

  it('rejects a recipe without ingredients, or containing itself', () => {
    const empty = { ...recipe, recipe: { ...recipe.recipe, ingredients: [] } };
    expect(paths(FoodSchema.safeParse(empty))).toEqual(['recipe.ingredients']);
    const self = { ...recipe, recipe: { ...recipe.recipe, ingredients: [{ foodId: recipe.id, amount: 10, unit: 'g' }] } };
    expect(paths(FoodSchema.safeParse(self))).toEqual(['recipe']);
  });

  it('takes a recipe without a raw total only with a cooked weight (Q52)', () => {
    const unweighed = { ...recipe, recipe: { ...recipe.recipe, rawTotalG: null } };
    expect(FoodSchema.safeParse(unweighed).success).toBe(true);
    const none = { ...recipe, recipe: { ingredients: recipe.recipe?.ingredients, rawTotalG: null } };
    expect(paths(FoodSchema.safeParse(none))).toEqual(['recipe.rawTotalG']);
  });

  it('keeps recipes and foods apart (Q13)', () => {
    expect(paths(FoodSchema.safeParse({ ...recipe, recipe: undefined }))).toEqual(['recipe']);
    expect(paths(FoodSchema.safeParse({ ...labelFood, recipe: recipe.recipe }))).toEqual(['recipe']);
    expect(FoodSchema.safeParse({ ...recipe, source: 'label', quality: 'measured' }).success).toBe(false);
    expect(paths(FoodSchema.safeParse({ ...recipe, quality: 'measured' }))).toEqual(['quality']);
    expect(FoodSchema.safeParse({ ...recipe, quality: 'assumed' }).success).toBe(true);
    expect(paths(FoodSchema.safeParse({ ...recipe, basis: '100ml', servings: [] }))).toEqual(['basis']);
    expect(paths(FoodSchema.safeParse({ ...recipe, barcode: labelFood.barcode }))).toEqual(['barcode']);
  });

  it('accepts Open Food Facts product facts on a food, not on a recipe', () => {
    const facts = { ingredientsText: 'mléko, jogurtová kultura', allergens: ['en:milk'], traces: [], source: 'off', retrievedOn: '2026-12-21' };
    expect(FoodSchema.safeParse({ ...labelFood, facts }).success).toBe(true);
    expect(FoodSchema.safeParse({ ...labelFood, facts: { ...facts, ingredientsText: null } }).success).toBe(true);
    expect(paths(FoodSchema.safeParse({ ...recipe, facts }))).toEqual(['facts']);
    expect(FoodSchema.safeParse({ ...labelFood, facts: { ...facts, source: 'label' } }).success).toBe(false);
  });

  it('rejects unknown fields, empty names, bad ids and an old revision 0', () => {
    expect(FoodSchema.safeParse({ ...labelFood, score: 'A' }).success).toBe(false);
    expect(FoodSchema.safeParse({ ...labelFood, name: '  ' }).success).toBe(false);
    expect(FoodSchema.safeParse({ ...labelFood, id: 'NDB-0101' }).success).toBe(false);
    expect(FoodSchema.safeParse({ ...labelFood, revision: 0 }).success).toBe(false);
    expect(FoodSchema.safeParse({ ...labelFood, source: 'estimate' }).success).toBe(false);
    expect(paths(FoodSchema.safeParse({ ...labelFood, updatedAt: '2026-12-20T10:00:00.000Z' }))).toEqual(['updatedAt']);
  });
});

describe('FoodEntrySchema', () => {
  it('accepts an entry of a food and a quick add without a food (Q15)', () => {
    expect(FoodEntrySchema.parse(entry)).toEqual(entry);
    expect(FoodEntrySchema.parse(quickAdd)).toEqual(quickAdd);
  });

  it('keeps missing macros null in the snapshot', () => {
    expect(FoodEntrySchema.safeParse({ ...quickAdd, nutrients: { kcal: 0, proteinG: null, fatG: null, carbsG: null, fibreG: null } }).success).toBe(true);
    expect(FoodEntrySchema.safeParse({ ...quickAdd, nutrients: { kcal: null, proteinG: null, fatG: null, carbsG: null, fibreG: null } }).success).toBe(false);
  });

  it('rejects a quick add with a food, an amount, a portion or more than assumed quality', () => {
    expect(paths(FoodEntrySchema.safeParse({ ...quickAdd, foodId: labelFood.id }))).toEqual(['foodId']);
    expect(paths(FoodEntrySchema.safeParse({ ...quickAdd, amount: 100, unit: 'g' }))).toEqual(['amount']);
    expect(paths(FoodEntrySchema.safeParse({ ...quickAdd, portion: 'guess' }))).toEqual(['portion']);
    expect(paths(FoodEntrySchema.safeParse({ ...quickAdd, quality: 'estimated' }))).toEqual(['quality']);
    expect(paths(FoodEntrySchema.safeParse({ ...quickAdd, foodRevision: 1 }))).toEqual(['foodRevision']);
  });

  it('requires food, amount, unit, portion and revision on a food entry', () => {
    expect(paths(FoodEntrySchema.safeParse({ ...entry, foodId: null }))).toEqual(['foodId']);
    expect(paths(FoodEntrySchema.safeParse({ ...entry, amount: null }))).toEqual(['amount']);
    expect(paths(FoodEntrySchema.safeParse({ ...entry, unit: null }))).toEqual(['amount']);
    expect(paths(FoodEntrySchema.safeParse({ ...entry, portion: null }))).toEqual(['portion']);
    expect(paths(FoodEntrySchema.safeParse({ ...entry, foodRevision: undefined }))).toEqual(['foodRevision']);
  });

  it('caps quality by portion: serving at estimated, guess at assumed (plan §5)', () => {
    expect(FoodEntrySchema.safeParse({ ...entry, portion: 'serving', quality: 'estimated' }).success).toBe(true);
    expect(paths(FoodEntrySchema.safeParse({ ...entry, portion: 'serving', quality: 'measured' }))).toEqual(['quality']);
    expect(FoodEntrySchema.safeParse({ ...entry, portion: 'guess', quality: 'assumed' }).success).toBe(true);
    expect(paths(FoodEntrySchema.safeParse({ ...entry, portion: 'guess', quality: 'estimated' }))).toEqual(['quality']);
  });

  it('caps quality by source', () => {
    expect(paths(FoodEntrySchema.safeParse({ ...entry, source: 'fdc', quality: 'measured' }))).toEqual(['quality']);
    expect(FoodEntrySchema.safeParse({ ...entry, source: 'fdc', quality: 'estimated' }).success).toBe(true);
    expect(paths(FoodEntrySchema.safeParse({ ...entry, source: 'own', quality: 'estimated' }))).toEqual(['quality']);
    expect(paths(FoodEntrySchema.safeParse({ ...entry, source: 'recipe', quality: 'measured' }))).toEqual(['quality']);
    expect(FoodEntrySchema.safeParse({ ...entry, source: 'off', quality: 'measured' }).success).toBe(true);
  });

  it('accepts an amount in ml', () => {
    expect(FoodEntrySchema.safeParse({ ...entry, amount: 250, unit: 'ml' }).success).toBe(true);
  });

  it('enforces date, time, zone, meal id and bounds', () => {
    expect(FoodEntrySchema.safeParse({ ...entry, date: '2026-02-30' }).success).toBe(false);
    expect(FoodEntrySchema.safeParse({ ...entry, time: '24:00' }).success).toBe(false);
    expect(FoodEntrySchema.safeParse({ ...entry, timeZone: 'Mars/Olympus' }).success).toBe(false);
    expect(FoodEntrySchema.safeParse({ ...entry, meal: 'Breakfast' }).success).toBe(false);
    expect(FoodEntrySchema.safeParse({ ...entry, amount: 0 }).success).toBe(false);
    expect(FoodEntrySchema.safeParse({ ...entry, amount: 5001 }).success).toBe(false);
    expect(FoodEntrySchema.safeParse({ ...entry, nutrients: { ...entry.nutrients, kcal: 10001 } }).success).toBe(false);
    expect(FoodEntrySchema.safeParse({ ...entry, nutrients: { ...entry.nutrients, proteinG: -1 } }).success).toBe(false);
  });
});

describe('FoodDaySchema', () => {
  it('accepts a marked day and rejects other statuses', () => {
    expect(FoodDaySchema.safeParse({ date: '2026-12-21', status: 'incomplete', schemaVersion: 1 }).success).toBe(true);
    expect(FoodDaySchema.safeParse({ date: '2026-12-21', status: 'complete', schemaVersion: 1 }).success).toBe(true);
    expect(FoodDaySchema.safeParse({ date: '2026-12-21', status: 'partial', schemaVersion: 1 }).success).toBe(false);
    expect(FoodDaySchema.safeParse({ date: '21.12.2026', status: 'complete', schemaVersion: 1 }).success).toBe(false);
  });
});

describe('FoodSettingsSchema', () => {
  it('accepts the defaults', () => {
    expect(FoodSettingsSchema.parse(DEFAULT_FOOD_SETTINGS)).toEqual(DEFAULT_FOOD_SETTINGS);
  });

  it('rejects a default meal not in the list, duplicates, overlapping and reversed windows', () => {
    const s = DEFAULT_FOOD_SETTINGS;
    expect(paths(FoodSettingsSchema.safeParse({ ...s, defaultMealId: 'brunch' }))).toEqual(['defaultMealId']);
    const dupId = [...s.meals, { id: 'lunch', name: 'Late lunch', window: null }];
    expect(paths(FoodSettingsSchema.safeParse({ ...s, meals: dupId }))).toEqual(['meals']);
    const dupName = [...s.meals, { id: 'lunch-2', name: 'lunch', window: null }];
    expect(paths(FoodSettingsSchema.safeParse({ ...s, meals: dupName }))).toEqual(['meals']);
    const overlap = [...s.meals, { id: 'brunch', name: 'Brunch', window: { start: '10:00', end: '11:30' } }];
    expect(paths(FoodSettingsSchema.safeParse({ ...s, meals: overlap }))).toEqual(['meals']);
    const reversed = [{ id: 'snacks', name: 'Snacks', window: { start: '22:00', end: '06:00' } }];
    expect(paths(FoodSettingsSchema.safeParse({ ...s, meals: reversed }))).toEqual(['meals.0.window']);
    expect(FoodSettingsSchema.safeParse({ ...s, meals: [] }).success).toBe(false);
  });
});

describe('food math (engine) and the stored models', () => {
  it('takes stored foods and entries as they are', () => {
    expectTypeOf<Food>().toExtend<RecipeFoodInput>();
    expectTypeOf<FoodEntry>().toExtend<EntryInput>();
  });

  it('gives an entry snapshot the schema accepts', () => {
    const drink: Food = { ...labelFood, nutrients: { ...labelFood.nutrients, caffeineMg: 10, alcoholG: null } };
    const snapshot = nutrientsForAmount(drink, 150, 'g');
    expect(EntryNutrientsSchema.parse(snapshot)).toEqual(snapshot);
  });

  it('gives recipe nutrients and a quality the schema accepts', () => {
    const ingredients = [{ foodId: fdcOats.id, amount: 100, unit: 'g' as const }];
    const r = recipeNutrients(ingredients, [fdcOats], 300);
    if (r.nutrients === null) throw new Error(`skipped: ${r.reason}`);
    const recipe = {
      ...fdcOats,
      id: 'recipe-oats',
      kind: 'recipe',
      source: 'recipe',
      sourceRef: undefined,
      nutrients: r.nutrients,
      quality: r.quality,
      recipe: { ingredients, rawTotalG: r.rawTotalG, cookedYieldG: 300 },
    };
    expect(FoodSchema.safeParse(recipe).error).toBeUndefined();
  });
});

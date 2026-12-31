// Synthetic Open Food Facts answers: the real layout of API v3.5 with invented
// products and values.

export const OFF_EAN = '8590000000015';

const answer = (product: Record<string, unknown>) => ({
  code: OFF_EAN,
  errors: [],
  product: { code: OFF_EAN, ...product },
  result: { id: 'product_found', lc_name: 'Product found', name: 'Product found' },
  status: 'success',
  warnings: [],
});

/** Values as [number or whatever else is listed, unit]. */
type Values = Record<string, readonly [value: unknown, unit: string]>;

/** One set of values, as sold per 100 g unless changed. */
export const offSet = (values: Values, change: Record<string, unknown> = {}) => ({
  preparation: 'as_sold',
  source: 'packaging',
  per: '100g',
  per_quantity: 100,
  per_unit: 'g',
  nutrients: Object.fromEntries(Object.entries(values).map(([name, [value, unit]]) => [name, { value, unit }])),
  ...change,
});

/** The sets as they come when asked for by place. */
export const offSets = (...sets: unknown[]) => ({ nutrition: { input_sets: Object.fromEntries(sets.entries()) } });

const COMPLETE = {
  product_name: 'Testovací sušenky',
  product_name_cs: 'Testovací sušenky',
  product_name_en: 'Test biscuits',
  brands: 'Zkušebna',
  product_quantity: 150,
  product_quantity_unit: 'g',
  ingredients_text: 'Flour, butter',
  ingredients_text_cs: '_Pšeničná_ mouka, máslo (_mléko_), cukr',
  ingredients_text_en: 'Flour, butter',
  allergens_tags: ['en:gluten', 'en:milk'],
  traces_tags: ['en:nuts', 'de:Fantasienuss'],
  ...offSets(
    offSet({
      'energy-kcal': [452, 'kcal'],
      'energy-kj': [1891, 'kJ'],
      proteins: [7, 'g'],
      fat: [16, 'g'],
      carbohydrates: [68, 'g'],
      fiber: [4, 'g'],
      sugars: [20, 'g'],
      'saturated-fat': [9, 'g'],
      salt: [0.5, 'g'],
    }),
    offSet({ alcohol: [0, '% vol'], 'energy-kcal': [470, 'kcal'] }, { source: 'estimate' }),
  ),
};

/** A complete product, with some fields changed. */
export const offProduct = (change: Record<string, unknown> = {}) => answer({ ...COMPLETE, ...change });

/** A product that someone only scanned. */
export const offBareProduct = answer({ lang: 'cs' });

export const offMiss = {
  code: OFF_EAN,
  errors: [{ field: { id: 'code', value: OFF_EAN }, message: { id: 'product_not_found' } }],
  result: { id: 'product_not_found', lc_name: 'Product not found', name: 'Product not found' },
  status: 'failure',
  warnings: [],
};

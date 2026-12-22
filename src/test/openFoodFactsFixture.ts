// Synthetic Open Food Facts answers: the real layout of API v3 with invented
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

const COMPLETE = {
  product_name: 'Testovací sušenky',
  product_name_cs: 'Testovací sušenky',
  product_name_en: 'Test biscuits',
  brands: 'Zkušebna',
  product_quantity: 150,
  product_quantity_unit: 'g',
  nutrition_data_per: '100g',
  ingredients_text: 'Flour, butter',
  ingredients_text_cs: '_Pšeničná_ mouka, máslo (_mléko_), cukr',
  ingredients_text_en: 'Flour, butter',
  allergens_tags: ['en:gluten', 'en:milk'],
  traces_tags: ['en:nuts', 'de:Fantasienuss'],
  nutriments: {
    'energy-kcal_100g': 452,
    'energy-kj_100g': 1891,
    energy_100g: 1891,
    proteins_100g: 7,
    fat_100g: 16,
    carbohydrates_100g: 68,
    fiber_100g: 4,
    sugars_100g: 20,
    'saturated-fat_100g': 9,
    salt_100g: 0.5,
  },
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

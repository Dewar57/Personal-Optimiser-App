import { describe, expect, it, vi } from 'vitest';
import { FoodSchema } from '../../storage/schema/food.ts';
import { OFF_EAN, offBareProduct, offMiss, offProduct } from '../../test/openFoodFactsFixture.ts';
import { lookupOpenFoodFacts, parseOffResponse } from './openFoodFacts.ts';

const TODAY = '2026-12-22';
const found = (json: unknown) => {
  const result = parseOffResponse(json, OFF_EAN, TODAY);
  if (result.status !== 'found') throw new Error(result.status);
  return result;
};

describe('parseOffResponse', () => {
  it('reads a complete product, Czech texts first, as assumed', () => {
    const { draft, rejected } = found(offProduct());
    expect(rejected).toEqual([]);
    expect(draft).toEqual({
      name: 'Testovací sušenky',
      nameEn: 'Test biscuits',
      brand: 'Zkušebna',
      barcode: OFF_EAN,
      basis: '100g',
      nutrients: { kcal: 452, proteinG: 7, fatG: 16, carbsG: 68, fibreG: 4, sugarsG: 20, saturatedFatG: 9, saltG: 0.5 },
      servings: [{ label: '1 balení', amount: 150, unit: 'g' }],
      source: 'off',
      quality: 'assumed',
      sourceRef: { offCode: OFF_EAN, retrievedOn: TODAY },
      facts: {
        ingredientsText: 'Pšeničná mouka, máslo (mléko), cukr',
        allergens: ['en:gluten', 'en:milk'],
        traces: ['en:nuts', 'de:Fantasienuss'],
        source: 'off',
        retrievedOn: TODAY,
      },
    });
    const stamps = { createdAt: '2026-12-22T10:00:00.000Z', updatedAt: '2026-12-22T10:00:00.000Z' };
    const food = { ...draft, ...stamps, id: 'x', kind: 'food', favourite: false, archived: false, revision: 1, schemaVersion: 1 };
    expect(FoodSchema.safeParse(food).success).toBe(true);
  });

  it('keeps missing nutrients not known, and a listed zero a zero', () => {
    const { nutrients } = found(offProduct({ nutriments: { 'energy-kcal_100g': 10, fat_100g: 0 } })).draft;
    expect(nutrients).toEqual({ kcal: 10, proteinG: null, fatG: 0, carbsG: null, fibreG: null });
  });

  it.each(['energy-kj_100g', 'energy_100g'])('converts energy listed in kJ only (%s)', (field) => {
    expect(found(offProduct({ nutriments: { [field]: 1000 } })).draft.nutrients.kcal).toBe(239);
  });

  it('leaves kcal open when there is no energy, as in a product only scanned', () => {
    const { draft } = found(offBareProduct);
    expect(draft).toMatchObject({ name: '', barcode: OFF_EAN, nutrients: { kcal: null }, servings: [] });
    expect(draft).not.toHaveProperty('facts');
    expect(draft).not.toHaveProperty('brand');
  });

  it('reads a drink per 100 ml: caffeine from grams, alcohol from % vol', () => {
    const drink = { product_quantity: '330', product_quantity_unit: 'ml', nutriments: { caffeine_100g: 0.032, alcohol_100g: 5 } };
    const { draft } = found(offProduct(drink));
    expect(draft.basis).toBe('100ml');
    expect(draft.nutrients).toMatchObject({ caffeineMg: 32, alcoholG: 3.95 });
  });

  it('gives the size of a package in ml without a name, for any product and never divided (d-33)', () => {
    const read = (change: Record<string, unknown>) => found(offProduct(change)).draft;
    expect(read({ product_quantity: '330', product_quantity_unit: 'ml' })).toMatchObject({ servings: [], packageMl: 330 });
    expect(read({ quantity: '6 x 500 ml', product_quantity: 3000, product_quantity_unit: 'ml', packaging: 'can' }).packageMl).toBe(3000);
    // In g it keeps its name, and nothing is asked.
    expect(read({})).not.toHaveProperty('packageMl');
    expect(read({}).servings).toEqual([{ label: '1 balení', amount: 150, unit: 'g' }]);
    // No size, no usable size, or a size in g of a drink per 100 ml.
    for (const change of [
      { product_quantity_unit: '' },
      { product_quantity_unit: 'ml', product_quantity: undefined },
      { product_quantity_unit: 'ml', product_quantity: 0 },
      { product_quantity_unit: 'g' },
    ]) {
      const draft = read({ nutrition_data_per: '100ml', ...change });
      expect(draft).toMatchObject({ basis: '100ml', servings: [] });
      expect(draft).not.toHaveProperty('packageMl');
    }
  });

  it('does not turn % vol into grams per 100 g, and says so', () => {
    const read = (value: number) => found(offProduct({ nutriments: { alcohol_100g: value } }));
    expect(read(5).draft.nutrients).not.toHaveProperty('alcoholG');
    expect(read(5).rejected).toEqual(['alcoholG']);
    expect(read(0).draft.nutrients.alcoholG).toBe(0);
    expect(read(0).rejected).toEqual([]);
  });

  it('shows ingredients in another language when there are none in Czech', () => {
    const text = (change: Record<string, unknown>) => found(offProduct(change)).draft.facts?.ingredientsText;
    expect(text({ ingredients_text_cs: '', ingredients_text: 'Mehl, Butter' })).toBe('Mehl, Butter');
    expect(text({ ingredients_text_cs: '', ingredients_text: '' })).toBe('Flour, butter');
    expect(text({ ingredients_text_cs: '', ingredients_text: '', ingredients_text_en: null })).toBeNull();
  });

  it('leaves out and reports values that cannot be right, and reads numbers sent as text', () => {
    const { draft, rejected } = found(
      offProduct({
        nutriments: { 'energy-kcal_100g': 4520, 'energy-kj_100g': 1891, proteins_100g: '7.5', fat_100g: -1, carbohydrates_100g: 'x', salt_100g: {} },
      }),
    );
    expect(draft.nutrients).toEqual({ kcal: 452, proteinG: 7.5, fatG: null, carbsG: null, fibreG: null });
    expect(rejected).toEqual(['kcal', 'fatG', 'carbsG', 'saltG']);
  });

  it('survives wrong types in every field', () => {
    const { draft } = found(
      offProduct({ product_name: 5, product_name_cs: null, product_name_en: [], brands: {}, product_quantity: [], nutriments: 'x', allergens_tags: 'x', traces_tags: [1, ' ', 'en:milk', 'en:milk'], code: 7 }),
    );
    expect(draft).toMatchObject({ name: '', servings: [], sourceRef: { offCode: OFF_EAN }, facts: { allergens: [], traces: ['en:milk'] } });
  });

  it('tells a missing product from an answer that is none', () => {
    expect(parseOffResponse(offMiss, OFF_EAN, TODAY).status).toBe('not-found');
    const cosmetic = { ...offMiss, result: { id: 'product_found_with_a_different_product_type' } };
    expect(parseOffResponse(cosmetic, OFF_EAN, TODAY).status).toBe('not-found');
    for (const json of [null, [], {}, 'x', { result: { id: 'product_found' } }]) {
      expect(parseOffResponse(json, OFF_EAN, TODAY).status).toBe('failed');
    }
  });
});

describe('lookupOpenFoodFacts', () => {
  const look = (fetchFn: typeof fetch, online = true) => lookupOpenFoodFacts(OFF_EAN, { fetchFn, online, today: TODAY });
  const answering = (body: string, status = 200) => vi.fn<typeof fetch>(() => Promise.resolve(new Response(body, { status })));

  it('sends the barcode and nothing about the user, and asks for no score', async () => {
    const fetchFn = answering(JSON.stringify(offProduct()));
    expect((await look(fetchFn)).status).toBe('found');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0] ?? [];
    const sent = new URL(url as string);
    expect(sent.origin + sent.pathname).toBe(`https://world.openfoodfacts.org/api/v3/product/${OFF_EAN}`);
    expect([...sent.searchParams.keys()]).toEqual(['fields']);
    const fields = sent.searchParams.get('fields')?.split(',') ?? [];
    expect(fields).not.toContain('nutriments');
    // The API sends the package size only when `quantity` is asked for too.
    expect(fields).toContain('quantity');
    expect(fields.join()).not.toMatch(/score|nova|eco/);
    expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
    expect(init).not.toHaveProperty('headers');
    expect(init).not.toHaveProperty('body');
  });

  it('sends nothing offline, nor for what is no barcode', async () => {
    const fetchFn = answering('{}');
    expect((await look(fetchFn, false)).status).toBe('offline');
    await expect(lookupOpenFoodFacts('8590000000012', { fetchFn, online: true, today: TODAY })).rejects.toThrow('Not a valid barcode');
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('reports a network error, a refusal and an unreadable answer', async () => {
    expect((await look(() => Promise.reject(new TypeError('Failed to fetch')))).status).toBe('unreachable');
    expect((await look(answering('', 429))).status).toBe('busy');
    expect((await look(answering('', 503))).status).toBe('failed');
    expect((await look(answering('<html>', 404))).status).toBe('failed');
    expect((await look(answering(JSON.stringify(offMiss), 404))).status).toBe('not-found');
  });

  it('gives up after the timeout', async () => {
    const hanging: typeof fetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('timed out', 'TimeoutError'));
        });
      });
    const result = await lookupOpenFoodFacts(OFF_EAN, { fetchFn: hanging, online: true, today: TODAY, timeoutMs: 5 });
    expect(result.status).toBe('unreachable');
  });
});

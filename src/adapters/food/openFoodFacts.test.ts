import { describe, expect, it, vi } from 'vitest';
import { FoodSchema } from '../../storage/schema/food.ts';
import { OFF_EAN, offBareProduct, offMiss, offProduct, offSet, offSets } from '../../test/openFoodFactsFixture.ts';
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
    const { nutrients } = found(offProduct(offSets(offSet({ 'energy-kcal': [10, 'kcal'], fat: [0, 'g'] })))).draft;
    expect(nutrients).toEqual({ kcal: 10, proteinG: null, fatG: 0, carbsG: null, fibreG: null });
  });

  it('converts energy listed in kJ only, and does not take one that the site computed', () => {
    const read = (nutrients: Record<string, unknown>) => found(offProduct(offSets(offSet({ fat: [1, 'g'] }, { nutrients }))));
    const computed = { unit: 'kcal', value_computed: 230 };
    expect(read({ 'energy-kj': { unit: 'kJ', value: 1000 }, 'energy-kcal': computed }).draft.nutrients.kcal).toBe(239);
    expect(read({ fat: { unit: 'g', value: 1 }, 'energy-kcal': computed }).draft.nutrients.kcal).toBeNull();
    // Salt from the listed sodium is the same fact.
    expect(read({ fat: { unit: 'g', value: 1 }, salt: { unit: 'g', value_computed: 0.5 } }).draft.nutrients.saltG).toBe(0.5);
  });

  it('leaves kcal open when there is no energy, as in a product only scanned', () => {
    const { draft } = found(offBareProduct);
    expect(draft).toMatchObject({ name: '', barcode: OFF_EAN, nutrients: { kcal: null }, servings: [] });
    expect(draft).not.toHaveProperty('facts');
    expect(draft).not.toHaveProperty('brand');
  });

  it('reads a drink per 100 ml: caffeine from grams, alcohol from % vol', () => {
    const drink = { product_quantity: '330', product_quantity_unit: 'ml', ...offSets(offSet({ caffeine: [0.032, 'g'], alcohol: [5, '% vol'] })) };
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
      const draft = read({ ...offSets(offSet({ fat: [1, 'g'] }, { per: '100ml', per_unit: 'ml' })), ...change });
      expect(draft).toMatchObject({ basis: '100ml', servings: [] });
      expect(draft).not.toHaveProperty('packageMl');
    }
  });

  it('does not turn % vol into grams per 100 g, and says so', () => {
    const read = (value: number) => found(offProduct(offSets(offSet({ alcohol: [value, '% vol'] }))));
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
      offProduct(
        offSets(
          offSet({
            'energy-kcal': [4520, 'kcal'],
            'energy-kj': [1891, 'kJ'],
            proteins: ['7.5', 'g'],
            fat: [-1, 'g'],
            carbohydrates: ['x', 'g'],
            fiber: [4, '% DV'],
            salt: [{}, 'g'],
          }),
        ),
      ),
    );
    expect(draft.nutrients).toEqual({ kcal: 452, proteinG: 7.5, fatG: null, carbsG: null, fibreG: null });
    expect(rejected).toEqual(['kcal', 'fatG', 'carbsG', 'fibreG', 'saltG']);
  });

  it('survives wrong types in every field', () => {
    const { draft } = found(
      offProduct({ product_name: 5, product_name_cs: null, product_name_en: [], brands: {}, product_quantity: [], serving_quantity: {}, nutrition: 'x', allergens_tags: 'x', traces_tags: [1, ' ', 'en:milk', 'en:milk'], code: 7 }),
    );
    expect(draft).toMatchObject({ name: '', servings: [], sourceRef: { offCode: OFF_EAN }, facts: { allergens: [], traces: ['en:milk'] } });
  });

  it.each([{ input_sets: null }, { input_sets: [null, 5, { nutrients: 'x' }, { preparation: 'as_sold', per: '100g', nutrients: { fat: 3 } }] }])(
    'survives sets that are none',
    (nutrition) => {
      expect(found(offProduct({ nutrition }))).toMatchObject({ draft: { nutrients: { kcal: null, fatG: null } }, onlyPrepared: null });
    },
  );

  describe('values as sold (d-19)', () => {
    const energy = (kcal: number) => ({ 'energy-kcal': [kcal, 'kcal'], proteins: [kcal / 10, 'g'] }) as const;
    const read = (...sets: unknown[]) => {
      const { draft, onlyPrepared, rejected } = found(offProduct(offSets(...sets)));
      return { kcal: draft.nutrients.kcal, proteinG: draft.nutrients.proteinG, basis: draft.basis, onlyPrepared, rejected };
    };
    const prepared = offSet(energy(60), { preparation: 'prepared' });

    it('takes those as sold when there are both, in any order', () => {
      const both = { kcal: 390, proteinG: 39, basis: '100g', onlyPrepared: null, rejected: [] };
      expect(read(prepared, offSet(energy(390)))).toEqual(both);
      expect(read(offSet(energy(390)), prepared)).toEqual(both);
      expect(found(offProduct({ nutrition: { input_sets: [prepared, offSet(energy(390))] } })).draft.nutrients.kcal).toBe(390);
    });

    it('leaves the values empty and says so when there are only prepared ones, or estimates', () => {
      const empty = { kcal: null, proteinG: null, onlyPrepared: 'all' };
      expect(read(prepared)).toMatchObject(empty);
      expect(read(prepared, offSet({}), offSet(energy(400), { source: 'estimate' }))).toMatchObject(empty);
      expect(read(offSet(energy(400), { source: 'estimate' }))).toMatchObject({ kcal: null, onlyPrepared: null });
      expect(found(offBareProduct).onlyPrepared).toBeNull();
    });

    it('says when only the energy is missing as sold', () => {
      expect(read(prepared, offSet({ sugars: [0, 'g'] }))).toMatchObject({ kcal: null, onlyPrepared: 'energy' });
      expect(read(prepared, offSet({ 'energy-kj': [1000, 'kJ'] }))).toMatchObject({ kcal: 239, onlyPrepared: null });
    });

    it('fills a gap from the next set as sold, never from a prepared one', () => {
      const sold = offSet({ 'energy-kcal': [390, 'kcal'] }, { source: 'manufacturer' });
      expect(read(prepared, sold)).toMatchObject({ kcal: 390, proteinG: null });
      expect(read(prepared, sold, offSet(energy(380)))).toMatchObject({ kcal: 390, proteinG: 38 });
    });

    it('works out 100 g from a serving of known size, but not from a tiny one', () => {
      const perServing = (quantity: unknown, unit = 'g') => read(offSet(energy(120), { per: 'serving', per_quantity: quantity, per_unit: unit }));
      expect(perServing(30)).toMatchObject({ kcal: 400, proteinG: 40, basis: '100g' });
      expect(perServing('30', 'ml')).toMatchObject({ kcal: 400, basis: '100ml' });
      for (const quantity of [undefined, 0, 4, 'x']) expect(perServing(quantity)).toMatchObject({ kcal: null, onlyPrepared: null });
      expect(perServing(30, 'oz')).toMatchObject({ kcal: null, onlyPrepared: null });
    });

    it('does not mix values per 100 g and per 100 ml, except for a package in ml', () => {
      const ml = offSet({ 'energy-kcal': [50, 'kcal'] }, { per: '100ml', per_unit: 'ml' });
      expect(read(ml, offSet(energy(60)))).toMatchObject({ kcal: 50, proteinG: null, basis: '100ml' });
      const drink = found(offProduct({ product_quantity_unit: 'ml', ...offSets(offSet(energy(60)), ml) })).draft;
      expect(drink).toMatchObject({ basis: '100ml', nutrients: { kcal: 50, proteinG: 6 } });
    });

    it('reads mg as well as g', () => {
      expect(found(offProduct(offSets(offSet({ caffeine: [32, 'mg'], salt: [500, 'mg'] })))).draft.nutrients).toMatchObject({ caffeineMg: 32, saltG: 0.5 });
    });
  });

  describe('one portion (d-20)', () => {
    const read = (serving_quantity: unknown, serving_quantity_unit = 'g', change: Record<string, unknown> = {}) => {
      const { draft, rejected } = found(offProduct({ serving_quantity, serving_quantity_unit, ...change }));
      return { servings: draft.servings.map((s) => `${s.label} = ${String(s.amount)} ${s.unit}`), rejected };
    };
    const pack = '1 balení = 150 g';

    it('is a second serving after the package, without the name listed there', () => {
      expect(read(30, 'g', { serving_size: '2 biscotti (30 g)' })).toEqual({ servings: [pack, '1 porce = 30 g'], rejected: [] });
      expect(read('12.5')).toEqual({ servings: [pack, '1 porce = 12.5 g'], rejected: [] });
      expect(read(30, 'g', { product_quantity: undefined }).servings).toEqual(['1 porce = 30 g']);
    });

    it.each([
      ['100 g', 100, 'g'],
      ['the whole package', 150, 'g'],
      ['another unit', 30, 'ml'],
      ['no unit', 30, ''],
      ['none', undefined, 'g'],
    ])('is left out without a word: %s', (_why, amount, unit) => {
      expect(read(amount, unit)).toEqual({ servings: [pack], rejected: [] });
    });

    it.each([241, 0, -5, 'x'])('is left out and named when it cannot be right: %s', (amount) => {
      expect(read(amount)).toEqual({ servings: [pack], rejected: ['portion'] });
    });

    it('goes with a package in ml that still has no name', () => {
      const drink = { product_quantity: 1000, product_quantity_unit: 'ml' };
      const { draft } = found(offProduct({ ...drink, serving_quantity: 200, serving_quantity_unit: 'ml' }));
      expect(draft).toMatchObject({ packageMl: 1000, servings: [{ label: '1 porce', amount: 200, unit: 'ml' }] });
      for (const [amount, unit] of [[1000, 'ml'], [100, 'ml'], [200, 'g']] as const) expect(read(amount, unit, drink).servings).toEqual([]);
    });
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
    expect(sent.origin + sent.pathname).toBe(`https://world.openfoodfacts.org/api/v3.5/product/${OFF_EAN}`);
    expect([...sent.searchParams.keys()]).toEqual(['fields']);
    const fields = sent.searchParams.get('fields')?.split(',') ?? [];
    // Only single values: a whole set would bring the NOVA score.
    expect(fields.filter((f) => /nutri/.test(f)).every((f) => /^nutrition\.input_sets\.\d\.(nutrients\.)?[a-z_-]+$/.test(f))).toBe(true);
    expect(fields.filter((f) => /nutrients$|^nutri[a-z]*$/.test(f))).toEqual([]);
    expect(fields).toContain('nutrition.input_sets.0.nutrients.energy-kcal');
    // The foreign name of a portion is not read.
    expect(fields).not.toContain('serving_size');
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

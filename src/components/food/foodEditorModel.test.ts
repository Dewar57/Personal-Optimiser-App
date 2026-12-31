import { describe, expect, it } from 'vitest';
import { toFood } from '../../adapters/food/nutriDatabaze.ts';
import type { Food } from '../../storage/schema/food.ts';
import { energyDrink, fdcOats, labelMilk, mateLeaf, milkEntry, porridge } from '../../test/foodFixtures.ts';
import { ndbFood } from '../../test/nutriDatabazeFixture.ts';
import {
  buildFood,
  convertedAlcoholG,
  convertedKcal,
  energyAlcohol,
  entriesToUpdate,
  foodForm,
  isEnergyAlcohol,
  issueText,
  kcalWarning,
  newFoodForm,
  parseServings,
  spoonsToOffer,
  recipesToUpdate,
  sourceChoices,
  withAlcoholUnit,
  withCaffeineUnit,
  withEnergyAlcohol,
  withEnergyUnit,
  type FoodForm,
  type ServingRow,
} from './foodEditorModel.ts';

const form = (change: Partial<Omit<FoodForm, 'nutrients'>> = {}, nutrients: Partial<FoodForm['nutrients']> = {}): FoodForm => {
  const empty = newFoodForm('Chléb');
  return { ...empty, energy: '240', source: 'label', ...change, nutrients: { ...empty.nutrients, ...nutrients } };
};
const built = (f: FoodForm, base: Food | null = null) => {
  const result = buildFood(base?.id ?? 'new-1', f, base);
  if (!result.ok) throw new Error(result.errors.join(' '));
  return result.content;
};
const errorsOf = (f: FoodForm, base: Food | null = null) => {
  const result = buildFood(base?.id ?? 'new-1', f, base);
  return result.ok ? [] : result.errors;
};

describe('buildFood', () => {
  it('makes a food from a label: empty nutrients are not known, empty optional fields absent', () => {
    expect(built(form({ brand: ' Penam ', barcode: '4006381 333931' }, { proteinG: '8,5', carbsG: '48' }))).toEqual({
      id: 'new-1',
      kind: 'food',
      name: 'Chléb',
      brand: 'Penam',
      barcode: '4006381333931',
      basis: '100g',
      nutrients: { kcal: 240, proteinG: 8.5, fatG: null, carbsG: 48, fibreG: null },
      servings: [],
      source: 'label',
      quality: 'measured',
    });
  });

  it('makes a drink with caffeine, a stated zero of alcohol, servings and a note (Q43, Q45)', () => {
    const drink = form(
      { basis: '100ml', source: 'own', note: 'Odhad', servings: [{ label: '1 plechovka', amount: '250' }, { label: '', amount: ' ' }] },
      { caffeineMg: '32', alcoholG: '0' },
    );
    expect(built(drink)).toMatchObject({
      basis: '100ml',
      nutrients: { caffeineMg: 32, alcoholG: 0 },
      servings: [{ label: '1 plechovka', amount: 250, unit: 'ml' }],
      quality: 'assumed',
      note: 'Odhad',
    });
  });

  it('converts kJ with the engine, to one decimal', () => {
    const kj = form({ energy: '1004', energyUnit: 'kJ' });
    expect(convertedKcal(kj, null)).toBe(240);
    expect(built(kj).nutrients.kcal).toBe(240);
    expect(convertedKcal(form(), null)).toBeNull();
    expect(convertedKcal(form({ energy: 'x', energyUnit: 'kJ' }), null)).toBeNull();
  });

  it('converts % vol of a drink with the engine, to two decimals (Q51)', () => {
    const beer = form({ basis: '100ml', alcoholUnit: 'vol' }, { alcoholG: '5,1' });
    expect(convertedAlcoholG(beer, null)).toBe(4.02);
    expect(built(beer).nutrients.alcoholG).toBe(4.02);
    expect(convertedAlcoholG({ ...beer, alcoholUnit: 'g' }, null)).toBeNull();
    expect(built({ ...beer, alcoholUnit: 'g' }).nutrients.alcoholG).toBe(5.1);
    expect(errorsOf(form({ basis: '100ml', alcoholUnit: 'vol' }, { alcoholG: '101' }))).toEqual(['Alcohol: enter % vol from 0 to 100.']);
    expect(errorsOf({ ...beer, basis: '100g' })).toEqual(['Alcohol: % vol is only for a drink per 100 ml; enter grams.']);
  });

  it('keeps a stored alcohol when its unit is switched, and takes a typed number in the picked unit', () => {
    // More decimals than the field shows in % vol.
    const beer: Food = { ...energyDrink, nutrients: { ...energyDrink.nutrients, alcoholG: 3.947 } };
    const vol = withAlcoholUnit(foodForm(beer), 'vol', beer);
    expect(vol).toMatchObject({ alcoholUnit: 'vol', nutrients: { alcoholG: '5' } });
    expect(convertedAlcoholG(vol, beer)).toBe(3.947);
    expect(built(vol, beer).nutrients).toEqual(beer.nutrients);
    expect(withAlcoholUnit(vol, 'g', beer)).toEqual(foodForm(beer));

    const retyped = { ...vol, nutrients: { ...vol.nutrients, alcoholG: '4,8' } };
    expect(built(retyped, beer).nutrients.alcoholG).toBe(3.79);
    expect(withAlcoholUnit(retyped, 'g', beer).nutrients.alcoholG).toBe('4,8');
    const typed = form({ basis: '100ml' }, { alcoholG: '5' });
    expect(withAlcoholUnit(typed, 'vol', null).nutrients.alcoholG).toBe('5');
    expect(errorsOf({ ...vol, basis: '100g' }, beer)).toEqual(['Alcohol: % vol is only for a drink per 100 ml; enter grams.']);
  });

  it('takes the caffeine of yerba mate per gram of dry leaf (D36)', () => {
    const leaf = form({ energy: '0', source: 'own', caffeineUnit: 'perG' }, { caffeineMg: '8,5' });
    expect(built(leaf)).toMatchObject({ basis: '100g', caffeineMgPerG: 8.5 });
    expect(built(leaf).nutrients).not.toHaveProperty('caffeineMg');
    // The same number per 100 g is another food.
    expect(built({ ...leaf, caffeineUnit: 'per100' })).toMatchObject({ nutrients: { caffeineMg: 8.5 } });
    expect(built({ ...leaf, caffeineUnit: 'per100' })).not.toHaveProperty('caffeineMgPerG');
    // Nothing typed: not a leaf, and not 0.
    expect(built({ ...leaf, nutrients: { ...leaf.nutrients, caffeineMg: '' } })).not.toHaveProperty('caffeineMgPerG');
    expect(errorsOf({ ...leaf, basis: '100ml' })).toEqual(['Caffeine: mg per g of dry leaf is only for a food per 100 g.']);
    expect(errorsOf({ ...leaf, nutrients: { ...leaf.nutrients, caffeineMg: 'x' } })).toEqual(['Caffeine: enter a number.']);
    expect(issueText({ path: 'caffeineMgPerG', message: 'must be at most 100 mg per g' })).toBe('Caffeine: must be at most 100 mg per g.');
  });

  it('gives back an unchanged mate, and converts its stored caffeine when the unit is switched', () => {
    const { favourite, archived, revision, createdAt, updatedAt, schemaVersion, ...content } = mateLeaf;
    expect([favourite, archived, revision, schemaVersion, createdAt === updatedAt]).toEqual([false, false, 1, 1, true]);
    const opened = foodForm(mateLeaf);
    expect(opened).toMatchObject({ caffeineUnit: 'perG', nutrients: { caffeineMg: '9' } });
    expect(built(opened, mateLeaf)).toEqual(content);

    const per100 = withCaffeineUnit(opened, 'per100', mateLeaf);
    expect(per100.nutrients.caffeineMg).toBe('900');
    expect(built(per100, mateLeaf)).toMatchObject({ nutrients: { caffeineMg: 900 } });
    expect(built(per100, mateLeaf)).not.toHaveProperty('caffeineMgPerG');
    expect(withCaffeineUnit(per100, 'perG', mateLeaf)).toEqual(opened);
    // 8.2 × 100 = 819.9999999999999 in floating point.
    const odd: Food = { ...mateLeaf, caffeineMgPerG: 8.2 };
    expect(withCaffeineUnit(foodForm(odd), 'per100', odd).nutrients.caffeineMg).toBe('820');
    // A typed number is taken as typed, in the picked unit.
    const typed = { ...opened, nutrients: { ...opened.nutrients, caffeineMg: '11' } };
    expect(withCaffeineUnit(typed, 'per100', mateLeaf).nutrients.caffeineMg).toBe('11');
  });

  it('asks for a new source when a database food becomes a leaf (Q46)', () => {
    const tea: Food = { ...fdcOats, nutrients: { ...fdcOats.nutrients, caffeineMg: 0 } };
    const leaf = { ...foodForm(tea), caffeineUnit: 'perG' as const, nutrients: { ...foodForm(tea).nutrients, caffeineMg: '20' } };
    expect(errorsOf(leaf, tea)).toEqual(['Source: these are no longer the values of USDA FoodData Central. Pick label or own estimate.']);
    // Its stated 0 mg per 100 g does not stand beside the value per gram.
    expect(built({ ...leaf, source: 'own' }, tea)).toMatchObject({ caffeineMgPerG: 20, nutrients: { caffeineMg: null } });
  });

  it('takes the density of a drink, and keeps an empty one not known (Q27)', () => {
    const milk = foodForm(labelMilk);
    expect(milk.density).toBe('1.03');
    expect(built({ ...milk, density: '1,04' }, labelMilk).densityGPerMl).toBe(1.04);
    const emptied = built({ ...milk, density: '' }, labelMilk);
    expect(emptied).not.toHaveProperty('densityGPerMl');
    expect(emptied).not.toHaveProperty('densityQuality');
    const unknown: Food = { ...labelMilk, densityGPerMl: null, densityQuality: undefined };
    expect(built(foodForm(unknown), unknown).densityGPerMl).toBeNull();
    expect(errorsOf({ ...milk, density: 'x' }, labelMilk)).toEqual(['Density: enter a number.']);
  });

  it('asks how a density was found, without a guess (Q60)', () => {
    const drink = form({ basis: '100ml', density: '1.05' });
    expect(errorsOf(drink)).toEqual(['Density: pick weighed or estimate.']);
    expect(built({ ...drink, densityQuality: 'assumed' })).toMatchObject({ densityGPerMl: 1.05, densityQuality: 'assumed', quality: 'measured' });
    expect(foodForm(labelMilk).densityQuality).toBe('measured');
    // Picked, then the density cleared: nothing to say.
    expect(built({ ...drink, density: '', densityQuality: 'measured' })).not.toHaveProperty('densityQuality');
  });

  it('keeps a stored energy when its unit is switched, and takes a typed number in the picked unit (Q61)', () => {
    const stored = foodForm(fdcOats);
    const kj = withEnergyUnit(stored, 'kJ', fdcOats);
    expect(kj).toMatchObject({ energy: '1586', energyUnit: 'kJ' });
    expect(convertedKcal(kj, fdcOats)).toBe(379);
    // Unchanged, so it needs no new source either (Q46).
    expect(built(kj, fdcOats).nutrients).toEqual(fdcOats.nutrients);
    expect(withEnergyUnit(kj, 'kcal', fdcOats)).toEqual(stored);
    expect(withEnergyUnit({ ...kj, energy: '1600' }, 'kcal', fdcOats).energy).toBe('1600');
    expect(withEnergyUnit(form({ energy: '1004' }), 'kJ', null).energy).toBe('1004');
  });

  it('says everything that is missing or not a number', () => {
    expect(errorsOf(form({ name: ' ', energy: '', source: null, servings: [{ label: 'krajíc', amount: '' }, { label: '', amount: '5' }] }, { fatG: '1..2' }))).toEqual([
      'Name: enter a name.',
      'Energy: enter the kcal or kJ.',
      'Fat: enter a number.',
      'Serving krajíc: enter the g.',
      'Serving of 5 g: enter a name.',
      'Source: pick where the values come from.',
    ]);
  });

  it('gives back an unchanged food, with the fields the editor does not show', () => {
    const stored: Food = {
      ...labelMilk,
      nutrients: { ...labelMilk.nutrients, sugarsG: null },
      ediblePortion: 0.9,
      facts: { ingredientsText: 'mléko', allergens: [], traces: [], source: 'off', retrievedOn: '2026-12-20' },
    };
    const { favourite, archived, revision, createdAt, updatedAt, schemaVersion } = stored;
    const kept = { favourite, archived, revision, createdAt, updatedAt, schemaVersion };
    expect({ ...built(foodForm(stored), stored), ...kept }).toEqual(stored);
  });

  it('drops the density of a drink that becomes a food per 100 g', () => {
    expect(built({ ...foodForm(labelMilk), basis: '100g' }, labelMilk)).not.toHaveProperty('densityGPerMl');
  });

  it('asks for a new source when the values of a database food change (Q46)', () => {
    const changed = { ...foodForm(fdcOats), energy: '370' };
    expect(sourceChoices(fdcOats)).toEqual(['fdc', 'label', 'own']);
    expect(sourceChoices(labelMilk)).toEqual(['label', 'own']);
    expect(errorsOf(changed, fdcOats)).toEqual([
      'Source: these are no longer the values of USDA FoodData Central. Pick label or own estimate.',
    ]);
    expect(errorsOf({ ...foodForm(fdcOats), basis: '100ml' }, fdcOats)).toHaveLength(1);
    expect(built({ ...changed, source: 'label' }, fdcOats)).toMatchObject({ source: 'label', quality: 'measured' });
    expect(built({ ...foodForm(fdcOats), name: 'Vločky' }, fdcOats)).toMatchObject({ name: 'Vločky', source: 'fdc', quality: 'estimated' });
  });
});

describe('alcohol from the energy (g-4)', () => {
  // Invented: 16 kcal of macros, so 70 kcal are left.
  const drink = toFood(ndbFood('901', { kcal: 86, proteinG: 1, fatG: 0, carbsG: 3, fibreG: 0 }), '1.0', fdcOats.createdAt);
  const opened = foodForm(drink);
  const fill = (f: FoodForm, base: Food) => {
    const found = energyAlcohol(f, base);
    if (found === null) throw new Error('No gap');
    return withEnergyAlcohol(f, found);
  };
  const withAlcohol = (f: FoodForm, alcoholG: string): FoodForm => ({ ...f, nutrients: { ...f.nutrients, alcoholG } });

  it('fills in the grams; the food stays an estimated one of NutriDatabáze', () => {
    expect(energyAlcohol(opened, drink)).toEqual({ gapKcal: 70, alcoholG: 10 });
    const filled = fill(opened, drink);
    expect(built(filled, drink)).toMatchObject({
      nutrients: { ...drink.nutrients, alcoholG: 10 },
      source: 'ndb',
      quality: 'estimated',
      sourceRef: drink.sourceRef,
    });
    expect(kcalWarning(filled, drink)).toBeNull();
  });

  it('is recognised when opened again, and can be taken out', () => {
    const stored: Food = { ...drink, nutrients: { ...drink.nutrients, alcoholG: 10 } };
    const form = foodForm(stored);
    const found = energyAlcohol(form, stored);
    expect(found !== null && isEnergyAlcohol(form, found)).toBe(true);
    expect(built(withAlcohol(form, ''), stored)).toMatchObject({ nutrients: { alcoholG: null }, source: 'ndb' });
  });

  it('any other alcohol, or another changed value, still needs a new source (Q46)', () => {
    const refused = [expect.stringMatching(/^Source: these are no longer the values of NutriDatabáze/)];
    expect(errorsOf(withAlcohol(opened, '12'), drink)).toEqual(refused);
    const changed = { ...fill(opened, drink), energy: '100' };
    expect(energyAlcohol(changed, drink)).toBeNull();
    expect(errorsOf(changed, drink)).toEqual(refused);
  });

  it('is there only for a NutriDatabáze food with a gap', () => {
    const noGap = toFood(ndbFood('902'), '1.0', fdcOats.createdAt);
    expect(energyAlcohol(foodForm(noGap), noGap)).toBeNull();
    const own: Food = { ...drink, source: 'own', quality: 'assumed' };
    expect(energyAlcohol(foodForm(own), own)).toBeNull();
    expect(energyAlcohol({ ...opened, source: 'own' }, drink)).toBeNull();
    expect(energyAlcohol(opened, null)).toBeNull();
  });
});

describe('parseServings', () => {
  const read = (rows: ServingRow[]) => {
    const errors: string[] = [];
    return { servings: parseServings(rows, 'ml', errors), errors };
  };

  it('asks for the name of a package, and for its size when that was deleted (d-33)', () => {
    const pick = 'Package: pick what it is called (plechovka, lahev, krabice, balení).';
    expect(read([{ label: '', amount: '500', isPackage: true }])).toEqual({ servings: [], errors: [pick] });
    expect(read([{ label: '', amount: '', isPackage: true }]).errors).toEqual([pick, 'Package: enter the ml.']);
    expect(read([{ label: '1 lahev', amount: '', isPackage: true }]).errors).toEqual(['Package: enter the ml.']);
  });

  it('makes a named package a normal serving', () => {
    expect(read([{ label: '1 lahev', amount: '500', isPackage: true }, { label: '', amount: '' }])).toEqual({
      servings: [{ label: '1 lahev', amount: 500, unit: 'ml' }],
      errors: [],
    });
  });
});

describe('spoonsToOffer', () => {
  const row = (label: string): ServingRow => ({ label, amount: '' });

  it('offers the four words, but none that another serving has (b-59)', () => {
    expect(spoonsToOffer([row('')], 0)).toEqual(['1 lžička', '1 lžíce', '1 hrnek', '1 odměrka']);
    expect(spoonsToOffer([row('1 lžička'), row(' Hrnek '), row('')], 2)).toEqual(['1 lžíce', '1 odměrka']);
    // The row itself can still change to another word, and "1 lžíce medu" is another serving.
    expect(spoonsToOffer([row('1 lžíce medu'), row('1 lžíce')], 1)).toHaveLength(4);
  });
});

describe('kcalWarning', () => {
  const warningOf = (f: FoodForm) => kcalWarning(f, null);
  it('is quiet for a fitting label, an unfinished form and a missing macro with a low sum (Q24)', () => {
    expect(warningOf(form({}, { proteinG: '8', fatG: '1', carbsG: '48', fibreG: '4' }))).toBeNull();
    expect(warningOf(form({ energy: '' }, { proteinG: '80' }))).toBeNull();
    expect(warningOf(form({}, { proteinG: '8' }))).toBeNull();
  });

  it('names a possible typo, and fibre that is not entered when the sum is too low (Q28)', () => {
    expect(warningOf(form({ energy: '420' }, { proteinG: '8', fatG: '1', carbsG: '48', fibreG: '4' }))).toBe(
      'The values entered add up to about 241 kcal, not 420. Check for a typo.',
    );
    expect(warningOf(form({ energy: '420' }, { proteinG: '8', fatG: '1', carbsG: '48' }))).toBe(
      'The values entered add up to about 233 kcal, not 420. Fibre is not entered, which may explain the difference; otherwise check for a typo.',
    );
  });

  it('does not blame missing fibre for a sum that is too high', () => {
    expect(warningOf(form({ energy: '100' }, { proteinG: '8', fatG: '1', carbsG: '48' }))).toBe(
      'The values entered add up to about 233 kcal, not 100. Check for a typo.',
    );
    expect(warningOf(form({ energy: '100' }, { carbsG: '48' }))).toMatch(/^The values entered alone add up to about 192 kcal/);
  });

  it('is quiet for unchanged USDA values, and only for those (Q83)', () => {
    const cocoa: Food = { ...fdcOats, nutrients: { kcal: 228, proteinG: 19.6, fatG: 13.7, carbsG: 20.9, fibreG: 37, caffeineMg: 230 } };
    const opened = foodForm(cocoa);
    expect(kcalWarning(opened, cocoa)).toBeNull();
    expect(kcalWarning({ ...opened, name: 'Kakao', source: 'own' }, cocoa)).toBeNull();
    expect(kcalWarning({ ...opened, energy: '229' }, cocoa)).toMatch(/359 kcal, not 229\. Check for a typo\.$/);
    expect(kcalWarning(opened, { ...cocoa, source: 'label', quality: 'measured' })).toMatch(/359 kcal, not 228/);
  });

  it('names alcohol that is not entered in a drink (Q23)', () => {
    const beer = form({ basis: '100ml', energy: '43' }, { proteinG: '0.5', fatG: '0', carbsG: '3.5' });
    expect(warningOf(beer)).toContain('Fibre and alcohol are not entered');
    expect(warningOf({ ...beer, nutrients: { ...beer.nutrients, alcoholG: '3.9' } })).toBeNull();
  });
});

describe('entriesToUpdate', () => {
  it('counts the entries of the food, and those in a unit it cannot give (Q14)', () => {
    const entries = [milkEntry, { ...milkEntry, id: 'b' }, { ...milkEntry, id: 'c', foodId: energyDrink.id }];
    expect(entriesToUpdate(entries, labelMilk)).toEqual({ updatable: 2, other: 0 });
    expect(entriesToUpdate(entries, { ...labelMilk, basis: '100g' })).toEqual({ updatable: 0, other: 2 });
  });
});

describe('recipesToUpdate', () => {
  it('counts the recipes a food is in, and names those it leaves without values (Q49)', () => {
    const foods = [fdcOats, labelMilk, porridge];
    expect(recipesToUpdate(foods, [labelMilk])).toEqual({ updatable: 1, kept: [] });
    expect(recipesToUpdate(foods, [{ ...labelMilk, basis: '100g' }])).toEqual({ updatable: 0, kept: ['Ovesná kaše'] });
    expect(recipesToUpdate(foods, [energyDrink])).toEqual({ updatable: 0, kept: [] });
  });
});

describe('issueText', () => {
  it('names the field', () => {
    expect(issueText({ path: 'nutrients.sugarsG', message: 'sugars exceed carbohydrate' })).toBe('Sugars: sugars exceed carbohydrate.');
    expect(issueText({ path: 'servings.1.amount', message: 'must be more than 0' })).toBe('Serving 2: must be more than 0.');
    expect(issueText({ path: '', message: 'used by 1 recipe' })).toBe('Used by 1 recipe.');
  });
});

import { describe, expect, it } from 'vitest';
import { energyDrink, energyDrinkEntry, fdcOats, labelMilk, mateEntry, mateLeaf, milkEntry, quickAdd } from '../../test/foodFixtures.ts';
import { MISSING } from '../../types/quality.ts';
import {
  alcoholFromEnergy,
  alcoholGFromPercentVol,
  alcoholGFromVolume,
  amountQuality,
  atwaterKcal,
  caffeineDoses,
  checkLabelKcal,
  dayTotals,
  equalEans,
  isValidEan,
  kcalFromKj,
  kjFromKcal,
  nutrientsForAmount,
  percentVolFromAlcoholG,
  recipeNutrients,
  scaleNutrients,
  type EntryInput,
  type FoodInput,
  type RecipeFoodInput,
  type RecipeIngredientInput,
  type RecipeResult,
} from './foodMath.ts';

// Synthetic values; not taken from any real label or database.
const solid = (id: string, nutrients: Partial<RecipeFoodInput['nutrients']> = {}): RecipeFoodInput => ({
  id,
  basis: '100g',
  quality: 'measured',
  nutrients: { kcal: 200, proteinG: 10, fatG: 8, carbsG: 20, fibreG: 4, ...nutrients },
});

function ok(r: RecipeResult): Extract<RecipeResult, { quality: unknown }> {
  if (r.nutrients === null) throw new Error(`skipped: ${r.reason}`);
  return r;
}

describe('scaleNutrients', () => {
  it('scales a snapshot to another amount, keeping unknown and absent values', () => {
    expect(scaleNutrients(milkEntry.nutrients, 100, 250)).toEqual({ kcal: 47, proteinG: 3.4, fatG: 1.5, carbsG: 4.9, fibreG: null });
    expect(scaleNutrients(energyDrinkEntry.nutrients, 500, 250)).toMatchObject({ kcal: 225, caffeineMg: 150, alcoholG: 0 });
  });

  it('gives exactly the same numbers for the same amount', () => {
    const n = { kcal: 0.1 + 0.2, proteinG: 1 / 3, fatG: 0, carbsG: null, fibreG: 0.7 };
    expect(scaleNutrients(n, 43, 43)).toEqual(n);
  });
});

describe('nutrientsForAmount', () => {
  it('scales per-100 g values to the amount', () => {
    expect(nutrientsForAmount(solid('a'), 250, 'g')).toEqual({ kcal: 500, proteinG: 25, fatG: 20, carbsG: 50, fibreG: 10 });
    expect(nutrientsForAmount(solid('a'), 50, 'g')?.kcal).toBe(100);
  });

  it('keeps a missing macro null, never 0', () => {
    expect(nutrientsForAmount(labelMilk, 250, 'ml')).toEqual(milkEntry.nutrients);
    const n = nutrientsForAmount(solid('a', { proteinG: null, fatG: 0 }), 200, 'g');
    expect(n?.proteinG).toBeNull();
    expect(n?.fatG).toBe(0);
  });

  it('copies caffeine and alcohol only when the food has them (D33)', () => {
    expect(nutrientsForAmount(energyDrink, 250, 'ml')).toEqual(energyDrinkEntry.nutrients);
    expect(nutrientsForAmount(solid('a', { caffeineMg: null }), 50, 'g')).toHaveProperty('caffeineMg', null);
    expect(nutrientsForAmount(solid('a'), 50, 'g')).not.toHaveProperty('caffeineMg');
    expect(nutrientsForAmount(solid('a'), 50, 'g')).not.toHaveProperty('alcoholG');
  });

  it('takes the caffeine of a dry leaf from its grams, whatever is known per 100 g (D36)', () => {
    expect(nutrientsForAmount(mateLeaf, 50, 'g')).toEqual(mateEntry.nutrients);
    expect(nutrientsForAmount({ ...mateLeaf, caffeineMgPerG: 8 }, 30, 'g')?.caffeineMg).toBe(240);
    expect(nutrientsForAmount({ ...mateLeaf, caffeineMgPerG: 0 }, 30, 'g')?.caffeineMg).toBe(0);
    expect(nutrientsForAmount({ ...mateLeaf, nutrients: { ...mateLeaf.nutrients, caffeineMg: null } }, 50, 'g')?.caffeineMg).toBe(450);
    // Not a leaf: per 100 g, as for any food.
    expect(nutrientsForAmount(solid('cocoa', { caffeineMg: 230 }), 50, 'g')?.caffeineMg).toBe(115);
    expect(nutrientsForAmount(mateLeaf, 50, 'ml')).toBeNull();
  });

  it('turns grams of a drink into ml with its density', () => {
    const drink: FoodInput = { ...labelMilk, densityGPerMl: 1.25 };
    expect(nutrientsForAmount(drink, 250, 'g')).toEqual(nutrientsForAmount(drink, 200, 'ml'));
  });

  it('gives null when the unit cannot be converted; a density is never assumed', () => {
    expect(nutrientsForAmount(energyDrink, 250, 'g')).toBeNull();
    expect(nutrientsForAmount({ ...labelMilk, densityGPerMl: null }, 250, 'g')).toBeNull();
    expect(nutrientsForAmount(solid('a'), 250, 'ml')).toBeNull();
  });
});

describe('amountQuality', () => {
  it('counts the density only when the amount is converted with it (Q60)', () => {
    const guessed = { ...labelMilk, densityQuality: 'assumed' } as const;
    expect(amountQuality(labelMilk, 'g')).toBe('measured');
    expect(amountQuality(guessed, 'ml')).toBe('measured');
    expect(amountQuality(guessed, 'g')).toBe('assumed');
    // Not known how it was found: never better than a guess.
    expect(amountQuality({ ...labelMilk, densityQuality: undefined }, 'g')).toBe('assumed');
    // A measured density does not improve the food.
    expect(amountQuality({ ...labelMilk, quality: 'estimated' }, 'g')).toBe('estimated');
  });
});

describe('recipeNutrients', () => {
  const oil = solid('oil', { kcal: 900, proteinG: 0, fatG: 100, carbsG: 0, fibreG: 0 });
  const rice = solid('rice', { kcal: 350, proteinG: 7, fatG: 1, carbsG: 78, fibreG: 1 });
  const g = (foodId: string, amount: number): RecipeIngredientInput => ({ foodId, amount, unit: 'g' });

  it('without a yield divides by the raw total', () => {
    const r = ok(recipeNutrients([g('rice', 190), g('oil', 10)], [oil, rice]));
    expect(r.rawTotalG).toBe(200);
    expect(r.nutrients.kcal).toBeCloseTo((665 + 90) / 2, 10);
    expect(r.nutrients.proteinG).toBeCloseTo(13.3 / 2, 10);
    expect(r.nutrients.fatG).toBeCloseTo((1.9 + 10) / 2, 10);
    expect(r.nutrients.carbsG).toBeCloseTo(148.2 / 2, 10);
    expect(r.nutrients.fibreG).toBeCloseTo(1.9 / 2, 10);
  });

  it('with a yield divides by the cooked weight and keeps the total energy', () => {
    const raw = ok(recipeNutrients([g('rice', 190), g('oil', 10)], [oil, rice]));
    const cooked = ok(recipeNutrients([g('rice', 190), g('oil', 10)], [oil, rice], 500));
    expect(cooked.rawTotalG).toBe(200);
    expect(cooked.nutrients.kcal).toBeCloseTo(755 / 5, 10);
    expect(cooked.nutrients.kcal * 500).toBeCloseTo(raw.nutrients.kcal * 200, 8);
  });

  it('sums a food used twice', () => {
    const r = ok(recipeNutrients([g('rice', 60), g('rice', 40)], [rice]));
    expect(r.nutrients.kcal).toBeCloseTo(350, 10);
  });

  it('makes a nutrient unknown when any ingredient lacks it, and names the foods once (Q26)', () => {
    const spice = solid('spice', { fibreG: null });
    const r = ok(recipeNutrients([g('rice', 300), g('spice', 1), g('spice', 1)], [rice, spice]));
    expect(r.nutrients.fibreG).toBeNull();
    expect(r.unknownIn.fibreG).toEqual(['spice']);
    expect(r.nutrients.proteinG).toBeGreaterThan(0);
    expect(r.unknownIn).not.toHaveProperty('proteinG');
  });

  it('treats an absent optional nutrient as unknown and a stated zero as known', () => {
    const water = solid('water', { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0, fibreG: 0, saltG: 0, caffeineMg: 0 });
    const coffee = solid('coffee', { saltG: 0.2, caffeineMg: 1200 });
    const r = ok(recipeNutrients([g('water', 290), g('coffee', 10)], [water, coffee]));
    expect(r.nutrients.caffeineMg).toBeCloseTo(40, 10);
    expect(r.nutrients.saltG).toBeCloseTo(0.02 / 3, 10);
    expect(r.nutrients.alcoholG).toBeNull();
    expect(r.unknownIn.alcoholG).toEqual(['water', 'coffee']);
  });

  it('leaves the caffeine of a dry leaf not known: a dish is not a gourd (D36)', () => {
    const r = ok(recipeNutrients([g('mate-1', 10), g('rice', 90)], [mateLeaf, { ...rice, nutrients: { ...rice.nutrients, caffeineMg: 0 } }]));
    expect(r.nutrients.caffeineMg).toBeNull();
    expect(r.unknownIn.caffeineMg).toEqual(['mate-1']);
  });

  it('has the quality of the weakest ingredient, capped at estimated (Q13)', () => {
    const quality = (...qualities: RecipeFoodInput['quality'][]) => {
      const foods = qualities.map((q, i) => ({ ...solid(`f${i}`), quality: q }));
      return ok(recipeNutrients(foods.map((f) => g(f.id, 100)), foods)).quality;
    };
    expect(quality('measured', 'measured')).toBe('estimated');
    expect(quality('measured', 'estimated')).toBe('estimated');
    expect(quality('estimated', 'assumed', 'measured')).toBe('assumed');
  });

  it('counts the quality of a density only when the values depend on it (Q60)', () => {
    const milk: RecipeFoodInput = { ...labelMilk, densityQuality: 'assumed' };
    const ml: RecipeIngredientInput = { foodId: milk.id, amount: 250, unit: 'ml' };
    const quality = (...args: Parameters<typeof recipeNutrients>) => ok(recipeNutrients(...args)).quality;
    // Divided by a raw total that the density gives.
    expect(quality([g(fdcOats.id, 80), ml], [fdcOats, milk])).toBe('assumed');
    expect(quality([g(fdcOats.id, 80), ml], [fdcOats, labelMilk])).toBe('estimated');
    // Divided by the cooked weight, or by a weighed raw total.
    expect(quality([g(fdcOats.id, 80), ml], [fdcOats, milk], 360)).toBe('estimated');
    expect(quality([ml, { foodId: energyDrink.id, amount: 200, unit: 'ml' }], [milk, energyDrink], undefined, 460)).toBe('estimated');
    // Grams of a drink: its nutrients are converted, whatever the weight.
    expect(quality([g(milk.id, 100)], [milk], 90)).toBe('assumed');
  });

  it('weighs a drink in ml with its density', () => {
    const r = ok(recipeNutrients([g(fdcOats.id, 80), { foodId: labelMilk.id, amount: 250, unit: 'ml' }], [fdcOats, labelMilk]));
    expect(r.rawTotalG).toBeCloseTo(337.5, 10);
    expect(r.nutrients.kcal).toBeCloseTo(((379 * 0.8 + 47 * 2.5) / 337.5) * 100, 10);
    // Milk has no fibre value, so the porridge has none either.
    expect(r.nutrients.fibreG).toBeNull();
    expect(r.unknownIn.fibreG).toEqual([labelMilk.id]);
  });

  it('needs the cooked yield when a drink in ml has no density', () => {
    const list: RecipeIngredientInput[] = [g('rice', 100), { foodId: energyDrink.id, amount: 200, unit: 'ml' }];
    expect(recipeNutrients(list, [rice, energyDrink])).toEqual({
      nutrients: null,
      reason: 'unknownRawWeight',
      foodIds: [energyDrink.id],
    });
    const r = ok(recipeNutrients(list, [rice, energyDrink], 250));
    expect(r.rawTotalG).toBeNull();
    expect(r.nutrients.kcal).toBeCloseTo((350 + 90) / 2.5, 10);
  });

  it('takes a weighed raw total when the ingredients do not give one (Q27)', () => {
    const list: RecipeIngredientInput[] = [g('rice', 100), { foodId: energyDrink.id, amount: 200, unit: 'ml' }];
    const r = ok(recipeNutrients(list, [rice, energyDrink], undefined, 310));
    expect(r.rawTotalG).toBe(310);
    expect(r.nutrients.kcal).toBeCloseTo((440 / 310) * 100, 10);
    // The cooked yield still wins, and ingredients that all have a weight are summed.
    expect(ok(recipeNutrients(list, [rice, energyDrink], 250, 310)).nutrients.kcal).toBeCloseTo(440 / 2.5, 10);
    expect(ok(recipeNutrients([g('rice', 100)], [rice], undefined, 310)).rawTotalG).toBe(100);
  });

  it('refuses a weighed raw total below the ingredients whose weight is known (Q58)', () => {
    const drink: RecipeIngredientInput = { foodId: energyDrink.id, amount: 200, unit: 'ml' };
    const tooLow = { nutrients: null, reason: 'rawTotalTooLow', foodIds: [] };
    expect(recipeNutrients([g('rice', 100), drink], [rice, energyDrink], undefined, 99)).toEqual(tooLow);
    // Also when the cooked yield makes it unused: one of the numbers is wrong.
    expect(recipeNutrients([g('rice', 100), drink], [rice, energyDrink], 250, 99)).toEqual(tooLow);
    // 0.1 + 0.2 is a little more than 0.3 in floating point.
    expect(ok(recipeNutrients([g('rice', 0.1), g('rice', 0.2), drink], [rice, energyDrink], undefined, 0.3)).rawTotalG).toBe(0.3);
    // Not used, so not checked, when the ingredients give the raw total.
    expect(ok(recipeNutrients([g('rice', 100)], [rice], undefined, 99)).rawTotalG).toBe(100);
  });

  it('gives a reason instead of numbers when it cannot be computed', () => {
    const none = (list: RecipeIngredientInput[], yieldG?: number) => recipeNutrients(list, [rice, energyDrink], yieldG);
    expect(none([], 500)).toEqual({ nutrients: null, reason: 'noIngredients', foodIds: [] });
    expect(none([g('rice', 100), g('gone', 5), g('gone', 5)])).toEqual({ nutrients: null, reason: 'missingFood', foodIds: ['gone'] });
    expect(none([g('rice', 100), g(energyDrink.id, 50)], 150)).toEqual({
      nutrients: null,
      reason: 'unknownDensity',
      foodIds: [energyDrink.id],
    });
    expect(none([{ foodId: 'rice', amount: 100, unit: 'ml' }], 150)).toMatchObject({ reason: 'unknownDensity', foodIds: ['rice'] });
    expect(none([g('rice', 0)])).toEqual({ nutrients: null, reason: 'noWeight', foodIds: [] });
    expect(none([g('rice', 100)], 0)).toEqual({ nutrients: null, reason: 'noWeight', foodIds: [] });
  });
});

describe('dayTotals', () => {
  it('sums the entries and counts those without a value', () => {
    const { entryCount, totals } = dayTotals([milkEntry, quickAdd]);
    expect(entryCount).toBe(2);
    expect(totals.kcal).toEqual({ total: { value: 367.5, quality: 'assumed', source: 'food-log' }, unknownEntries: 0 });
    expect(totals.proteinG).toEqual({ total: { value: 18.5, quality: 'assumed', source: 'food-log' }, unknownEntries: 0 });
    expect(totals.fatG).toEqual({ total: { value: 3.75, quality: 'assumed', source: 'food-log' }, unknownEntries: 1 });
  });

  it('is missing, not 0, when no entry has the value', () => {
    const { totals } = dayTotals([milkEntry, quickAdd]);
    expect(totals.fibreG).toEqual({ total: MISSING, unknownEntries: 2 });
    expect(totals.alcoholG).toEqual({ total: MISSING, unknownEntries: 2 });
  });

  it('keeps a stated zero', () => {
    expect(dayTotals([energyDrinkEntry]).totals.alcoholG.total).toMatchObject({ value: 0, source: 'food-log' });
  });

  it('sums caffeine and alcohol (D33)', () => {
    const beer: EntryInput = { ...energyDrinkEntry, nutrients: { ...energyDrinkEntry.nutrients, caffeineMg: 0, alcoholG: 20 } };
    const { totals } = dayTotals([energyDrinkEntry, beer, milkEntry]);
    expect(totals.caffeineMg).toMatchObject({ total: { value: 75 }, unknownEntries: 1 });
    expect(totals.alcoholG).toMatchObject({ total: { value: 20 }, unknownEntries: 1 });
  });

  it('has the quality of the weakest entry, capped at estimated (M2 Q3)', () => {
    const quality = (...qualities: EntryInput['quality'][]) => {
      const { total } = dayTotals(qualities.map((q) => ({ ...milkEntry, quality: q }))).totals.kcal;
      return total.source === 'missing' ? null : total.quality;
    };
    expect(quality('measured', 'measured')).toBe('estimated');
    expect(quality('measured', 'estimated')).toBe('estimated');
    expect(quality('measured', 'assumed')).toBe('assumed');
  });

  it('a day without entries has missing totals', () => {
    const { entryCount, totals } = dayTotals([]);
    expect(entryCount).toBe(0);
    for (const t of Object.values(totals)) expect(t).toEqual({ total: MISSING, unknownEntries: 0 });
  });
});

describe('caffeineDoses', () => {
  it('lists one timed dose per caffeinated entry with its quality, untimed last', () => {
    const at = (time: string | null, caffeineMg: number | null): EntryInput => ({
      ...energyDrinkEntry,
      time,
      quality: caffeineMg === 60 ? 'assumed' : 'measured',
      nutrients: { ...energyDrinkEntry.nutrients, caffeineMg },
    });
    expect(caffeineDoses([at(null, 40), at('14:10', 75), at('07:05', 60), at('08:00', 0), at('09:00', null), milkEntry], [])).toEqual([
      { time: '07:05', overMin: null, caffeineMg: { value: 60, quality: 'assumed', source: 'food-log' } },
      { time: '14:10', overMin: null, caffeineMg: { value: 75, quality: 'measured', source: 'food-log' } },
      { time: null, overMin: null, caffeineMg: { value: 40, quality: 'measured', source: 'food-log' } },
    ]);
  });

  it('spreads a gourd of mate over its session, or counts it at the start without a length (D36)', () => {
    const { drunkOverMin, ...noLength } = mateEntry;
    expect(drunkOverMin).toBe(90);
    const caffeineMg = { value: 450, quality: 'assumed', source: 'food-log' };
    expect(caffeineDoses([mateEntry], [])).toEqual([{ time: '08:00', overMin: 90, caffeineMg }]);
    expect(caffeineDoses([noLength], [])).toEqual([{ time: '08:00', overMin: null, caffeineMg }]);
    // By their start, also when a session goes on past midnight.
    const late = { ...mateEntry, time: '23:30' };
    expect(caffeineDoses([late, energyDrinkEntry, mateEntry], []).map((d) => [d.time, d.overMin])).toEqual([
      ['08:00', 90],
      ['14:10', null],
      ['23:30', 90],
    ]);
  });

  it('lists the supplements between the foods, all at their time (M3g plan §4.3)', () => {
    const pill = { status: 'taken', time: '07:30', caffeineMg: 200, quality: 'measured' } as const;
    expect(caffeineDoses([mateEntry], [{ ...pill, time: null }, pill, { status: 'skipped' }])).toEqual([
      { time: '07:30', overMin: null, caffeineMg: { value: 200, quality: 'measured', source: 'supplement-log' } },
      { time: '08:00', overMin: 90, caffeineMg: { value: 450, quality: 'assumed', source: 'food-log' } },
      { time: null, overMin: null, caffeineMg: { value: 200, quality: 'measured', source: 'supplement-log' } },
    ]);
  });
});

describe('alcoholGFromPercentVol', () => {
  it('turns % vol into grams per 100 ml with the density of ethanol (Q51)', () => {
    expect(alcoholGFromPercentVol(5)).toBeCloseTo(3.945, 10);
    expect(alcoholGFromPercentVol(0)).toBe(0);
    expect(alcoholGFromPercentVol(100)).toBeCloseTo(78.9, 10);
  });

  it('is reversed by percentVolFromAlcoholG', () => {
    expect(percentVolFromAlcoholG(3.945)).toBeCloseTo(5, 10);
    expect(percentVolFromAlcoholG(0)).toBe(0);
  });
});

describe('alcoholGFromVolume', () => {
  it('is ml × % vol ÷ 100 × 0.789 (g-4)', () => {
    expect(alcoholGFromVolume(500, 5)).toBeCloseTo(19.725, 10);
    expect(alcoholGFromVolume(40, 40)).toBeCloseTo(12.624, 10);
    expect(alcoholGFromVolume(500, 0)).toBe(0);
  });
});

describe('kcalFromKj', () => {
  it('uses 4.184 kJ per kcal', () => {
    expect(kcalFromKj(418.4)).toBeCloseTo(100, 10);
    expect(kcalFromKj(0)).toBe(0);
  });

  it('is reversed by kjFromKcal', () => {
    expect(kjFromKcal(240)).toBeCloseTo(1004.16, 10);
    expect(kcalFromKj(kjFromKcal(47))).toBeCloseTo(47, 10);
  });
});

describe('atwaterKcal', () => {
  it('uses 4/4/9/2 and 7 for alcohol when it is known (Annex XIV, Q23)', () => {
    const n = { proteinG: 10, carbsG: 20, fatG: 5, fibreG: 3 };
    expect(atwaterKcal(n)).toBe(40 + 80 + 45 + 6);
    expect(atwaterKcal({ ...n, alcoholG: 4 })).toBe(171 + 28);
    expect(atwaterKcal({ ...n, alcoholG: null })).toBe(171);
  });

  it('adds nothing for a value that is not known', () => {
    expect(atwaterKcal({ proteinG: 10, carbsG: null, fatG: null, fibreG: null })).toBe(40);
  });
});

describe('checkLabelKcal', () => {
  /** Macros worth `kcal` in protein alone. */
  const label = (kcal: number, macroKcal: number, extra: object = {}) =>
    checkLabelKcal({ kcal, proteinG: macroKcal / 4, fatG: 0, carbsG: 0, fibreG: 0, ...extra });

  it('warns above 15 % of the label kcal, in both directions', () => {
    expect(label(200, 230).warn).toBe(false); // exactly 15 %
    expect(label(200, 232).warn).toBe(true);
    expect(label(200, 170).warn).toBe(false);
    expect(label(200, 168).warn).toBe(true);
  });

  it('also needs more than 10 kcal per 100 (Q25)', () => {
    expect(label(20, 30).warn).toBe(false); // 50 %, exactly 10 kcal
    expect(label(20, 32).warn).toBe(true);
    expect(label(12, 4).warn).toBe(false);
    expect(label(0, 8).warn).toBe(false);
    expect(label(0, 12).warn).toBe(true);
  });

  it('with a missing macro warns only when the known ones exceed the label (Q24)', () => {
    expect(label(200, 100, { fatG: null })).toEqual({ atwaterKcal: 100, isLowerBound: true, warn: false });
    expect(label(200, 230, { carbsG: null }).warn).toBe(false);
    expect(label(200, 232, { carbsG: null })).toEqual({ atwaterKcal: 232, isLowerBound: true, warn: true });
    expect(checkLabelKcal({ kcal: 300, proteinG: null, fatG: null, carbsG: null, fibreG: null }).warn).toBe(false);
  });

  it('unknown fibre does not make the check one-sided', () => {
    expect(label(200, 100, { fibreG: null })).toEqual({ atwaterKcal: 100, isLowerBound: false, warn: true });
  });

  it('counts known alcohol, so a drink with alcohol passes (Q23)', () => {
    const wine = { kcal: 82, proteinG: 0.1, fatG: 0, carbsG: 2.5, fibreG: 0 };
    expect(checkLabelKcal({ ...wine, alcoholG: 10 }).warn).toBe(false);
    expect(checkLabelKcal(wine).warn).toBe(true); // alcohol not known: checked as before
  });

  it('takes its limits from the config', () => {
    const n = { kcal: 200, proteinG: 55, fatG: 0, carbsG: 0, fibreG: 0 };
    expect(checkLabelKcal(n).warn).toBe(false);
    expect(checkLabelKcal(n, { maxDiffFraction: 0.05, maxDiffKcalPer100: 10 }).warn).toBe(true);
  });
});

describe('alcoholFromEnergy', () => {
  // Invented drink: 16 kcal of macros.
  const drink = { kcal: 86, proteinG: 1, fatG: 0, carbsG: 3, fibreG: 0 };

  it('divides the energy the macros do not explain by 7 kcal per g (g-4)', () => {
    expect(alcoholFromEnergy(drink)).toEqual({ gapKcal: 70, alcoholG: 10 });
    expect(alcoholFromEnergy({ ...drink, kcal: 87 })).toEqual({ gapKcal: 71, alcoholG: 10.1 });
    expect(alcoholFromEnergy({ ...drink, fibreG: null })?.alcoholG).toBe(10);
  });

  it('ignores an alcohol value that is there', () => {
    expect(alcoholFromEnergy({ ...drink, alcoholG: 10 })).toEqual({ gapKcal: 70, alcoholG: 10 });
  });

  it('needs a gap above the limits of checkLabelKcal, and in this direction', () => {
    const food = (kcal: number, proteinG: number) => alcoholFromEnergy({ kcal, proteinG, fatG: 0, carbsG: 0, fibreG: 0 });
    expect(food(200, 42.5)).toBeNull(); // exactly 15 %
    expect(food(200, 42)).toEqual({ gapKcal: 32, alcoholG: 4.6 });
    expect(food(20, 2.5)).toBeNull(); // exactly 10 kcal
    expect(food(20, 2)).toEqual({ gapKcal: 12, alcoholG: 1.7 });
    expect(food(100, 50)).toBeNull(); // the macros give more than the label
  });

  it('gives none with protein, fat or carbohydrate not known: they could explain the gap', () => {
    expect(alcoholFromEnergy({ ...drink, carbsG: null })).toBeNull();
    expect(alcoholFromEnergy({ ...drink, proteinG: null })).toBeNull();
    expect(alcoholFromEnergy({ ...drink, fatG: null })).toBeNull();
  });
});

describe('isValidEan', () => {
  it('accepts valid EAN-13, EAN-8 and UPC-A codes', () => {
    expect(isValidEan('4006381333931')).toBe(true);
    expect(isValidEan('8594001021499')).toBe(true);
    expect(isValidEan('96385074')).toBe(true);
    expect(isValidEan('036000291452')).toBe(true);
  });

  it('rejects a wrong check digit, other lengths and non-digits', () => {
    expect(isValidEan('4006381333932')).toBe(false);
    expect(isValidEan('96385075')).toBe(false);
    expect(isValidEan('400638133393')).toBe(false);
    expect(isValidEan('40063813339310')).toBe(false);
    expect(isValidEan('40063813339a1')).toBe(false);
    expect(isValidEan('')).toBe(false);
  });
});

describe('equalEans', () => {
  it('pairs a UPC-A with its EAN-13, and leaves other codes alone', () => {
    expect(equalEans('036000291452')).toEqual(['036000291452', '0036000291452']);
    expect(equalEans('0036000291452')).toEqual(['0036000291452', '036000291452']);
    expect(equalEans('4006381333931')).toEqual(['4006381333931']);
    expect(equalEans('96385074')).toEqual(['96385074']);
  });
});

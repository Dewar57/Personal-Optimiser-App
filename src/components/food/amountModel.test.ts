import { describe, expect, it } from 'vitest';
import { DEFAULT_FOOD_SETTINGS, type Food, type FoodEntry } from '../../storage/schema/food.ts';
import { energyDrink, fdcOats, labelMilk, mateEntry, mateLeaf, milkEntry, quickAdd } from '../../test/foodFixtures.ts';
import {
  amountOf,
  amountPreview,
  buildAmountEntry,
  countedIn,
  isFoodAmountEntry,
  lastEntryOf,
  lastServingLabel,
  loggedAmountForm,
  loggedAmountItem,
  mealForTime,
  newAmountForm,
  newAmountItem,
  newEntryOf,
  parseAmount,
  repeatedEntry,
  withoutServing,
  withServing,
  withTypedAmount,
  type AmountForm,
  type AmountItem,
  type FoodAmountEntry,
} from './amountModel.ts';

const DAY = { id: 'new-1', date: '2026-12-20', timeZone: 'Europe/Prague' };
const CUP = { label: '1 hrnek', amount: 250, unit: 'ml' } as const;

function asLogged(e: FoodEntry): FoodAmountEntry {
  if (!isFoodAmountEntry(e)) throw new Error('not an entry of a food');
  return e;
}
const milk = asLogged(milkEntry);

function build(item: AmountItem, form: AmountForm): FoodEntry {
  const result = buildAmountEntry(item, form, DEFAULT_FOOD_SETTINGS);
  if (!result.ok) throw new Error(result.errors.join());
  return result.entry;
}

describe('new entry', () => {
  const item = newAmountItem(labelMilk, DAY);
  const empty = newAmountForm(item, null, '07:45');

  it('from a serving chip matches the logged fixture', () => {
    expect(build(item, withServing(empty, CUP))).toEqual({ ...milkEntry, id: 'new-1' });
  });

  it('typed is weighed, a chip is a serving, Estimated is a guess (Q33)', () => {
    const saved = (form: AmountForm) => {
      const { portion, quality } = build(item, form);
      return [portion, quality];
    };
    const typed = withTypedAmount(empty, '250');
    expect(saved(typed)).toEqual(['weighed', 'measured']);
    expect(saved(withServing(empty, CUP))).toEqual(['serving', 'estimated']);
    expect(saved({ ...typed, estimated: true })).toEqual(['guess', 'assumed']);
    expect(saved({ ...withServing(empty, CUP), estimated: true })).toEqual(['guess', 'assumed']);
    // Typing after a chip is a count of it, and weighed only once it is off again.
    expect(saved(withTypedAmount(withServing(empty, CUP), '2'))).toEqual(['serving', 'estimated']);
    expect(saved(withTypedAmount(withoutServing(withServing(empty, CUP)), '240'))).toEqual(['weighed', 'measured']);
  });

  it('is never better than its food', () => {
    const oats = newAmountItem(fdcOats, DAY);
    expect(build(oats, withTypedAmount(newAmountForm(oats, null, null), '80')).quality).toBe('estimated');
  });

  it('rejects a missing, zero, unreadable or too large amount', () => {
    for (const amount of ['', '0', 'abc', '-5', '5001']) {
      const form = withTypedAmount(empty, amount);
      expect(amountPreview(item, form)).toBeNull();
      expect(buildAmountEntry(item, form, DEFAULT_FOOD_SETTINGS)).toEqual({
        ok: false,
        errors: ['Enter an amount above 0 and up to 5000 ml.'],
      });
    }
    expect(parseAmount('80,4')).toBe(80.4);
  });

  it('reports a value the entry cannot hold instead of saving it', () => {
    const powder: Food = { ...energyDrink, nutrients: { ...energyDrink.nutrients, caffeineMg: 3000 } };
    const strong = newAmountItem(powder, DAY);
    const result = buildAmountEntry(strong, withTypedAmount(newAmountForm(strong, null, null), '50'), DEFAULT_FOOD_SETTINGS);
    expect(result).toEqual({ ok: false, errors: ['Caffeine: must be at most 1000 mg'] });
  });
});

describe('yerba mate (D36)', () => {
  const item = newAmountItem(mateLeaf, DAY);
  const gourd = withTypedAmount(newAmountForm(item, null, '08:00'), '50');
  const errorsOf = (form: AmountForm) => {
    const result = buildAmountEntry(item, form, DEFAULT_FOOD_SETTINGS);
    return result.ok ? [] : result.errors;
  };

  it('takes the caffeine from the grams of leaf, and the length of the session when it is typed', () => {
    expect(item.isLeaf).toBe(true);
    expect(newAmountItem(energyDrink, DAY).isLeaf).toBe(false);
    expect(build(item, { ...gourd, drunkOverMin: ' 90 ' })).toEqual({ ...mateEntry, id: 'new-1' });
    const { drunkOverMin, ...noLength } = mateEntry;
    expect(drunkOverMin).toBe(90);
    // Left out, not 0 and not null: it is not known.
    expect(build(item, gourd)).toEqual({ ...noLength, id: 'new-1' });
  });

  it('never fills in a length: the next session has its own', () => {
    const again = newAmountForm(item, asLogged(mateEntry), '09:00');
    expect(again).toMatchObject({ amount: '50', drunkOverMin: '' });
    expect(build(item, again)).not.toHaveProperty('drunkOverMin');
  });

  it('says why a length or a filling cannot be saved', () => {
    expect(errorsOf({ ...gourd, drunkOverMin: 'an hour' })).toEqual(['Drunk over: enter the minutes, or leave it empty.']);
    expect(errorsOf({ ...gourd, drunkOverMin: '7,5' })).toEqual(['Drunk over: must be whole minutes']);
    expect(errorsOf({ ...gourd, drunkOverMin: '0' })).toEqual(['Drunk over: must be at least 1 min']);
    expect(errorsOf({ ...gourd, drunkOverMin: '721' })).toEqual(['Drunk over: must be at most 720 min']);
    // A bag instead of a filling.
    expect(errorsOf(withTypedAmount(gourd, '500'))).toEqual(['Caffeine: must be at most 1000 mg']);
  });

  it('keeps a logged gourd as it was, also when its food changed or is gone', () => {
    const logged = asLogged(mateEntry);
    const stronger: Food = { ...mateLeaf, revision: 2, caffeineMgPerG: 12 };
    const { caffeineMgPerG, ...noLeaf } = mateLeaf;
    expect(caffeineMgPerG).toBe(9);
    for (const food of [mateLeaf, stronger, noLeaf, null]) {
      const opened = loggedAmountItem(logged, food);
      expect(opened.isLeaf).toBe(true);
      expect(build(opened, loggedAmountForm(opened, logged))).toEqual(mateEntry);
      expect(build(opened, withTypedAmount(loggedAmountForm(opened, logged), '25')).nutrients.caffeineMg).toBe(225);
      expect(build(opened, { ...loggedAmountForm(opened, logged), drunkOverMin: '' })).not.toHaveProperty('drunkOverMin');
    }
  });
});

describe('last amount (Q38)', () => {
  const item = newAmountItem(labelMilk, DAY);

  it('finds the latest entry of the food in its unit', () => {
    const entries: FoodEntry[] = [
      { ...milk, id: 'a', date: '2026-12-19', time: '20:00' },
      { ...milk, id: 'b', time: '09:00' },
      milk,
      { ...milk, id: 'untimed', time: null },
      { ...milk, id: 'grams', date: '2026-12-21', unit: 'g' },
      quickAdd,
    ];
    expect(lastEntryOf(entries, labelMilk.id, 'ml', 'breakfast')?.id).toBe('b');
    expect(lastEntryOf(entries, fdcOats.id, 'g', 'breakfast')).toBeNull();
  });

  it('takes the latest of the same meal, else of any meal (design step 2, §3)', () => {
    const entries: FoodEntry[] = [
      { ...milk, id: 'old-snack', date: '2026-12-01', meal: 'snacks', amount: 100 },
      { ...milk, id: 'snack', date: '2026-12-10', meal: 'snacks', amount: 125 },
      { ...milk, id: 'snack-g', date: '2026-12-15', meal: 'snacks', unit: 'g' },
      milk,
    ];
    expect(lastEntryOf(entries, labelMilk.id, 'ml', 'snacks')?.id).toBe('snack');
    expect(lastEntryOf(entries, labelMilk.id, 'ml', 'dinner')?.id).toBe(milk.id);
  });

  it('counts the way it did last time', () => {
    const again = (last: FoodAmountEntry) => build(item, newAmountForm(item, last, '08:00'));
    expect(again(milk)).toMatchObject({ amount: 250, portion: 'serving' });
    expect(again({ ...milk, portion: 'weighed', amount: 212.5 })).toMatchObject({ amount: 212.5, portion: 'weighed' });
    expect(again({ ...milk, portion: 'guess', quality: 'assumed' })).toMatchObject({ portion: 'guess', quality: 'assumed' });
  });

  it('uses the current values of the food, not those of the last entry', () => {
    const changed = newAmountItem({ ...labelMilk, revision: 3, nutrients: { ...labelMilk.nutrients, kcal: 50 } }, DAY);
    expect(build(changed, newAmountForm(changed, milk, null))).toMatchObject({ nutrients: { kcal: 125 }, foodRevision: 3 });
  });
});

describe('servings (Q37)', () => {
  it('finds the count again: whole ones, quarters, and others with two decimals (d-27)', () => {
    const count = (amount: number) => countedIn(amount, [CUP])?.count ?? null;
    expect([500, 62.5, 125, 187.5, 625, 300, 82.5].map(count)).toEqual([2, 0.25, 0.5, 0.75, 2.5, 1.2, 0.33]);
    expect([101, 1].map(count)).toEqual([null, null]);
    expect(countedIn(0.3, [{ label: 'x', amount: 0.1, unit: 'g' }])?.count).toBe(3);
  });

  it('opens and logs again every typed count with the same grams', () => {
    for (const size of [43, 33.3, 37.55, 60, 1234.567]) {
      const serving = { label: 'x', amount: size, unit: 'ml' } as const;
      const item = newAmountItem({ ...labelMilk, servings: [serving] }, DAY);
      for (const count of ['0.25', '0,5', '0.75', '1', '1,5', '2', '3.75', '1,2']) {
        const entry = asLogged(build(item, withTypedAmount(withServing(newAmountForm(item, null, null), serving), count)));
        expect(entry).toMatchObject({ portion: 'serving', quality: 'estimated' });
        const again = newAmountForm(item, entry, null);
        expect(again).toMatchObject({ amount: count.replace(',', '.'), byServing: true, serving });
        expect(build(item, again).amount).toBe(entry.amount);
      }
    }
  });

  it('counts servings while one is picked, and goes back to the same amount', () => {
    const item = newAmountItem(labelMilk, DAY);
    const half = withTypedAmount(withServing(newAmountForm(item, null, null), CUP), '0,5');
    expect(amountOf(half)).toBe(125);
    const inMl = withoutServing(half);
    expect(inMl).toMatchObject({ amount: '125', serving: null });
    // Not weighed until it is typed over.
    expect(build(item, inMl)).toMatchObject({ amount: 125, portion: 'serving' });
    expect(build(item, withTypedAmount(inMl, '130'))).toMatchObject({ amount: 130, portion: 'weighed' });
    expect(withoutServing(withTypedAmount(half, '')).amount).toBe('');
    for (const count of ['0', '', 'x', '21']) {
      expect(buildAmountEntry(item, withTypedAmount(half, count), DEFAULT_FOOD_SETTINGS)).toEqual({ ok: false, errors: ['Enter how many, above 0 and up to 5000 ml in all.'] });
    }
  });

  it('picks the serving with the smallest count when two fit', () => {
    const food: Food = { ...labelMilk, servings: [{ label: 'half', amount: 125, unit: 'ml' }, CUP] };
    const item = newAmountItem(food, DAY);
    expect(newAmountForm(item, { ...milk, amount: 500 }, null)).toMatchObject({ amount: '2', serving: CUP });
    expect(newAmountForm(item, { ...milk, amount: 375 }, null)).toMatchObject({ amount: '3', serving: { label: 'half' } });
  });

  it('tries whole counts of every serving first, so an own "1/2 balení" shows as one', () => {
    const pack = { label: '1 balení', amount: 200, unit: 'ml' } as const;
    const half = { label: '1/2 balení', amount: 100, unit: 'ml' } as const;
    const opened = (servings: Food['servings'], amount: number) => newAmountForm(newAmountItem({ ...labelMilk, servings }, DAY), { ...milk, amount }, null).serving?.label;
    expect(opened([pack, half], 100)).toBe('1/2 balení');
    expect(opened([pack], 100)).toBe('1 balení');
    expect(opened([pack, half], 50)).toBe('1 balení');
    expect(opened([pack, half], 33.333)).toBeUndefined();
  });

  it('names the serving used last: of the same meal, else of any, weighed ones aside', () => {
    const item = newAmountItem({ ...labelMilk, servings: [CUP, { label: 'lahev', amount: 400, unit: 'ml' }] }, DAY);
    const entries: FoodEntry[] = [{ ...milk, date: '2026-12-01', amount: 400, meal: 'dinner' }, milk, { ...milk, id: 'w', date: '2026-12-21', portion: 'weighed', amount: 33 }];
    expect(lastServingLabel(item, entries, 'dinner')).toBe('lahev');
    expect(lastServingLabel(item, entries, 'lunch')).toBe('1 hrnek');
    expect(lastServingLabel(item, [], 'lunch')).toBeNull();
  });

  it('writes the amount without floating-point noise', () => {
    const form = newAmountForm(newAmountItem(labelMilk, DAY), null, null);
    expect(amountOf(withTypedAmount(withServing(form, { label: 'x', amount: 0.1, unit: 'ml' }), '3'))).toBe(0.3);
  });
});

describe('logged entry (Q35)', () => {
  const edit = (entry: FoodAmountEntry, food: Food | null, change: Partial<AmountForm> = {}): FoodEntry => {
    const item = loggedAmountItem(entry, food);
    return build(item, { ...loggedAmountForm(item, entry), ...change });
  };
  const changedMilk: Food = { ...labelMilk, revision: 3, servings: [], nutrients: { ...labelMilk.nutrients, kcal: 99 } };

  it('saved untouched is the same entry, also when the food changed or is gone', () => {
    const odd = { ...milk, amount: 43, nutrients: { ...milk.nutrients, kcal: 0.1 + 0.2 } };
    for (const entry of [milk, odd, { ...milk, time: null, meal: 'gone-meal' }]) {
      for (const food of [labelMilk, changedMilk, null]) expect(edit(entry, food)).toEqual(entry);
    }
  });

  it('a new amount scales the logged values, not the current ones of the food (Q6)', () => {
    const half = { amount: '125', byServing: false, serving: null };
    for (const food of [labelMilk, changedMilk, null]) {
      expect(edit(milk, food, half)).toMatchObject({
        amount: 125,
        portion: 'weighed',
        nutrients: { kcal: 58.75, fibreG: null },
        foodRevision: 2,
        quality: 'measured',
      });
    }
  });

  it('never raises the quality above what the entry shows about its food', () => {
    // An Open Food Facts food is assumed until checked, then measured.
    const off = { ...milk, source: 'off', portion: 'guess', quality: 'assumed' } as const;
    expect(edit(off, null, { estimated: false }).quality).toBe('assumed');
    const checked = { ...off, portion: 'serving', quality: 'estimated' } as const;
    expect(edit(checked, null, { byServing: false }).quality).toBe('measured');
  });
});

describe('mealForTime', () => {
  it('uses the window with the time, its end not included, else the default meal', () => {
    const meals = ['04:59', '05:00', '10:29', '10:30', '12:00', '18:00', ''].map((t) => mealForTime(DEFAULT_FOOD_SETTINGS, t));
    expect(meals).toEqual(['snacks', 'breakfast', 'breakfast', 'snacks', 'lunch', 'dinner', 'snacks']);
  });
});

describe('repeatedEntry, what + logs (design step 2, §3)', () => {
  const at = { ...DAY, time: '12:30', meal: 'lunch' };
  const S = DEFAULT_FOOD_SETTINGS;

  it('is the entry of the amount screen, opened and saved at once', () => {
    const half: Food = { ...labelMilk, revision: 5, nutrients: { ...labelMilk.nutrients, kcal: 50, proteinG: null } };
    const cases: [Food, FoodEntry][] = [
      [labelMilk, milk],
      [labelMilk, { ...milk, portion: 'weighed', amount: 212.5 }],
      // Half a cup, and one and a quarter.
      [labelMilk, { ...milk, amount: 125 }],
      [labelMilk, { ...milk, amount: 312.5 }],
      [labelMilk, { ...milk, portion: 'guess', quality: 'assumed' }],
      [half, milk],
      [mateLeaf, mateEntry],
    ];
    for (const [food, last] of cases) {
      for (const where of [at, { ...at, meal: null }, { ...at, time: null, meal: null }]) {
        const { item, form } = newEntryOf(food, [last], S, where);
        expect(repeatedEntry(food, [last], S, where)).toEqual(build(item, form));
      }
    }
  });

  it('has the present values, the amount and portion of last time, and the time and meal it is logged at', () => {
    const now: Food = { ...labelMilk, revision: 5, nutrients: { ...labelMilk.nutrients, kcal: 50, proteinG: null } };
    expect(repeatedEntry(now, [milk], S, at)).toMatchObject({
      ...DAY,
      time: '12:30',
      meal: 'lunch',
      amount: 250,
      portion: 'serving',
      nutrients: { kcal: 125, proteinG: null },
      foodRevision: 5,
    });
    expect(repeatedEntry(now, [milk], S, { ...at, time: null, meal: null })).toMatchObject({ time: null, meal: 'snacks' });
  });

  it('never copies the length of a mate session', () => {
    const again = repeatedEntry(mateLeaf, [mateEntry], S, at);
    expect(again).toMatchObject({ amount: 50, nutrients: { caffeineMg: 450 } });
    expect(again).not.toHaveProperty('drunkOverMin');
  });

  it('is not there without an entry in the present unit, or when it could not be saved', () => {
    expect(repeatedEntry(labelMilk, [quickAdd, mateEntry], S, at)).toBeNull();
    expect(repeatedEntry({ ...labelMilk, basis: '100g' }, [milk], S, at)).toBeNull();
    expect(repeatedEntry({ ...mateLeaf, caffeineMgPerG: 25 }, [mateEntry], S, at)).toBeNull();
  });
});

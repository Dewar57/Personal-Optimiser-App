import { describe, expect, it } from 'vitest';
import starter from '../../data/fdc-starter.json';
import { fdcOats, labelMilk, porridge } from '../../test/foodFixtures.ts';
import { starterV10 } from '../../test/starterV10.ts';
import type { Food } from '../schema/food.ts';
import { starterFoods } from './foods.ts';
import { upgradeLibrary, upgradeStarterFood } from './foodsV11.ts';

const OLD = starterFoods(starterV10);
const NEW = starterFoods(starter);
const old = (fdcId: number): Food => {
  const food = OLD.find((f) => f.id === `fdc-${String(fdcId)}`);
  if (food === undefined) throw new Error(`no food ${String(fdcId)}`);
  return food;
};
const SUGAR = 169656;
const PEPPER = 170931;

describe('upgradeLibrary', () => {
  it('turns the set as first shipped into the set as shipped now', () => {
    expect(OLD).not.toEqual(NEW);
    expect(upgradeLibrary(OLD)).toEqual(NEW);
    expect(OLD.map(upgradeStarterFood)).toEqual(NEW);
  });

  it('changes nothing the second time, and returns the same objects', () => {
    const once = upgradeLibrary(OLD);
    expect(upgradeLibrary(once).every((f, i) => f === once[i])).toBe(true);
  });

  it('keeps values, names and marks that the owner changed', () => {
    const ownValues: Food = { ...old(SUGAR), source: 'label', quality: 'measured', nutrients: { ...old(SUGAR).nutrients, kcal: 400 } };
    const ownName: Food = { ...old(PEPPER), name: 'Pepř', favourite: true, note: 'mlýnek', revision: 4 };
    const ownCaffeine: Food = { ...fdcOats, source: 'own', quality: 'assumed', nutrients: { ...fdcOats.nutrients, caffeineMg: 5 } };
    expect(upgradeLibrary([ownValues, ownName, ownCaffeine])).toEqual([
      // The name was not changed; the caffeine is no longer USDA's to state.
      { ...ownValues, name: 'Cukr moučkový (moučka)' },
      { ...ownName, nutrients: { ...ownName.nutrients, caffeineMg: 0 } },
      ownCaffeine,
    ]);
  });

  it('leaves foods without a USDA value, and other foods, not known', () => {
    const library = [old(168874), labelMilk, { ...fdcOats, id: 'oats-1' }];
    expect(upgradeLibrary(library).every((f, i) => f === library[i])).toBe(true);
  });

  it('gives the recipes made with them their caffeine, and nothing else', () => {
    const cake: Food = {
      ...porridge,
      id: 'cake',
      recipe: { ingredients: [{ foodId: 'fdc-169593', amount: 50, unit: 'g' }, { foodId: `fdc-${String(SUGAR)}`, amount: 50, unit: 'g' }], rawTotalG: 100 },
    };
    // One ingredient without a value keeps the sum not known.
    const withMilk: Food = { ...porridge, id: 'with-milk' };
    const result = upgradeLibrary([cake, withMilk, labelMilk, old(173904), old(169593), old(SUGAR)]);
    expect(result[0]).toEqual({ ...cake, nutrients: { ...cake.nutrients, caffeineMg: 115 } });
    expect(result[1]).toBe(withMilk);
  });
});

describe('upgradeStarterFood', () => {
  it('keeps an old name given to a food since', () => {
    const renamedBack: Food = { ...old(PEPPER), nutrients: { ...old(PEPPER).nutrients, caffeineMg: 0 } };
    expect(upgradeStarterFood(renamedBack)).toBe(renamedBack);
  });
});

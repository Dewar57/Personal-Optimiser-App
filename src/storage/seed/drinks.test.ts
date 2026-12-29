import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildFoodSearchIndex, searchFoods, searchWords } from '../../adapters/food/search.ts';
import starter from '../../data/fdc-starter.json';
import { checkLabelKcal } from '../../engines/nutrition/foodMath.ts';
import { freshDb } from '../../test/db.ts';
import { labelMilk } from '../../test/foodFixtures.ts';
import { createFoodRepo } from '../repos/foodRepo.ts';
import { isStarterFoodId, type Food } from '../schema/food.ts';
import { DRINKS, seedDrinks } from './drinks.ts';
import { seedStarterFoods, starterFoods } from './foods.ts';

const REGISTER = readFileSync('docs/evidence/nutrition.md', 'utf8');

const drink = (id: string): Food => {
  const found = DRINKS.find((d) => d.id === `drink-${id}`);
  if (found === undefined) throw new Error(`no drink ${id}`);
  return found;
};

/** The table of the register that starts with these columns, by its first column. */
function table(...columns: string[]): Map<string, Record<string, string>> {
  const lines = REGISTER.split('\n');
  const start = lines.findIndex((l) => l.startsWith(`| ${columns.join(' | ')}`));
  if (start < 0) throw new Error(`no table with ${columns.join(', ')}`);
  const cells = (l: string) => l.split('|').slice(1, -1).map((c) => c.trim());
  const head = cells(lines[start] ?? '');
  const rows = new Map<string, Record<string, string>>();
  for (const l of lines.slice(start + 2)) {
    if (!l.startsWith('|')) break;
    const row = cells(l);
    rows.set(row[0] ?? '', Object.fromEntries(head.map((name, i) => [name, row[i] ?? ''])));
  }
  return rows;
}

/** The register's "not known" is absent or `null` in a food (rule 3). */
const value = (cell: string | undefined) => (cell === 'not known' ? null : Number(cell));

/** Each row of the register and its drink. */
const ALCOHOLIC = [
  ['Beer 10° (pale, výčepní)', 'beer-10'],
  ['Beer 12° (pale lager)', 'beer-12'],
  ['Cider', 'cider'],
  ['White wine', 'wine-white'],
  ['Red wine', 'wine-red'],
  ['Spirits 40 % vol', 'spirits-40'],
  ['Cuba Libre', 'cuba-libre'],
  ['Gin and tonic', 'gin-tonic'],
] as const;
const CAFFEINE = [
  ['Espresso', 'espresso'],
  ['Filter coffee', 'filter-coffee'],
  ['Black tea', 'black-tea'],
  ['Energy drink', 'energy-drink'],
  ['Cola', 'cola'],
] as const;
const MATE = ['yerba-mate-stems', 'yerba-mate-stem-free'] as const;

describe('generic drinks against the register', () => {
  const alcohol = table('Drink', '% vol', 'Alcohol g');
  const caffeine = table('Drink', 'EFSA serving');
  const energy = table('Drink', 'kcal', 'Protein g');

  it('has a drink for every row, and nothing else', () => {
    expect([...alcohol.keys()]).toEqual(ALCOHOLIC.map(([row]) => row));
    expect([...caffeine.keys()]).toEqual(CAFFEINE.map(([row]) => row));
    expect([...energy.keys()]).toEqual(CAFFEINE.map(([row]) => row));
    expect(DRINKS.map((d) => d.id)).toEqual([...ALCOHOLIC, ...CAFFEINE].map(([, id]) => `drink-${id}`).concat(MATE.map((id) => `drink-${id}`)));
  });

  it.each(ALCOHOLIC)('%s: energy, macros and alcohol per 100 ml', (row, id) => {
    const cells = alcohol.get(row) ?? {};
    const { nutrients } = drink(id);
    expect(nutrients).toMatchObject({
      kcal: value(cells['kcal']),
      carbsG: value(cells['Carbohydrate g']),
      proteinG: value(cells['Protein g']),
      alcoholG: value(cells['Alcohol g']),
      // "0.2 g in the Cuba Libre", 0 g in all others.
      fatG: id === 'cuba-libre' ? 0.2 : 0,
      fibreG: null,
    });
    // % vol × 0.789, as the table was made.
    expect(nutrients.alcoholG).toBeCloseTo(Number(cells['% vol']) * 0.789, 1);
    for (const key of ['sugarsG', 'saturatedFatG', 'saltG', 'caffeineMg']) expect(nutrients).not.toHaveProperty(key);
  });

  it.each(CAFFEINE)('%s: caffeine, energy and macros per 100 ml', (row, id) => {
    const cells = energy.get(row) ?? {};
    const { nutrients, servings } = drink(id);
    expect({ saltG: null, ...nutrients }).toEqual({
      kcal: value(cells['kcal']),
      proteinG: value(cells['Protein g']),
      fatG: value(cells['Fat g']),
      carbsG: value(cells['Carbohydrate g']),
      fibreG: value(cells['Fibre g']),
      sugarsG: value(cells['Sugars g']),
      saturatedFatG: value(cells['Saturated fat g']),
      saltG: value(cells['Salt g']),
      alcoholG: value(cells['Alcohol g']),
      caffeineMg: value(caffeine.get(row)?.['Caffeine mg per 100 ml']),
    });
    expect(servings.map((s) => s.amount / 1000)).toEqual([parseFloat(caffeine.get(row)?.['Serving in the app'] ?? '')]);
  });

  it('yerba mate: caffeine per gram of dry leaf, nothing else in it', () => {
    expect(REGISTER.replace(/\s+/g, ' ')).toContain('**8 mg/g with stems and 9 mg/g stem-free**');
    expect(MATE.map((id) => drink(id).caffeineMgPerG)).toEqual([8, 9]);
    for (const id of MATE) {
      const { basis, nutrients, servings } = drink(id);
      expect({ basis, servings }).toEqual({ basis: '100g', servings: [] });
      expect(nutrients).toEqual({ kcal: 0, proteinG: 0, fatG: 0, carbsG: 0, fibreG: 0, sugarsG: 0, saturatedFatG: 0 });
    }
  });

  it('has the servings of the plan (§4.2)', () => {
    const ml = (id: string) => drink(id).servings.map((s) => s.amount);
    expect([ml('beer-10'), ml('beer-12'), ml('cider')]).toEqual([[300, 500], [300, 500], [300, 500]]);
    expect([ml('wine-white'), ml('wine-red'), ml('spirits-40'), ml('cuba-libre'), ml('gin-tonic')]).toEqual([[200], [200], [40], [180], [220]]);
  });
});

describe('generic drinks', () => {
  it('are own estimates, assumed, with a note and fixed ids', () => {
    for (const d of DRINKS) {
      expect(d).toMatchObject({ kind: 'food', source: 'own', quality: 'assumed', revision: 1, favourite: false, archived: false });
      expect(isStarterFoodId(d.id)).toBe(true);
      expect(d.note).toBeDefined();
    }
    expect(new Set(DRINKS.map((d) => d.id)).size).toBe(15);
  });

  it('say what the numbers are worth', () => {
    const notes = (ids: readonly string[]) => ids.map((id) => drink(id).note);
    for (const note of notes(['cuba-libre', 'gin-tonic'])) expect(note).toMatch(/^Rough guess/);
    for (const note of notes(CAFFEINE.map(([, id]) => id))) expect(note).toContain('for a wide range');
    for (const note of notes(['espresso', 'filter-coffee', 'black-tea', ...MATE])) expect(note).toMatch(/without sugar or milk/i);
    for (const note of notes(['energy-drink', 'cola'])) expect(note).toMatch(/^Use the label/);
    for (const note of notes(MATE)) expect(note).toContain('It counts the whole filling');
  });

  it('do not look like a typo in the food editor', () => {
    expect(DRINKS.filter((d) => checkLabelKcal(d.nutrients).warn)).toEqual([]);
  });

  it('have names that no other food has', () => {
    const names = [...DRINKS, ...starterFoods(starter)].map((f) => searchWords(f.name).join(' '));
    expect(new Set(names).size).toBe(names.length);
  });

  it.each([
    ['pivo', ['drink-beer-10', 'drink-beer-12']],
    ['beer', ['drink-beer-10', 'drink-beer-12']],
    ['12 pivo', ['drink-beer-12']],
    ['vino', ['drink-wine-white', 'drink-wine-red', 'fdc-174683']],
    ['rum', ['drink-cuba-libre', 'drink-spirits-40']],
    ['vodka', ['drink-spirits-40']],
    ['kava', ['drink-espresso', 'drink-filter-coffee']],
    ['espresso', ['drink-espresso']],
    ['cola', ['drink-cola', 'drink-cuba-libre']],
    ['kola', ['drink-cola']],
    ['caj', ['drink-black-tea']],
    ['mate', ['drink-yerba-mate-stem-free', 'drink-yerba-mate-stems']],
  ])('"%s" finds its drinks', (query, ids) => {
    const index = buildFoodSearchIndex([...starterFoods(starter), ...DRINKS]);
    expect(searchFoods(index, query, new Map()).map((f) => f.id).sort()).toEqual([...ids].sort());
  });
});

describe('seedDrinks', () => {
  it('adds all of them next to foods already here, once, stamped 0', async () => {
    const db = freshDb();
    await db.foods.put(labelMilk);
    expect(await seedDrinks(db)).toBe(15);
    expect(await seedDrinks(db)).toBe(0);
    expect(await db.foods.count()).toBe(16);
    expect(await db.foods.get('drink-cola')).toEqual(drink('cola'));
    const metas = await db.syncMeta.filter((m) => m.key.startsWith('drink-')).toArray();
    expect(metas.map((m) => m.updatedAt)).toEqual(Array(15).fill(0));
  });

  it('adds them once when two visits overlap, and beside the starter foods', async () => {
    const db = freshDb();
    const added = await Promise.all([seedDrinks(db), seedStarterFoods(db), seedDrinks(db)]);
    expect(added.sort((a, b) => a - b)).toEqual([0, 15, 352]);
    expect(await seedStarterFoods(db)).toBe(0);
    expect(await db.foods.count()).toBe(367);
  });

  it('keeps an edited drink and never brings back a deleted one, not even all of them', async () => {
    const db = freshDb();
    await seedDrinks(db);
    const repo = createFoodRepo(db);
    await repo.setFavourite('drink-beer-12', true);
    await repo.delete('drink-cola');
    expect(await seedDrinks(db)).toBe(0);
    expect((await repo.get('drink-beer-12'))?.favourite).toBe(true);
    expect(await repo.get('drink-cola')).toBeUndefined();
    for (const { id } of DRINKS) await repo.delete(id);
    expect(await seedDrinks(db)).toBe(0);
    expect(await db.foods.count()).toBe(0);
  });
});

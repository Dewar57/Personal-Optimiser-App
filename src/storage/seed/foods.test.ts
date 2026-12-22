import { describe, expect, it } from 'vitest';
import { buildFoodSearchIndex, searchFoods, searchWords } from '../../adapters/food/search.ts';
import starter from '../../data/fdc-starter.json';
import { freshDb } from '../../test/db.ts';
import { labelMilk } from '../../test/foodFixtures.ts';
import { createFoodRepo } from '../repos/foodRepo.ts';
import { FoodSchema } from '../schema/food.ts';
import { seedStarterFoods, starterFoods, type FdcStarter } from './foods.ts';

const SET = starterFoods(starter);
const small: FdcStarter = { ...starter, foods: starter.foods.slice(0, 3) };
const load = () => Promise.resolve(small);
const ids = starterFoods(small).map((f) => f.id);
const [first = '', second = ''] = ids;

describe('USDA starter set', () => {
  it('has 352 valid foods with unique ids and names', () => {
    expect(SET).toHaveLength(352);
    expect(SET.every((f) => FoodSchema.safeParse(f).success)).toBe(true);
    expect(new Set(SET.map((f) => f.id)).size).toBe(SET.length);
    expect(new Set(SET.map((f) => searchWords(f.name).join(' '))).size).toBe(SET.length);
  });

  it('is estimated, cites its FDC id and has every main nutrient', () => {
    for (const f of SET) {
      expect(f).toMatchObject({ id: `fdc-${String(f.sourceRef?.fdcId)}`, source: 'fdc', quality: 'estimated' });
      const { proteinG, fatG, carbsG, fibreG } = f.nutrients;
      expect([proteinG, fatG, carbsG, fibreG]).not.toContain(null);
    }
  });

  it('maps FDC values: carbohydrate without fibre, salt from sodium', () => {
    // Lentils, raw (FDC 172420): carbohydrate by difference 63.35 g, fibre 10.7 g, sodium 6 mg.
    expect(SET.find((f) => f.id === 'fdc-172420')).toMatchObject({
      name: 'Čočka, suchá',
      nameEn: 'Lentils, raw',
      nutrients: { kcal: 352, proteinG: 24.63, fatG: 1.06, carbsG: 52.65, fibreG: 10.7, saltG: 0.015 },
    });
  });

  it('has lard at 902 kcal, sugar, honey, cocoa and spices (Q70, Q71)', () => {
    expect(SET.find((f) => f.id === 'fdc-171401')).toMatchObject({ name: 'Sádlo vepřové', nutrients: { kcal: 902, fatG: 100 } });
    const names = SET.map((f) => f.name);
    expect(names).toEqual(expect.arrayContaining(['Cukr krystal', 'Med', 'Kakao, neslazené', 'Sůl', 'Pepř černý mletý', 'Mák']));
  });

  it('has the USDA values of the pantry foods', () => {
    const values = (id: string) => SET.find((f) => f.id === id)?.nutrients;
    // Checked against the downloads: carbohydrate by difference − fibre; sodium 21, 2, 38758 and 26 mg.
    expect(values('fdc-169593')).toEqual({ kcal: 228, proteinG: 19.6, fatG: 13.7, carbsG: 20.9, fibreG: 37, sugarsG: 1.75, saturatedFatG: 8.07, saltG: 0.052, caffeineMg: 230 });
    expect(values('fdc-169656')).toEqual({ kcal: 389, proteinG: 0, fatG: 0, carbsG: 99.77, fibreG: 0, sugarsG: 97.81, saturatedFatG: 0, saltG: 0.005, caffeineMg: 0 });
    expect(values('fdc-173468')).toMatchObject({ kcal: 0, carbsG: 0, saltG: 96.895, caffeineMg: 0 });
    expect(values('fdc-171330')).toMatchObject({ kcal: 525, proteinG: 17.99, fatG: 41.56, carbsG: 8.63, fibreG: 19.5, saltG: 0.065 });
  });

  it('has the caffeine that USDA states, 0 mg too, and none where it has no value (Q80)', () => {
    const caffeine = SET.map((f) => f.nutrients.caffeineMg);
    expect(caffeine.filter((mg) => mg === 0)).toHaveLength(320);
    expect(caffeine.filter((mg) => mg === undefined)).toHaveLength(31);
    expect(caffeine.filter((mg) => mg !== undefined && mg !== 0)).toEqual([230]);
  });

  it.each([
    ['moučkový cukr', 'fdc-169656'],
    ['cukr moučka', 'fdc-169656'],
    ['mletý pepř', 'fdc-170931'],
    ['muškátový ořech', 'fdc-171326'],
    ['muškátový oříšek', 'fdc-171326'],
  ])('"%s" finds its food (Q81)', (query, id) => {
    expect(searchFoods(buildFoodSearchIndex(SET), query, new Map()).map((f) => f.id)).toEqual([id]);
  });

  it('leaves out bread and common dairy (Q69)', () => {
    const left = SET.filter((f) => /^(bread|rolls|milk|yogurt|butter|cream|cheese, (edam|gouda|cottage|cream))\b/i.test(f.nameEn ?? ''));
    expect(left).toEqual([]);
  });
});

describe('seedStarterFoods', () => {
  it('adds the bundled set next to foods already here, once, stamped 0', async () => {
    const db = freshDb();
    await db.foods.put(labelMilk);
    expect(await seedStarterFoods(db)).toBe(SET.length);
    expect(await seedStarterFoods(db)).toBe(0);
    expect(await db.foods.count()).toBe(SET.length + 1);
    expect((await db.syncMeta.get(['foods', 'fdc-172420']))?.updatedAt).toBe(0);
  });

  it('adds them once when two visits overlap', async () => {
    const db = freshDb();
    expect((await Promise.all([seedStarterFoods(db, load), seedStarterFoods(db, load)])).sort()).toEqual([0, 3]);
  });

  it('keeps an edited food and never brings back a deleted one', async () => {
    const db = freshDb();
    await seedStarterFoods(db, load);
    const repo = createFoodRepo(db);
    await repo.setFavourite(first, true);
    await repo.delete(second);
    expect(await seedStarterFoods(db, load)).toBe(0);
    expect((await repo.get(first))?.favourite).toBe(true);
    expect(await repo.get(second)).toBeUndefined();
  });

  it('adds only the new foods of a longer set', async () => {
    const db = freshDb();
    await seedStarterFoods(db, () => Promise.resolve({ ...small, foods: small.foods.slice(0, 2) }));
    expect(await seedStarterFoods(db, load)).toBe(1);
  });

  it('adds them again after a restore of a backup without any', async () => {
    const db = freshDb();
    await seedStarterFoods(db, load);
    await db.foods.clear();
    expect(await seedStarterFoods(db, load)).toBe(3);
  });
});

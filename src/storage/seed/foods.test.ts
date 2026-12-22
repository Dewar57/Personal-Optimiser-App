import { describe, expect, it } from 'vitest';
import { searchWords } from '../../adapters/food/search.ts';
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
  it('has about 350 valid foods with unique ids and names', () => {
    expect(SET.length).toBeGreaterThanOrEqual(330);
    expect(SET.length).toBeLessThanOrEqual(370);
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
    expect(names).toEqual(expect.arrayContaining(['Cukr krystal', 'Med', 'Kakao, neslazené', 'Sůl', 'Pepř černý', 'Mák']));
  });

  it('has caffeine only where USDA lists some: cocoa (Q73)', () => {
    const withCaffeine = SET.filter((f) => 'caffeineMg' in f.nutrients);
    expect(withCaffeine.map((f) => [f.id, f.nutrients.caffeineMg])).toEqual([['fdc-169593', 230]]);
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

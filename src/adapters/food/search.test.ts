import { describe, expect, it } from 'vitest';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { buildFoodSearchIndex, foodUse, searchFoods, searchWords } from './search.ts';

const TODAY = '2026-12-21';
const STAMP = '2026-12-01T10:00:00.000Z';

// Synthetic foods; the id is a readable stand-in.
const food = (id: string, name: string, over: Partial<Food> = {}): Food => ({
  id,
  kind: 'food',
  name,
  basis: '100g',
  nutrients: { kcal: 100, proteinG: null, fatG: null, carbsG: null, fibreG: null },
  servings: [],
  source: 'own',
  quality: 'assumed',
  favourite: false,
  archived: false,
  revision: 1,
  createdAt: STAMP,
  updatedAt: STAMP,
  schemaVersion: 1,
  ...over,
});

let entryCount = 0;
const entry = (foodId: string | null, date: string, time: string | null = '12:00'): FoodEntry => {
  entryCount += 1;
  const quickAdd = foodId === null;
  return {
    id: `entry-${String(entryCount)}`,
    date,
    timeZone: 'Europe/Prague',
    time,
    meal: 'lunch',
    foodId,
    name: 'x',
    amount: quickAdd ? null : 100,
    unit: quickAdd ? null : 'g',
    portion: quickAdd ? null : 'weighed',
    nutrients: { kcal: 100, proteinG: null, fatG: null, carbsG: null, fibreG: null },
    quality: 'assumed',
    source: quickAdd ? 'quick-add' : 'own',
    ...(quickAdd ? {} : { foodRevision: 1 }),
    schemaVersion: 1,
  };
};

const ids = (foods: Food[], query: string, entries: FoodEntry[] = []): string[] =>
  searchFoods(buildFoodSearchIndex(foods), query, foodUse(entries, TODAY)).map((f) => f.id);

describe('searchWords', () => {
  it('drops diacritics, case, punctuation and apostrophes', () => {
    expect(searchWords('  Žluťoučký KŮŇ, 3,5% ')).toEqual(['zlutoucky', 'kun', '3', '5']);
    expect(searchWords("Kellogg's Kellogg’s")).toEqual(['kelloggs', 'kelloggs']);
  });

  it('treats composed and decomposed letters the same', () => {
    expect(searchWords('rohlík'.normalize('NFD'))).toEqual(searchWords('rohlík'.normalize('NFC')));
  });
});

describe('searchFoods matching', () => {
  const foods = [
    food('rohlik', 'Rohlík tukový', { nameEn: 'White roll' }),
    food('jogurt', 'Bílý jogurt', { nameEn: 'Plain yoghurt', brand: 'Testovací mlékárna' }),
    food('kase', 'Ovesná kaše', { kind: 'recipe', source: 'recipe' }),
  ];

  it('ignores diacritics on both sides', () => {
    expect(ids(foods, 'rohlik')).toEqual(['rohlik']);
    expect(ids(foods, 'ROHLÍK')).toEqual(['rohlik']);
    expect(ids(foods, 'jógurt')).toEqual(['jogurt']);
  });

  it('needs every word, in any order, each at the start of a word', () => {
    expect(ids(foods, 'tuk roh')).toEqual(['rohlik']);
    expect(ids(foods, 'rohlik jogurt')).toEqual([]);
    expect(ids(foods, 'ohlik')).toEqual([]);
  });

  it('matches the English name and the brand, also mixed with the Czech name', () => {
    expect(ids(foods, 'yogh')).toEqual(['jogurt']);
    expect(ids(foods, 'mlekarna')).toEqual(['jogurt']);
    expect(ids(foods, 'jogurt plain testovaci')).toEqual(['jogurt']);
  });

  it('finds recipes too', () => {
    expect(ids(foods, 'kase')).toEqual(['kase']);
  });

  it('finds nothing for a query without a letter or digit', () => {
    expect(ids(foods, '')).toEqual([]);
    expect(ids(foods, ' -, ')).toEqual([]);
  });

  it('leaves out archived foods unless asked for', () => {
    const archived = [food('old', 'Rohlík', { archived: true })];
    expect(ids(archived, 'rohlik')).toEqual([]);
    const index = buildFoodSearchIndex(archived, { includeArchived: true });
    expect(searchFoods(index, 'rohlik', new Map())).toEqual(archived);
  });
});

describe('searchFoods ranking', () => {
  const foods = [
    food('cherry', 'Rajče cherry'),
    food('dried', 'Rajče sušené'),
    food('plain', 'Rajče'),
    food('canned', 'Loupaná rajčata', { nameEn: 'Canned tomato' }),
    food('english', 'Rajčatová šťáva', { nameEn: 'Tomato' }),
  ];

  it('puts an exact name first, even over a food logged more often', () => {
    const entries = [entry('cherry', TODAY), entry('cherry', '2026-12-20')];
    expect(ids(foods, 'rajče', entries)).toEqual(['plain', 'cherry', 'dried']);
    expect(ids(foods, 'tomato', [entry('canned', TODAY)])).toEqual(['english', 'canned']);
  });

  it('then ranks by times logged, before recency', () => {
    const entries = [entry('dried', '2026-12-01'), entry('dried', '2026-12-02'), entry('cherry', TODAY)];
    expect(ids(foods, 'raj', entries)).toEqual(['dried', 'cherry', 'canned', 'english', 'plain']);
  });

  it('then by the last entry, down to the time of day', () => {
    const entries = [entry('cherry', TODAY, '08:00'), entry('dried', TODAY, '12:30'), entry('plain', TODAY, null)];
    expect(ids(foods, 'raj', entries).slice(0, 3)).toEqual(['dried', 'cherry', 'plain']);
  });

  it('breaks ties by name, whatever the input order', () => {
    const expected = ['canned', 'english', 'plain', 'cherry', 'dried'];
    expect(ids(foods, 'raj')).toEqual(expected);
    expect(ids([...foods].reverse(), 'raj')).toEqual(expected);
  });
});

describe('foodUse', () => {
  it('counts 60 days including today; older entries only set the last use', () => {
    const use = foodUse(
      [entry('a', TODAY), entry('a', '2026-10-23'), entry('a', '2026-10-22'), entry('b', '2026-10-22', '09:00')],
      TODAY,
    );
    expect(use.get('a')).toEqual({ recentCount: 2, lastLogged: '2026-12-21 12:00' });
    expect(use.get('b')).toEqual({ recentCount: 0, lastLogged: '2026-10-22 09:00' });
  });

  it('ignores quick adds and entries dated after today', () => {
    expect(foodUse([entry(null, TODAY), entry('a', '2026-12-22')], TODAY).size).toBe(0);
  });
});

describe('speed', () => {
  it('searches 5,000 foods in well under 50 ms', () => {
    const nouns = ['Rohlík', 'Jogurt', 'Rýže', 'Kuřecí prsa', 'Šunka', 'Tvaroh', 'Mléko', 'Chléb', 'Sýr', 'Čočka'];
    const kinds = ['bílý', 'celozrnný', 'polotučný', 'sušený', 'čerstvý', 'vařený', 'pečený', 'light'];
    const foods = Array.from({ length: 5000 }, (_, i) =>
      food(`food-${String(i)}`, `${nouns[i % 10] ?? ''} ${kinds[i % 8] ?? ''} ${String(i)}`, {
        nameEn: `Synthetic item ${String(i)}`,
        brand: `Značka ${String(i % 50)}`,
      }),
    );
    const entries = Array.from({ length: 1000 }, (_, i) => entry(`food-${String((i * 7) % 5000)}`, TODAY));
    const index = buildFoodSearchIndex(foods);
    const use = foodUse(entries, TODAY);

    // 's' matches every food, the worst case; the median keeps a busy CI runner from failing it.
    for (const query of ['s', 'rohlik', 'mleko bily znacka', 'nothing']) {
      const times = Array.from({ length: 9 }, () => {
        const start = performance.now();
        searchFoods(index, query, use);
        return performance.now() - start;
      }).sort((a, b) => a - b);
      expect(times[4], query).toBeLessThan(50);
    }
    expect(searchFoods(index, 's', use)).toHaveLength(5000);
  });
});

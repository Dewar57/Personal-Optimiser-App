// Food library search (M3d plan §3; Q5: Czech names with an optional English
// name). In memory: the caller builds an index once per library change and
// searches it on every keystroke.
import { addDays } from '../../engines/calendar.ts';
import { isValidEan } from '../../engines/nutrition/foodMath.ts';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';

/** Days, today included, in which logged entries raise a food's rank (plan §3; a convention). */
export const FREQUENT_WINDOW_DAYS = 60;

/** Lower-case words without diacritics: "Rohlík tukový, 43 g" → rohlik, tukovy, 43, g. */
export function searchWords(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\p{M}'’]/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w !== '');
}

/** Digits of the shortest barcode; a shorter number is just text. */
const MIN_BARCODE_DIGITS = 8;

/**
 * The number in a search that is only digits and spaces and long enough for a
 * barcode, and whether it is one (design step 2, §3). Null for any other text.
 */
export function numberInSearch(query: string): { digits: string; isBarcode: boolean } | null {
  const digits = query.replace(/\s/g, '');
  if (!/^\d+$/.test(digits) || digits.length < MIN_BARCODE_DIGITS) return null;
  return { digits, isBarcode: isValidEan(digits) };
}

interface IndexedFood {
  food: Food;
  /** Words of the Czech name, the English name and the brand. */
  words: string[];
  /** Normalized names, for the exact match. */
  names: string[];
}

export type FoodSearchIndex = readonly IndexedFood[];

/** Archived foods are left out unless asked for (the library can show them). */
export function buildFoodSearchIndex(foods: readonly Food[], { includeArchived = false } = {}): FoodSearchIndex {
  return foods
    .filter((food) => includeArchived || !food.archived)
    .map((food) => {
      const name = searchWords(food.name);
      const nameEn = searchWords(food.nameEn ?? '');
      return {
        food,
        words: [...name, ...nameEn, ...searchWords(food.brand ?? '')],
        names: [name.join(' '), nameEn.join(' ')],
      };
    });
}

export interface FoodUse {
  /** Entries within `FREQUENT_WINDOW_DAYS`. */
  recentCount: number;
  /** Local date and time of the last entry, sortable as text; also when older than the window. */
  lastLogged: string;
}

/** How often and when each food was logged, by food id. Quick adds and entries dated after `today` do not count. */
export function foodUse(entries: readonly FoodEntry[], today: string): Map<string, FoodUse> {
  const from = addDays(today, 1 - FREQUENT_WINDOW_DAYS);
  const use = new Map<string, FoodUse>();
  for (const e of entries) {
    if (e.foodId === null || e.date > today) continue;
    const logged = `${e.date} ${e.time ?? ''}`;
    const prev = use.get(e.foodId);
    use.set(e.foodId, {
      recentCount: (prev?.recentCount ?? 0) + (e.date >= from ? 1 : 0),
      lastLogged: prev !== undefined && prev.lastLogged > logged ? prev.lastLogged : logged,
    });
  }
  return use;
}

const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Foods where every query word starts a word of the Czech name, the English
 * name or the brand. Ranked by exact name match, then times logged in the
 * last 60 days, then last logged; ties by name, so the order is stable.
 * A query without a letter or digit finds nothing.
 */
export function searchFoods(index: FoodSearchIndex, query: string, use: ReadonlyMap<string, FoodUse>): Food[] {
  const queryWords = searchWords(query);
  if (queryWords.length === 0) return [];
  const exact = queryWords.join(' ');

  return index
    .filter(({ words }) => queryWords.every((q) => words.some((w) => w.startsWith(q))))
    .map(({ food, names }) => ({
      food,
      name: names[0] ?? '',
      exact: names.includes(exact) ? 1 : 0,
      recentCount: use.get(food.id)?.recentCount ?? 0,
      lastLogged: use.get(food.id)?.lastLogged ?? '',
    }))
    .sort(
      (a, b) =>
        b.exact - a.exact ||
        b.recentCount - a.recentCount ||
        compareText(b.lastLogged, a.lastLogged) ||
        compareText(a.name, b.name) ||
        compareText(a.food.id, b.food.id),
    )
    .map((hit) => hit.food);
}

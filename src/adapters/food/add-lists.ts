// What the add screen offers before anything is typed (M3d plan §1
// `#/food/add`; Q41): recent foods, favourites and recipes. Archived foods are
// left out, as in search.
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { foodUse, type FoodUse } from './search.ts';

/** Most foods in the recent list (Q41; a convention). */
export const MAX_RECENT_FOODS = 10;

export interface AddLists {
  /** Last logged in this meal first, then filled up with foods from other meals. */
  recent: Food[];
  favourites: Food[];
  recipes: Food[];
}

export interface AddListsInput {
  foods: readonly Food[];
  entries: readonly FoodEntry[];
  /** Meal id the recents are for. */
  meal: string;
  /** The current local date where the user is. */
  today: string;
}

/** Food ids, the last logged first; ties by id, so the order is stable. */
const byRecency = (use: ReadonlyMap<string, FoodUse>): string[] =>
  [...use]
    .sort(([idA, a], [idB, b]) => {
      if (a.lastLogged !== b.lastLogged) return a.lastLogged > b.lastLogged ? -1 : 1;
      return idA < idB ? -1 : 1;
    })
    .map(([id]) => id);

export function buildAddLists({ foods, entries, meal, today }: AddListsInput): AddLists {
  const collator = new Intl.Collator('cs');
  const offered = foods.filter((f) => !f.archived).sort((a, b) => collator.compare(a.name, b.name));
  const byId = new Map(offered.map((f) => [f.id, f]));
  const inMeal = byRecency(
    foodUse(
      entries.filter((e) => e.meal === meal),
      today,
    ),
  );
  return {
    recent: [...new Set([...inMeal, ...byRecency(foodUse(entries, today))])]
      .flatMap((id) => byId.get(id) ?? [])
      .slice(0, MAX_RECENT_FOODS),
    favourites: offered.filter((f) => f.favourite),
    recipes: offered.filter((f) => f.kind === 'recipe'),
  };
}

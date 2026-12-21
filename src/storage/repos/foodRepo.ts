import type { PoeDb } from '../db.ts';
import { refreshEntry } from '../foodEntryUpdate.ts';
import { FOOD_SCHEMA_VERSION, FoodEntrySchema, FoodSchema, type Food } from '../schema/food.ts';
import { sameRecord } from '../sync/records.ts';
import { parseOrThrow, toIssues, ValidationError } from '../validation.ts';

/** What the food editor changes. The repository keeps the rest. */
export type FoodContent = Omit<
  Food,
  'favourite' | 'archived' | 'revision' | 'createdAt' | 'updatedAt' | 'schemaVersion'
>;

export interface SaveFoodOptions {
  /** The revision the edit started from; null for a new food. */
  basedOn: number | null;
  /** Also copy the food's values into the entries already logged with it (Q6). */
  updateEntries: boolean;
}

/** The food library. */
export interface FoodRepo {
  /** All foods and recipes, archived included. */
  all(): Promise<Food[]>;
  get(id: string): Promise<Food | undefined>;
  /**
   * Validates, then adds or changes a food. A change bumps `revision`, so
   * entries can tell that they were logged with older values; saving without a
   * change does not. Fails when the food was changed or deleted since
   * `basedOn` (sync can do that while the editor is open). All or nothing.
   */
  save(content: FoodContent, options: SaveFoodOptions): Promise<Food>;
  /** Not an edit of the food's values, so `revision` stays. */
  setFavourite(id: string, favourite: boolean): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;
  /** Deletes a food that no entry and no recipe uses; a used one can only be archived (plan §2). */
  delete(id: string): Promise<void>;
}

const KEPT_FIELDS: readonly string[] = ['favourite', 'archived', 'revision', 'createdAt', 'updatedAt', 'schemaVersion'];

const contentOf = (food: Food): Partial<Food> =>
  Object.fromEntries(Object.entries(food).filter(([key]) => !KEPT_FIELDS.includes(key)));

const count = (n: number, one: string, many: string): string => `${String(n)} ${n === 1 ? one : many}`;

export function createFoodRepo(db: PoeDb): FoodRepo {
  /** The current time, but never before `createdAt` (the clock may have been set back). */
  const stamp = (createdAt = ''): string => {
    const now = new Date(db.nowMs()).toISOString();
    return now > createdAt ? now : createdAt;
  };

  const mark = async (id: string, change: Partial<Pick<Food, 'favourite' | 'archived'>>): Promise<void> => {
    await db.transaction('rw', db.foods, async () => {
      const food = await db.foods.get(id);
      if (food === undefined) throw new ValidationError('Food', [{ path: 'id', message: `no food ${id}` }]);
      await db.foods.put({ ...food, ...change, updatedAt: stamp(food.createdAt) });
    });
  };

  return {
    all: () => db.foods.toArray(),
    get: (id) => db.foods.get(id),
    save: (content, { basedOn, updateEntries }) =>
      db.transaction('rw', db.foods, db.foodEntries, async () => {
        const what = `Food ${content.name}`;
        const stored = await db.foods.get(content.id);
        let food = stored;
        if (food === undefined || !sameRecord(contentOf(food), content)) {
          if ((stored?.revision ?? null) !== basedOn) {
            const happened = stored === undefined ? 'deleted' : 'changed';
            throw new ValidationError(what, [
              { path: '', message: `this food was ${happened} while you were editing it; open it again` },
            ]);
          }
          const updatedAt = stamp(stored?.createdAt);
          food = parseOrThrow(
            FoodSchema,
            {
              ...content,
              favourite: stored?.favourite ?? false,
              archived: stored?.archived ?? false,
              revision: (stored?.revision ?? 0) + 1,
              createdAt: stored?.createdAt ?? updatedAt,
              updatedAt,
              schemaVersion: FOOD_SCHEMA_VERSION,
            },
            what,
          );
          await db.foods.put(food);
        }
        if (updateEntries) {
          const current = food;
          const logged = await db.foodEntries.where('foodId').equals(food.id).toArray();
          const changed = logged.flatMap((entry) => {
            const next = refreshEntry(entry, current);
            if (next === null || sameRecord(entry, next)) return [];
            const checked = FoodEntrySchema.safeParse(next);
            if (checked.success) return [checked.data];
            // Named by day: the issue is in an entry, not in the food's own fields.
            const why = toIssues(checked.error).map((i) => `${i.path} ${i.message}`);
            throw new ValidationError(what, [
              { path: '', message: `the entry of ${entry.date} cannot take these values (${why.join('; ')})` },
            ]);
          });
          await db.foodEntries.bulkPut(changed);
        }
        return food;
      }),
    setFavourite: (id, favourite) => mark(id, { favourite }),
    setArchived: (id, archived) => mark(id, { archived }),
    delete: (id) =>
      db.transaction('rw', db.foods, db.foodEntries, async () => {
        const entries = await db.foodEntries.where('foodId').equals(id).count();
        const recipes = await db.foods.filter((f) => f.recipe?.ingredients.some((i) => i.foodId === id) ?? false).count();
        const users = [
          ...(entries > 0 ? [count(entries, 'log entry', 'log entries')] : []),
          ...(recipes > 0 ? [count(recipes, 'recipe', 'recipes')] : []),
        ];
        if (users.length > 0) {
          throw new ValidationError('Food', [{ path: '', message: `used by ${users.join(' and ')}; archive it instead` }]);
        }
        await db.foods.delete(id);
      }),
  };
}

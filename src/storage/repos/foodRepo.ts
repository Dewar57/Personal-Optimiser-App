import type { Transaction } from 'dexie';
import { equalEans } from '../../engines/nutrition/foodMath.ts';
import type { PoeDb } from '../db.ts';
import { refreshEntry } from '../foodEntryUpdate.ts';
import { isRawTotalComputed, recipesAfterChange, recipeValues, updatedAtFor, usesFood } from '../recipeUpdate.ts';
import { FOOD_SCHEMA_VERSION, FoodEntrySchema, FoodSchema, type DrinkDensity, type Food, type Recipe } from '../schema/food.ts';
import { writeAs } from '../sync/capture.ts';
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

/** What the recipe editor changes; the nutrients and the quality are computed (Q13). */
export interface RecipeContent extends Pick<Food, 'id' | 'name' | 'nameEn' | 'note' | 'servings'> {
  recipe: Recipe;
}

export interface SaveRecipeOptions {
  /** The recipe as it was when the edit started; null for a new one. */
  basedOn: Food | null;
  /** Also copy the recipe's values into the entries already logged with it (Q6). */
  updateEntries: boolean;
  /** Densities typed for ingredients that have none, by food id; stored on those foods (Q27, Q60). */
  densities: ReadonlyMap<string, DrinkDensity>;
}

/** The food library. */
export interface FoodRepo {
  /** All foods and recipes, archived included. */
  all(): Promise<Food[]>;
  get(id: string): Promise<Food | undefined>;
  /**
   * The foods with this barcode, the last changed first. Two devices can each
   * have added one (Q22). Archived ones only when there is no other (Q77).
   */
  findByBarcode(barcode: string): Promise<Food[]>;
  /**
   * Validates, then adds or changes a food. A change bumps `revision`, so
   * entries can tell that they were logged with older values; saving without a
   * change does not. Fails when the food was changed or deleted since
   * `basedOn` (sync can do that while the editor is open). Recipes that use the
   * food are recomputed (Q49), which is no edit of them: one made on another
   * device wins (Q62). Entries logged from them stay. All or nothing.
   */
  save(content: FoodContent, options: SaveFoodOptions): Promise<Food>;
  /**
   * Computes a recipe from its foods as stored now, then saves it like a food.
   * Ingredients are foods only (Q50). Fails when what the editor shows was
   * changed or deleted since `basedOn`, a weighed raw total included; new
   * values from a changed ingredient are no reason to fail. All or nothing.
   */
  saveRecipe(content: RecipeContent, options: SaveRecipeOptions): Promise<Food>;
  /** Not an edit of the food's values, so `revision` stays. */
  setFavourite(id: string, favourite: boolean): Promise<void>;
  setArchived(id: string, archived: boolean): Promise<void>;
  /** Deletes a food that no entry and no recipe uses; a used one can only be archived (plan §2). */
  delete(id: string): Promise<void>;
}

const KEPT_FIELDS: readonly string[] = ['favourite', 'archived', 'revision', 'createdAt', 'updatedAt', 'schemaVersion'];

const contentOf = (food: Food): FoodContent =>
  Object.fromEntries(Object.entries(food).filter(([key]) => !KEPT_FIELDS.includes(key))) as FoodContent;

/** What the recipe editor edits. A raw total that `library` gives is left out: it follows the foods. */
function editedPart({ id, name, nameEn, note, servings, recipe }: RecipeContent | Food, library: readonly Food[]): unknown {
  const weighed = recipe !== undefined && !isRawTotalComputed(recipe, library) && { rawTotalG: recipe.rawTotalG };
  return { id, name, nameEn, note, servings, ingredients: recipe?.ingredients, cookedYieldG: recipe?.cookedYieldG, ...weighed };
}

/** An error about the food as a whole, not one of its fields. */
const refusal = (what: string, message: string) => new ValidationError(what, [{ path: '', message }]);

const count = (n: number, one: string, many: string): string => `${String(n)} ${n === 1 ? one : many}`;

export function createFoodRepo(db: PoeDb): FoodRepo {
  const mark = async (id: string, change: Partial<Pick<Food, 'favourite' | 'archived'>>): Promise<void> => {
    await db.transaction('rw', db.foods, async () => {
      const food = await db.foods.get(id);
      if (food === undefined) throw new ValidationError('Food', [{ path: 'id', message: `no food ${id}` }]);
      await db.foods.put({ ...food, ...change, updatedAt: updatedAtFor(db, food.createdAt) });
    });
  };

  /** `save` inside the transaction `tx`. `exceptRecipe` is not recomputed: it is being saved itself. */
  const store = async (
    tx: Transaction,
    content: FoodContent,
    { basedOn, updateEntries }: SaveFoodOptions,
    exceptRecipe?: string,
  ): Promise<Food> => {
    const what = `Food ${content.name}`;
    const stored = await db.foods.get(content.id);
    let food = stored;
    if (food === undefined || !sameRecord(contentOf(food), content)) {
      if ((stored?.revision ?? null) !== basedOn) {
        const happened = stored === undefined ? 'deleted' : 'changed';
        throw refusal(what, `this food was ${happened} while you were editing it; open it again`);
      }
      const updatedAt = updatedAtFor(db, stored?.createdAt);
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
      const recipes = await recipesAfterChange(db, food, exceptRecipe);
      if (recipes.problem !== null) throw refusal(what, recipes.problem);
      await db.foods.put(food);
      await writeAs(tx, 'recompute', () => db.foods.bulkPut(recipes.changed));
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
        throw refusal(what, `the entry of ${entry.date} cannot take these values (${why.join('; ')})`);
      });
      await db.foodEntries.bulkPut(changed);
    }
    return food;
  };

  return {
    all: () => db.foods.toArray(),
    get: (id) => db.foods.get(id),
    findByBarcode: async (barcode) => {
      const foods = await db.foods.where('barcode').anyOf(equalEans(barcode)).toArray();
      const active = foods.filter((f) => !f.archived);
      return (active.length > 0 ? active : foods).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
    },
    // An async scope: Dexie keeps the transaction through nested awaits only in one.
    save: (content, options) => db.transaction('rw', db.foods, db.foodEntries, async (tx) => await store(tx, content, options)),
    saveRecipe: (content, { basedOn, updateEntries, densities }) =>
      db.transaction('rw', db.foods, db.foodEntries, async (tx) => {
        const what = `Recipe ${content.name}`;
        const stored = await db.foods.get(content.id);
        const versions = [content, ...(stored ? [stored] : []), ...(basedOn ? [basedOn] : [])];
        const usedIds = new Set(versions.flatMap((v) => v.recipe?.ingredients.map((i) => i.foodId) ?? []));
        const library = (await db.foods.bulkGet([...usedIds])).filter((f) => f !== undefined);
        const storedPart = stored === undefined ? null : editedPart(stored, library);
        const isAsOpened = sameRecord(storedPart, basedOn === null ? null : editedPart(basedOn, library));
        // Saved already: a double tap on Save.
        if (!isAsOpened && !sameRecord(storedPart, editedPart(content, library))) {
          throw refusal(what, `this recipe was ${stored === undefined ? 'deleted' : 'changed'} while you were editing it; discard your changes to go on`);
        }

        for (const [foodId, density] of densities) {
          const drink = await db.foods.get(foodId);
          // One that sync brought in meanwhile stays.
          if (drink?.basis !== '100ml' || drink.densityGPerMl != null) continue;
          const withDensity = { ...contentOf(drink), ...density };
          await store(tx, withDensity, { basedOn: drink.revision, updateEntries: false }, content.id);
        }

        const foods = (await db.foods.bulkGet(content.recipe.ingredients.map((i) => i.foodId))).filter((f) => f !== undefined);
        const nested = foods.find((f) => f.kind === 'recipe');
        if (nested !== undefined) throw refusal(what, `${nested.name} is a recipe; ingredients can only be foods`);
        const values = recipeValues(content.recipe, foods);
        if (!values.ok) {
          const { reason, foodIds } = values.failure;
          throw refusal(what, `its nutrients cannot be computed (${[reason, ...foodIds].join(' ')})`);
        }
        return store(
          tx,
          { ...content, kind: 'recipe', basis: '100g', source: 'recipe', ...values.fields },
          { basedOn: stored?.revision ?? null, updateEntries },
        );
      }),
    setFavourite: (id, favourite) => mark(id, { favourite }),
    setArchived: (id, archived) => mark(id, { archived }),
    delete: (id) =>
      db.transaction('rw', db.foods, db.foodEntries, async () => {
        const entries = await db.foodEntries.where('foodId').equals(id).count();
        const recipes = await db.foods.filter((f) => usesFood(f, id)).count();
        const users = [
          ...(entries > 0 ? [count(entries, 'log entry', 'log entries')] : []),
          ...(recipes > 0 ? [count(recipes, 'recipe', 'recipes')] : []),
        ];
        if (users.length > 0) {
          throw refusal('Food', `used by ${users.join(' and ')}; archive it instead`);
        }
        await db.foods.delete(id);
      }),
  };
}

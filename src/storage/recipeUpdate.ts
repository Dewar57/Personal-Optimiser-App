// Recipe values computed from the ingredients (M3d plan §3 and §11: Q13, Q26,
// Q27), and the recipes to recompute when one of their foods changes (Q49).
// The engine does the math; this turns its result into what a recipe stores.
import { recipeNutrients, type RecipeFoodInput, type RecipeResult } from '../engines/nutrition/foodMath.ts';
import type { PoeDb } from './db.ts';
import { FoodSchema, type Food, type Recipe } from './schema/food.ts';
import { sameRecord } from './sync/records.ts';
import { toIssues } from './validation.ts';

/**
 * Six decimals: hides floating-point noise, so that a recipe of lard alone is
 * not 902.0000000000001 kcal per 100 g, which the food schema would refuse.
 */
const withoutNoise = (value: number): number => Number(value.toFixed(6));

type Computed = Extract<RecipeResult, { quality: unknown }>;
export type RecipeFailure = Extract<RecipeResult, { reason: unknown }>;

export type RecipeValues =
  | { ok: true; fields: Pick<Food, 'nutrients' | 'quality'> & { recipe: Recipe }; unknownIn: Computed['unknownIn'] }
  | { ok: false; failure: RecipeFailure };

/**
 * The computed fields of a recipe. A stored `rawTotalG` counts as weighed: it
 * is used only when the ingredients do not give a raw total (Q27).
 */
export function recipeValues(recipe: Recipe, foods: readonly RecipeFoodInput[]): RecipeValues {
  const { ingredients, rawTotalG, cookedYieldG } = recipe;
  const result = recipeNutrients(ingredients, foods, cookedYieldG, rawTotalG ?? undefined);
  if (result.nutrients === null) return { ok: false, failure: result };
  const { kcal, proteinG, fatG, carbsG, fibreG, ...optional } = result.nutrients;
  const clean = (v: number | null): number | null => (v === null ? null : withoutNoise(v));
  return {
    ok: true,
    fields: {
      nutrients: {
        kcal: withoutNoise(kcal),
        proteinG: clean(proteinG),
        fatG: clean(fatG),
        carbsG: clean(carbsG),
        fibreG: clean(fibreG),
        // An optional nutrient that is not known is left out, as in the food editor.
        ...Object.fromEntries(
          Object.entries(optional).flatMap(([key, value]) => (value === null ? [] : [[key, withoutNoise(value)]])),
        ),
      },
      quality: result.quality,
      recipe: { ...recipe, rawTotalG: clean(result.rawTotalG) },
    },
    unknownIn: result.unknownIn,
  };
}

/** For values computed without a weighed raw total: the ingredients do not give one. */
export const needsRawTotal = (values: RecipeValues): boolean =>
  values.ok ? values.fields.recipe.rawTotalG === null : values.failure.reason === 'unknownRawWeight';

/** Whether the ingredients give the raw total, so that a stored one is not from the scale. */
export function isRawTotalComputed(recipe: Recipe, foods: readonly RecipeFoodInput[]): boolean {
  const values = recipeValues({ ...recipe, rawTotalG: null }, foods);
  return values.ok && values.fields.recipe.rawTotalG !== null;
}

/** The recipe's foods that are in the library. */
const ingredientFoods = async (db: PoeDb, recipe: Recipe): Promise<Food[]> =>
  (await db.foods.bulkGet(recipe.ingredients.map((i) => i.foodId))).filter((f) => f !== undefined);

/** Follow from the recipe's foods, or only tell its versions apart. */
const COMPUTED_FIELDS: readonly string[] = ['nutrients', 'quality', 'revision', 'updatedAt'];

/** What the owner entered in a recipe. A raw total that its foods give is left out (Q59). */
async function enteredPart(db: PoeDb, food: Food, recipe: Recipe): Promise<unknown> {
  const isComputed = isRawTotalComputed(recipe, await ingredientFoods(db, recipe));
  return {
    ...Object.fromEntries(Object.entries(food).filter(([key]) => !COMPUTED_FIELDS.includes(key))),
    recipe: isComputed ? { ...recipe, rawTotalG: null } : recipe,
  };
}

/**
 * Whether two versions of a recipe differ at most in what is computed from its
 * foods, so that dropping either one loses nothing that the owner entered (Q57).
 */
export async function differOnlyInValues(db: PoeDb, a: Food, b: Food): Promise<boolean> {
  if (a.recipe === undefined || b.recipe === undefined) return false;
  return sameRecord(await enteredPart(db, a, a.recipe), await enteredPart(db, b, b.recipe));
}

export const usesFood = (recipe: Food, foodId: string): boolean =>
  recipe.recipe?.ingredients.some((i) => i.foodId === foodId) ?? false;

/** The current time, but never before `createdAt` (the clock may have been set back). */
export function updatedAtFor(db: PoeDb, createdAt = ''): string {
  const now = new Date(db.nowMs()).toISOString();
  return now > createdAt ? now : createdAt;
}

type Recomputed = { ok: true; food: Food } | { ok: false; problem: string };

interface RecomputeOptions {
  /** Stands in for its stored version. */
  changed?: Food;
  /** The new revision is above this one too, for a version that replaces another. */
  aboveRevision?: number;
}

/**
 * `stored`, a recipe, with the values its foods give now, ready to store; the
 * same object when nothing changes. One that cannot be computed, such as one
 * with an ingredient gone from the library, stays as it is (Q20). Writes nothing.
 */
export async function recomputeRecipe(
  db: PoeDb,
  stored: Food,
  { changed, aboveRevision = 0 }: RecomputeOptions = {},
): Promise<Recomputed> {
  if (stored.recipe === undefined) return { ok: true, food: stored };
  // `changed` last: it stands in for its stored version.
  const foods = [...(await ingredientFoods(db, stored.recipe)), ...(changed === undefined ? [] : [changed])];
  const values = recipeValues(stored.recipe, foods);
  if (!values.ok) return { ok: true, food: stored };
  const next: Food = { ...stored, ...values.fields };
  if (sameRecord(stored, next)) return { ok: true, food: stored };
  const checked = FoodSchema.safeParse({
    ...next,
    revision: Math.max(stored.revision, aboveRevision) + 1,
    updatedAt: updatedAtFor(db, stored.createdAt),
  });
  if (checked.success) return { ok: true, food: checked.data };
  const why = toIssues(checked.error).map((i) => `${i.path} ${i.message}`);
  return { ok: false, problem: `the recipe ${stored.name} cannot take these values (${why.join('; ')})` };
}

export interface RecipeUpdates {
  /** The recipes whose values change, ready to store. */
  changed: Food[];
  /** Why a recipe cannot take its new values, or null. */
  problem: string | null;
}

/**
 * The recipes that use `food`, computed again with the values `food` has now
 * (Q49). Writes nothing. A recipe that cannot be computed is left as it is.
 */
export async function recipesAfterChange(db: PoeDb, food: Food, exceptId?: string): Promise<RecipeUpdates> {
  const recipes = await db.foods.filter((f) => f.id !== exceptId && usesFood(f, food.id)).toArray();
  const changed: Food[] = [];
  for (const stored of recipes) {
    const result = await recomputeRecipe(db, stored, { changed: food });
    if (!result.ok) return { changed: [], problem: result.problem };
    if (result.food !== stored) changed.push(result.food);
  }
  return { changed, problem: null };
}

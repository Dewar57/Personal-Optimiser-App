// The recipe editor's form and the recipe it makes (M3d plan §1
// `#/food/recipe`; Q13, Q26, Q27, Q50, Q52 and
// Q58–Q60 in §11). The nutrients are the nutrition engine's; the food schema has the bounds.
import type { RecipeFoodInput } from '../../engines/nutrition/foodMath.ts';
import type { RecipeContent } from '../../storage/repos/foodRepo.ts';
import { needsRawTotal, recipeValues, type RecipeFailure, type RecipeValues } from '../../storage/recipeUpdate.ts';
import {
  DENSITY_BOUNDS_G_PER_ML,
  MAX_AMOUNT,
  type DensityQuality,
  type DrinkDensity,
  type Food,
  type Recipe,
} from '../../storage/schema/food.ts';
import { BASIS_UNIT, type AmountUnit } from '../../types/food.ts';
import { parseDecimal } from '../log/parseNumber.ts';
import { parseAmount } from './amountModel.ts';
import { parseServings, recipesToUpdate, type ServingRow } from './foodEditorModel.ts';

export interface IngredientRow {
  foodId: string;
  amount: string;
  /** Null until picked: the food's own unit. */
  unit: AmountUnit | null;
}

export type FoodsById = ReadonlyMap<string, Food>;

/** Everything as typed. */
export interface RecipeForm {
  name: string;
  nameEn: string;
  ingredients: IngredientRow[];
  /** g/ml typed for drinks that have no density, by food id (Q27). */
  densities: Record<string, string>;
  /** How each typed density was found, once picked (Q60). */
  densityQualities: Partial<Record<string, DensityQuality>>;
  /** Used only when the ingredients do not give a raw total (Q27). */
  rawTotal: string;
  cookedYield: string;
  servings: ServingRow[];
  note: string;
}

/** An unsaved recipe, kept while Kuba adds a missing food (Q53). */
export interface RecipeDraft {
  /** The recipe as it was when the edit started; null for a new one. */
  base: Food | null;
  /** One id per draft, so a double tap on Save makes one recipe. */
  id: string;
  form: RecipeForm;
  updateEntries: boolean;
}

const EMPTY_FORM: RecipeForm = {
  name: '',
  nameEn: '',
  ingredients: [],
  densities: {},
  densityQualities: {},
  rawTotal: '',
  cookedYield: '',
  servings: [],
  note: '',
};

const text = (value: number | null | undefined): string => (value == null ? '' : String(value));

function recipeForm(recipe: Food, foods: FoodsById): RecipeForm {
  // A raw total that was computed is not prefilled: with another ingredient it would be wrong.
  const wasWeighed =
    recipe.recipe !== undefined && needsRawTotal(recipeValues({ ...recipe.recipe, rawTotalG: null }, [...foods.values()]));
  return {
    name: recipe.name,
    nameEn: recipe.nameEn ?? '',
    ingredients: (recipe.recipe?.ingredients ?? []).map((i) => ({ ...i, amount: String(i.amount) })),
    densities: {},
    densityQualities: {},
    rawTotal: wasWeighed ? text(recipe.recipe?.rawTotalG) : '',
    cookedYield: text(recipe.recipe?.cookedYieldG),
    servings: recipe.servings.map((s) => ({ label: s.label, amount: String(s.amount) })),
    note: recipe.note ?? '',
  };
}

export const newRecipeDraft = (id: string): RecipeDraft => ({ base: null, id, form: EMPTY_FORM, updateEntries: false });

export const recipeDraftOf = (recipe: Food, foods: FoodsById): RecipeDraft => ({
  base: recipe,
  id: recipe.id,
  form: recipeForm(recipe, foods),
  updateEntries: false,
});

/** Other ingredients or amounts: a raw total typed for the old ones is cleared (Q58). */
export const withIngredients = (form: RecipeForm, ingredients: IngredientRow[]): RecipeForm => ({
  ...form,
  ingredients,
  rawTotal: '',
});

/** The draft with one more ingredient, its amount still empty. */
export function withIngredient(draft: RecipeDraft, foodId: string): RecipeDraft {
  const { form } = draft;
  return { ...draft, form: withIngredients(form, [...form.ingredients, { foodId, amount: '', unit: null }]) };
}

/** The unit of an ingredient's amount; null when its food is gone and no unit was picked. */
export function ingredientUnit(row: IngredientRow, foods: FoodsById): AmountUnit | null {
  const food = foods.get(row.foodId);
  return row.unit ?? (food ? BASIS_UNIT[food.basis] : null);
}

/** A drink without a density: the recipe asks for it, and never takes 1 g/ml (Q27). */
export const lacksDensity = (food: Food): boolean => food.basis === '100ml' && food.densityGPerMl == null;

/** null: nothing entered. */
function parseDensity(typed: string | undefined): number | null | 'invalid' {
  const value = parseDecimal(typed ?? '');
  const { min, max } = DENSITY_BOUNDS_G_PER_ML;
  return typeof value === 'number' && (value < min || value > max) ? 'invalid' : value;
}

const parseWeight = (typed: string): number | null | 'invalid' => {
  const value = parseDecimal(typed);
  return value === 0 ? 'invalid' : value;
};

interface Parsed {
  recipe: Recipe;
  densities: Map<string, DrinkDensity>;
  /** Names of the drinks whose density has no quality yet; it counts as `assumed` until picked. */
  unpicked: string[];
  values: RecipeValues;
  /** The ingredients do not give a raw total, so its field shows. */
  asksRawTotal: boolean;
}

/** Ingredients and weights as entered, and what the engine makes of them; what is not valid goes to `errors`. */
function parseRecipe(form: RecipeForm, foods: FoodsById, errors: string[]): Parsed {
  const densities = new Map<string, DrinkDensity>();
  const unpicked = new Set<string>();
  const ingredients = form.ingredients.map((row) => {
    const { foodId } = row;
    const food = foods.get(foodId);
    const amount = parseAmount(row.amount);
    const unit = ingredientUnit(row, foods);
    if (food !== undefined && amount === null) {
      errors.push(`${food.name}: enter an amount above 0 and up to ${String(MAX_AMOUNT)} ${unit ?? 'g'}.`);
    }
    if (food !== undefined && lacksDensity(food)) {
      const density = parseDensity(form.densities[foodId]);
      if (density === 'invalid') {
        const { min, max } = DENSITY_BOUNDS_G_PER_ML;
        errors.push(`${food.name}: enter a density from ${String(min)} to ${String(max)} g/ml, or leave it empty.`);
      } else if (density !== null) {
        const picked = form.densityQualities[foodId];
        densities.set(foodId, { densityGPerMl: density, densityQuality: picked ?? 'assumed' });
        if (picked === undefined) unpicked.add(food.name);
      }
    }
    // A missing food needs no amount: it has to go anyway.
    return { foodId, amount: amount ?? 0, unit: unit ?? 'g' };
  });

  const cookedYieldG = parseWeight(form.cookedYield);
  if (cookedYieldG === 'invalid') errors.push('Cooked weight: enter a number above 0, or leave it empty.');
  const recipeOf = (rawTotalG: number | null): Recipe => ({
    ingredients,
    rawTotalG,
    ...(typeof cookedYieldG === 'number' && { cookedYieldG }),
  });
  const inputs: RecipeFoodInput[] = [...foods.values()].map((f) => ({ ...f, ...densities.get(f.id) }));

  // The typed raw total counts, and is checked, only where its field shows.
  let recipe = recipeOf(null);
  let values = recipeValues(recipe, inputs);
  const asksRawTotal = needsRawTotal(values);
  if (asksRawTotal) {
    const rawTotalG = parseWeight(form.rawTotal);
    if (rawTotalG === 'invalid') errors.push('Raw total weight: enter a number above 0, or leave it empty.');
    else if (rawTotalG !== null) {
      recipe = recipeOf(rawTotalG);
      values = recipeValues(recipe, inputs);
    }
  }
  return { recipe, densities, unpicked: [...unpicked], values, asksRawTotal };
}

/** Why there are no nutrients yet, and what to enter. */
function failureText({ reason, foodIds }: RecipeFailure, foods: FoodsById): string[] {
  const names = foodIds.map((id) => foods.get(id)?.name ?? id);
  switch (reason) {
    case 'noIngredients':
      return ['Ingredients: add at least one food.'];
    case 'missingFood':
      return ['An ingredient is no longer in the library. Remove it, and add another food for it.'];
    case 'unknownDensity':
      return foodIds.map((id) => {
        const food = foods.get(id);
        const name = food?.name ?? id;
        return food?.basis === '100g'
          ? `${name}: its values are per 100 g, so enter the amount in g.`
          : `${name}: enter its density, or the amount in ml.`;
      });
    case 'unknownRawWeight':
      return [
        `The weight of ${names.join(', ')} is not known. Enter the cooked weight, the raw total weight, or the density.`,
      ];
    case 'rawTotalTooLow':
      return ['Raw total weight: it is below the weight of the ingredients that is known. Weigh again, or correct an amount.'];
    case 'noWeight':
      return ['The recipe has no weight yet. Enter the amounts.'];
  }
}

export interface RecipePreview {
  /** Per 100 g of the cooked dish; null until it can be computed. */
  values: Extract<RecipeValues, { ok: true }> | null;
  /** What is still needed for the numbers; empty while amounts are being typed. */
  needs: string[];
  /** The ingredients do not give a raw total: show its field. */
  asksRawTotal: boolean;
}

/** The live numbers of the form. */
export function recipePreview(form: RecipeForm, foods: FoodsById): RecipePreview {
  const errors: string[] = [];
  const { values, asksRawTotal } = parseRecipe(form, foods, errors);
  if (values.ok) return { values: errors.length > 0 ? null : values, needs: [], asksRawTotal };
  const isStarted = form.ingredients.length > 0 && errors.length === 0;
  const isMissing = values.failure.reason === 'missingFood';
  return { values: null, needs: isStarted || isMissing ? failureText(values.failure, foods) : [], asksRawTotal };
}

/** The other recipes that the densities typed here recompute, and the names of those they cannot (Q59). */
export function recipesOfDensities({ id, form }: RecipeDraft, foods: FoodsById): { updatable: number; kept: string[] } {
  const drinks = [...parseRecipe(form, foods, []).densities].flatMap(([foodId, density]) => {
    const drink = foods.get(foodId);
    return drink === undefined ? [] : [{ ...drink, ...density }];
  });
  return recipesToUpdate([...foods.values()].filter((f) => f.id !== id), drinks);
}

export type RecipeFormResult =
  | { ok: true; content: RecipeContent; densities: Map<string, DrinkDensity> }
  | { ok: false; errors: string[] };

/** The recipe as entered; bounds are checked when it is saved. */
export function buildRecipe(id: string, form: RecipeForm, foods: FoodsById): RecipeFormResult {
  const errors: string[] = [];
  const name = form.name.trim();
  const nameEn = form.nameEn.trim();
  const note = form.note.trim();
  if (name === '') errors.push('Name: enter a name.');
  const { recipe, densities, unpicked, values } = parseRecipe(form, foods, errors);
  errors.push(...unpicked.map((drink) => `${drink}: pick whether the density is weighed or an estimate.`));
  const servings = parseServings(form.servings, 'g', errors);
  // With an amount missing, the engine's reason would only repeat it.
  if (!values.ok && (errors.length === 0 || values.failure.reason !== 'noWeight')) {
    errors.push(...failureText(values.failure, foods));
  }
  if (errors.length > 0 || !values.ok) return { ok: false, errors };
  return {
    ok: true,
    content: { id, name, ...(nameEn !== '' && { nameEn }), ...(note !== '' && { note }), servings, recipe },
    densities,
  };
}

// The one-time change of USDA starter foods already in a library (Dexie v11,
// M3d commit 11b, Q80, Q81): USDA's stated 0 mg of caffeine, which the first set
// left out, and three clearer names. Part of a released migration: never edit
// the code, not even when the starter set changes again.
//
// Sync sees no edit. Every device makes the same change by itself, and a copy
// that still comes from the server, a conflict or a backup gets it when it is
// read. So a food keeps its stamp, revision and `updatedAt`, nothing is sent,
// and no change made on another device can lose to it.
//
// One exception (Q87, accepted): a food whose values the owner changed is
// renamed only in the library and in an older backup, not when a copy of it is
// read from the server or a conflict. So devices can keep different names for
// powdered sugar, pepper and nutmeg, until one is renamed by hand.
import { recipeValues } from '../recipeUpdate.ts';
import { FoodSchema, type Food } from '../schema/food.ts';

/** FDC ids of the foods for which USDA states 0 mg. */
const STATED_ZERO = new Set(
  `
  167702 167746 167755 167758 167762 167765 167812 167843 167844 167853 168147 168153 168155 168162 168165
  168211 168224 168225 168230 168233 168249 168250 168259 168277 168286 168298 168322 168372 168389 168390
  168409 168421 168424 168429 168448 168451 168462 168463 168482 168483 168484 168567 168580 168607 168626
  168833 168871 168872 168877 168878 168885 168893 168910 168914 168917 168936 169094 169096 169097 169105
  169118 169124 169134 169141 169145 169146 169178 169190 169192 169214 169228 169230 169231 169246 169247
  169248 169251 169252 169276 169279 169291 169292 169295 169385 169387 169414 169451 169480 169640 169655
  169656 169697 169698 169700 169703 169704 169707 169708 169722 169731 169732 169736 169737 169742 169910
  169911 169914 169928 169941 169949 169961 169967 169971 169975 169976 169977 169979 169986 169988 169994
  169997 169998 169999 170000 170005 170026 170093 170106 170108 170150 170169 170170 170178 170182 170184
  170187 170189 170190 170208 170284 170285 170287 170379 170383 170388 170390 170392 170393 170394 170397
  170400 170416 170417 170419 170420 170427 170438 170440 170457 170459 170501 170556 170562 170567 170569
  170581 170591 170612 170633 170686 170687 170688 170848 170851 170918 170923 170924 170926 170928 170931
  170938 171016 171025 171030 171060 171061 171077 171090 171091 171098 171116 171117 171200 171287 171315
  171317 171320 171321 171325 171326 171328 171329 171330 171401 171412 171413 171447 171450 171477 171496
  171505 171506 171534 171688 171691 171697 171705 171711 171719 171722 171726 171760 171765 171790 171794
  171799 171952 171955 171956 171971 172006 172183 172184 172191 172231 172336 172373 172378 172385 172388
  172390 172408 172409 172412 172420 172421 172428 172429 172430 172442 172448 172470 173021 173033 173420
  173424 173435 173468 173612 173617 173625 173627 173630 173680 173681 173687 173708 173709 173717 173718
  173734 173735 173744 173756 173757 173806 173821 173855 173904 173905 173941 173944 173946 173954 173964
  173998 174004 174007 174028 174030 174036 174183 174200 174210 174216 174223 174270 174271 174288 174289
  174346 174370 174665 174683 174760 175116 175119 175130 175139 175159 175167 175168 175176 175177 175194
  175202 175203 175268 175290 175298
`
    .trim()
    .split(/\s+/)
    .map((fdcId) => `fdc-${fdcId}`),
);

const NEW_NAMES: ReadonlyMap<string, { from: string; to: string }> = new Map([
  ['fdc-169656', { from: 'Cukr moučka', to: 'Cukr moučkový (moučka)' }],
  ['fdc-170931', { from: 'Pepř černý', to: 'Pepř černý mletý' }],
  ['fdc-171326', { from: 'Muškátový oříšek mletý', to: 'Muškátový oříšek (ořech) mletý' }],
]);

/**
 * Still as an app before v11 wrote it, with USDA's values: changed values have
 * another source (Q46), and since v11 these foods always have a caffeine value.
 */
const isBeforeV11 = (food: Food): boolean =>
  food.source === 'fdc' && food.nutrients.caffeineMg === undefined && STATED_ZERO.has(food.id);

const renamed = (food: Food): Food => {
  const name = NEW_NAMES.get(food.id);
  return name?.from === food.name ? { ...food, name: name.to } : food;
};

/**
 * A food from the server or a conflict, brought up to v11; the same object when
 * there is nothing to do. A name is changed only in a record from before v11:
 * in a later one the old name is the owner's choice.
 */
export function upgradeStarterFood(food: Food): Food {
  if (!isBeforeV11(food)) return food;
  return { ...renamed(food), nutrients: { ...food.nutrients, caffeineMg: 0 } };
}

/** A recipe with the caffeine its foods now give. Only that value: the rest is not this step's to correct. */
function withCaffeine(recipe: Food, foods: readonly Food[]): Food {
  if (recipe.recipe === undefined) return recipe;
  const values = recipeValues(recipe.recipe, foods);
  const caffeineMg = values.ok ? values.fields.nutrients.caffeineMg : undefined;
  if (caffeineMg === undefined || caffeineMg === recipe.nutrients.caffeineMg) return recipe;
  const next = FoodSchema.safeParse({ ...recipe, nutrients: { ...recipe.nutrients, caffeineMg } });
  return next.success ? next.data : recipe;
}

/**
 * A whole library from before v11, brought up to it: the starter foods, also
 * the names of those whose values the owner changed, and the recipes made with
 * them. Foods without a change stay the same objects.
 */
export function upgradeLibrary(library: readonly Food[]): Food[] {
  const foods = library.map((food) => renamed(upgradeStarterFood(food)));
  const filled = new Set(library.filter(isBeforeV11).map((f) => f.id));
  const byId = new Map(foods.map((f) => [f.id, f]));
  return foods.map((food) => {
    const ingredients = food.recipe?.ingredients ?? [];
    if (!ingredients.some((i) => filled.has(i.foodId))) return food;
    return withCaffeine(food, ingredients.flatMap((i) => byId.get(i.foodId) ?? []));
  });
}

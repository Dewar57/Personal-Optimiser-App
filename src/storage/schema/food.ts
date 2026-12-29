// Food log models (M3d, spec D25 and D32, plan `docs/plans/2026-12-18-m3d.md`
// §2 and §5; Kuba's answers Q12–Q15 in §11). Every number has bounds and a
// unit; a missing nutrient stays `null` (AGENTS rule 3). Quality by source and
// by portion are app conventions (`docs/evidence/nutrition.md`, Conventions:
// food log).
import { z } from 'zod';
import { isValidEan } from '../../engines/nutrition/foodMath.ts';
import { AMOUNT_UNITS, BASIS_UNIT, NUTRIENT_BASES } from '../../types/food.ts';
import { lowerQuality, QUALITY_RANK, type DataQuality } from '../../types/quality.ts';
import { boundedNumber, IsoDateSchema, LocalTimeSchema, TimeZoneSchema } from './primitives.ts';
import { DataQualitySchema } from './reading.ts';
import { RecordIdSchema } from './strength.ts';

/**
 * A food that the app adds itself, of the USDA starter set or a generic drink:
 * its id is fixed, the same on every device (M3d plan §2, M3g plan §4.2).
 */
export const isStarterFoodId = (id: string): boolean => /^(fdc-\d+|drink-[a-z0-9-]+)$/.test(id);

export const FOOD_SCHEMA_VERSION = 1;
export const FOOD_ENTRY_SCHEMA_VERSION = 1;
export const FOOD_DAY_SCHEMA_VERSION = 1;
export const FOOD_SETTINGS_SCHEMA_VERSION = 1;

/** Where a food's values come from (plan §5). `recipe`: computed from ingredients (Q13). */
export const FOOD_SOURCES = ['label', 'own', 'fdc', 'ndb', 'off', 'recipe'] as const;
export type FoodSource = (typeof FOOD_SOURCES)[number];
export const FoodSourceSchema = z.enum(FOOD_SOURCES);

/** Highest quality a food from each source can have (plan §5; conventions). */
export const FOOD_SOURCE_QUALITY: Readonly<Record<FoodSource, readonly DataQuality[]>> = {
  label: ['measured'],
  own: ['assumed'],
  fdc: ['estimated'],
  ndb: ['estimated'],
  /** `assumed` until ticked "checked against the label", then `measured`. */
  off: ['assumed', 'measured'],
  /** Computed: the weakest ingredient, capped at `estimated` (Q13). */
  recipe: ['assumed', 'estimated'],
};

/** How the amount of an entry was known (plan §5). */
export const PORTIONS = ['weighed', 'serving', 'guess'] as const;
export type Portion = (typeof PORTIONS)[number];

/** Quality cap of a portion: `weighed` keeps the food's quality (plan §5; convention). */
export const PORTION_QUALITY_CAP: Readonly<Record<Portion, DataQuality>> = {
  weighed: 'measured',
  serving: 'estimated',
  guess: 'assumed',
};

const atMost = (quality: DataQuality, cap: DataQuality): boolean => QUALITY_RANK[quality] <= QUALITY_RANK[cap];

/** Highest quality per source, as one value. */
const sourceCap = (source: FoodSource): DataQuality =>
  FOOD_SOURCE_QUALITY[source].reduce((best, q) => (QUALITY_RANK[q] > QUALITY_RANK[best] ? q : best), 'assumed');

// ---- Barcode -------------------------------------------------------------------

export const BarcodeSchema = z
  .string()
  .regex(/^(\d{8}|\d{12}|\d{13})$/, { error: 'expected 8, 12 or 13 digits', abort: true })
  .refine(isValidEan, 'check digit does not match');

// ---- Nutrients -------------------------------------------------------------------

export const AmountUnitSchema = z.enum(AMOUNT_UNITS);

/** Validation slack for label rounding: a subset (sugars, saturates) may exceed its total by this much. A convention, not a cited figure. */
export const ROUNDING_SLACK_G = 1;

/** Grams per 100 g or 100 ml; `null` means not known (rule 3). */
const per100 = boundedNumber(0, 100, 'g per 100').nullable();

/** Caffeine, mg per 100 g or 100 ml. The cap (10 % by weight) is a typo guard above dry instant coffee, not a cited figure. */
const caffeinePer100 = boundedNumber(0, 10_000, 'mg per 100').nullable();
/** The same cap per gram of leaf. */
const caffeinePerG = boundedNumber(0, 100, 'mg per g');

/**
 * Nutrients per 100 g, or per 100 ml for a `100ml` food. Only kcal is
 * required; a missing macro stays `null` (Q12). Optional fields may be absent,
 * which means not known, like `null`; 0 is a stated zero.
 */
export const NutrientsSchema = z.strictObject({
  /** The most is USDA's value for lard, pure fat (Q71): a typo guard, not a cited figure. */
  kcal: boundedNumber(0, 902, 'kcal per 100'),
  proteinG: per100,
  fatG: per100,
  carbsG: per100,
  fibreG: per100,
  sugarsG: per100.optional(),
  saturatedFatG: per100.optional(),
  saltG: per100.optional(),
  /** Caffeine and ethanol, so drinks can feed the caffeine model and the day's alcohol (D33). */
  caffeineMg: caffeinePer100.optional(),
  alcoholG: per100.optional(),
});

export type Nutrients = z.infer<typeof NutrientsSchema>;

// ---- Food ----------------------------------------------------------------------

/** Largest amount of one entry, serving or ingredient, g or ml (a typo guard). */
export const MAX_AMOUNT = 5000;

/** An amount in grams or millilitres. */
const amount = boundedNumber(0, MAX_AMOUNT, 'g or ml').refine((v) => v > 0, 'must be more than 0');

export const ServingSchema = z.strictObject({
  label: z.string().trim().min(1).max(40),
  /** In the food's unit (`BASIS_UNIT[basis]`). */
  amount,
  unit: AmountUnitSchema,
});
export type Serving = z.infer<typeof ServingSchema>;

export const SourceRefSchema = z.strictObject({
  fdcId: z.number().int().min(1).optional(),
  ndbCode: z.string().trim().min(1).max(32).optional(),
  ndbVersion: z.string().trim().min(1).max(32).optional(),
  offCode: z.string().regex(/^\d{8,14}$/).optional(),
  retrievedOn: IsoDateSchema.optional(),
});

/** Product facts from Open Food Facts, as listed there (Q10; plan §6). */
export const FoodFactsSchema = z.strictObject({
  ingredientsText: z.string().max(10000).nullable(),
  allergens: z.array(z.string().min(1).max(100)).max(50),
  traces: z.array(z.string().min(1).max(100)).max(50),
  source: z.literal('off'),
  retrievedOn: IsoDateSchema,
});

export const RecipeIngredientSchema = z.strictObject({
  foodId: RecordIdSchema,
  amount,
  unit: AmountUnitSchema,
});

const dishG = boundedNumber(0, 50000, 'g').refine((v) => v > 0, 'must be more than 0');

export const RecipeSchema = z
  .strictObject({
    ingredients: z.array(RecipeIngredientSchema).min(1, 'a recipe needs an ingredient').max(100),
    /** Raw weight of all ingredients, g; `null` = not known: a drink in ml without a density (Q27, Q52). */
    rawTotalG: dishG.nullable(),
    /** Weight of the cooked dish, g; absent means the raw total (plan §3). */
    cookedYieldG: dishG.optional(),
  })
  .refine((r) => r.rawTotalG !== null || r.cookedYieldG !== undefined, {
    error: 'needs the raw total or the cooked weight',
    path: ['rawTotalG'],
  });
export type Recipe = z.infer<typeof RecipeSchema>;

const nonEmpty = (max: number) => z.string().trim().min(1).max(max);

/** Bounds of a food's density, g/ml (a typo guard, not a cited figure). */
export const DENSITY_BOUNDS_G_PER_ML = { min: 0.3, max: 2.5 } as const;

/** How a typed density was found: weighed (`measured`) or an estimate (`assumed`) (Q60). */
export const DENSITY_QUALITIES = ['measured', 'assumed'] as const satisfies readonly DataQuality[];
export type DensityQuality = (typeof DENSITY_QUALITIES)[number];

/** A density with its quality, as a drink stores them. */
export interface DrinkDensity {
  densityGPerMl: number;
  densityQuality: DensityQuality;
}

export const FoodSchema = z
  .strictObject({
    id: RecordIdSchema,
    kind: z.enum(['food', 'recipe']),
    /** Czech name (Q5). */
    name: nonEmpty(120),
    /** Optional English name, searched too (Q5). */
    nameEn: nonEmpty(120).optional(),
    brand: nonEmpty(80).optional(),
    barcode: BarcodeSchema.optional(),
    basis: z.enum(NUTRIENT_BASES),
    nutrients: NutrientsSchema,
    /**
     * Caffeine that a gram of dry leaf gives into the drink, for yerba mate
     * (D36): the leaf is weighed into the gourd and not eaten. A food has this
     * or `nutrients.caffeineMg`, never both.
     */
    caffeineMgPerG: caffeinePerG.optional(),
    /** g/ml, for a `100ml` food used by weight (e.g. in a recipe); `null` = not known (Q14). */
    densityGPerMl: boundedNumber(DENSITY_BOUNDS_G_PER_ML.min, DENSITY_BOUNDS_G_PER_ML.max, 'g/ml').nullable().optional(),
    /** Quality of the density alone (Q60); absent on one stored before v9, which counts as `assumed`. */
    densityQuality: z.enum(DENSITY_QUALITIES).optional(),
    servings: z.array(ServingSchema).max(20),
    source: FoodSourceSchema,
    quality: DataQualitySchema,
    sourceRef: SourceRefSchema.optional(),
    /** 0–1, from NutriDatabáze; nutrient values are per edible part. */
    ediblePortion: boundedNumber(0, 1, '').refine((v) => v > 0, 'must be more than 0').nullable().optional(),
    facts: FoodFactsSchema.optional(),
    /** Kuba's own words, e.g. where an estimate comes from (Q45). */
    note: nonEmpty(500).optional(),
    recipe: RecipeSchema.optional(),
    favourite: z.boolean(),
    archived: z.boolean(),
    /** Bumped on every edit; entries keep the revision they copied (Q6). */
    revision: z.number().int().min(1),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    schemaVersion: z.literal(FOOD_SCHEMA_VERSION),
  })
  .superRefine((f, ctx) => {
    const issue = (message: string, ...path: string[]): void => {
      ctx.addIssue({ code: 'custom', message, path });
    };

    if (!FOOD_SOURCE_QUALITY[f.source].includes(f.quality)) {
      issue(`a ${f.source} food cannot be ${f.quality}`, 'quality');
    }

    const isRecipe = f.kind === 'recipe';
    if (isRecipe !== (f.source === 'recipe')) issue('a recipe, and only a recipe, has source recipe', 'source');
    if (isRecipe !== (f.recipe !== undefined)) issue('a recipe, and only a recipe, has ingredients', 'recipe');
    if (isRecipe) {
      if (f.basis !== '100g') issue('a recipe is per 100 g of the cooked dish', 'basis');
      if (f.barcode !== undefined) issue('a recipe has no barcode', 'barcode');
      if (f.facts !== undefined) issue('a recipe has no product facts', 'facts');
      if (f.recipe?.ingredients.some((i) => i.foodId === f.id)) issue('a recipe cannot contain itself', 'recipe');
    }

    const unit = BASIS_UNIT[f.basis];
    if (f.servings.some((s) => s.unit !== unit)) issue(`servings must be in ${unit}`, 'servings');
    const labels = f.servings.map((s) => s.label.toLocaleLowerCase('cs'));
    if (new Set(labels).size !== labels.length) issue('serving listed twice', 'servings');
    if (f.basis === '100g' && f.densityGPerMl != null) issue('density is only for foods per 100 ml', 'densityGPerMl');
    if (f.caffeineMgPerG !== undefined) {
      if (isRecipe) issue('a recipe is not a dry leaf', 'caffeineMgPerG');
      if (f.basis !== '100g') issue('caffeine per g of leaf is only for foods per 100 g', 'caffeineMgPerG');
      if (f.nutrients.caffeineMg != null) issue('caffeine is either per g of leaf or per 100 g', 'caffeineMgPerG');
    }
    if (f.densityQuality !== undefined && f.densityGPerMl == null) issue('there is no density it could belong to', 'densityQuality');

    const n = f.nutrients;
    // Not for a recipe: its values are computed from foods that passed this, and
    // water lost in cooking concentrates their label rounding past the slack.
    if (!isRecipe) {
      if (n.sugarsG != null && n.carbsG !== null && n.sugarsG > n.carbsG + ROUNDING_SLACK_G) {
        issue('sugars exceed carbohydrate', 'nutrients', 'sugarsG');
      }
      if (n.saturatedFatG != null && n.fatG !== null && n.saturatedFatG > n.fatG + ROUNDING_SLACK_G) {
        issue('saturated fat exceeds fat', 'nutrients', 'saturatedFatG');
      }
    }
    const sumG = [n.proteinG, n.fatG, n.carbsG, n.fibreG, n.alcoholG].reduce<number>((s, v) => s + (v ?? 0), 0);
    if (f.basis === '100g' && sumG > 100 + 2 * ROUNDING_SLACK_G) {
      issue('protein, fat, carbohydrate, fibre and alcohol exceed 100 g per 100 g', 'nutrients');
    }

    const ref = f.sourceRef;
    if (f.source === 'fdc' && ref?.fdcId === undefined) issue('an FDC food needs its FDC id', 'sourceRef');
    if (f.source === 'ndb' && (ref?.ndbCode === undefined || ref.ndbVersion === undefined)) {
      issue('a NutriDatabáze food needs its code and version', 'sourceRef');
    }
    if (f.source === 'off' && (ref?.offCode === undefined || ref.retrievedOn === undefined)) {
      issue('an Open Food Facts food needs its code and retrieval date', 'sourceRef');
    }
    if (f.updatedAt < f.createdAt) issue('updated before it was created', 'updatedAt');
  });

export type Food = z.infer<typeof FoodSchema>;

// ---- Food entry ----------------------------------------------------------------

/** Meal ids name a meal in the food settings. */
export const MealIdSchema = z.string().regex(/^[a-z0-9-]{1,32}$/, 'expected a lowercase meal id');

const entryG = boundedNumber(0, 1000, 'g').nullable();

/** Most caffeine in one entry, mg: the same upper bound as a caffeine dose in the daily log. */
export const MAX_ENTRY_CAFFEINE_MG = 1000;

/** Longest mate session, min (a typo guard, not a cited figure). */
export const MAX_DRUNK_OVER_MIN = 720;

/**
 * Nutrient snapshot of an entry, for its amount (not per 100). Caffeine and
 * alcohol are copied when the food has them (D33); absent or `null` = not known.
 */
export const EntryNutrientsSchema = z.strictObject({
  kcal: boundedNumber(0, 10000, 'kcal'),
  proteinG: entryG,
  fatG: entryG,
  carbsG: entryG,
  fibreG: entryG,
  caffeineMg: boundedNumber(0, MAX_ENTRY_CAFFEINE_MG, 'mg').nullable().optional(),
  alcoholG: entryG.optional(),
});

export const FoodEntrySchema = z
  .strictObject({
    id: RecordIdSchema,
    date: IsoDateSchema,
    /** The day's IANA time zone (AGENTS style; plan §4 rule 5). */
    timeZone: TimeZoneSchema,
    time: LocalTimeSchema.nullable(),
    meal: MealIdSchema,
    /** `null` for a quick add. */
    foodId: RecordIdSchema.nullable(),
    /** Snapshot of the food's name. */
    name: nonEmpty(120),
    /** `null` for a quick add (Q15). */
    amount: amount.nullable(),
    unit: AmountUnitSchema.nullable(),
    portion: z.enum(PORTIONS).nullable(),
    /**
     * How long a gourd of mate was drunk, in minutes from `time` (D36): its
     * caffeine counts evenly over them, a convention. Absent = not entered,
     * then all of it counts at `time`.
     */
    drunkOverMin: boundedNumber(1, MAX_DRUNK_OVER_MIN, 'min').int('must be whole minutes').optional(),
    /** Snapshot, never recomputed silently (Q6). */
    nutrients: EntryNutrientsSchema,
    quality: DataQualitySchema,
    source: z.union([FoodSourceSchema, z.literal('quick-add')]),
    /** The food revision the snapshot was copied from; absent for a quick add. */
    foodRevision: z.number().int().min(1).optional(),
    schemaVersion: z.literal(FOOD_ENTRY_SCHEMA_VERSION),
  })
  .superRefine((e, ctx) => {
    const issue = (message: string, path: string): void => {
      ctx.addIssue({ code: 'custom', message, path: [path] });
    };

    if (e.source === 'quick-add') {
      if (e.foodId !== null) issue('a quick add has no food', 'foodId');
      if (e.amount !== null || e.unit !== null) issue('a quick add has no amount', 'amount');
      if (e.portion !== null) issue('a quick add has no portion', 'portion');
      if (e.drunkOverMin !== undefined) issue('a quick add has no length', 'drunkOverMin');
      if (e.foodRevision !== undefined) issue('a quick add has no food revision', 'foodRevision');
      if (e.quality !== 'assumed') issue('a quick add is assumed', 'quality');
      return;
    }

    if (e.foodId === null) issue('only a quick add has no food', 'foodId');
    if (e.amount === null || e.unit === null) issue('an entry of a food needs an amount and unit', 'amount');
    if (e.portion === null) issue('an entry of a food needs a portion', 'portion');
    if (e.foodRevision === undefined) issue('an entry of a food needs the food revision', 'foodRevision');

    // Entry quality = the lower of the food and the portion; the food's own
    // quality is not here, so check the ceiling its source allows.
    const cap = e.portion === null ? sourceCap(e.source) : lowerQuality(sourceCap(e.source), PORTION_QUALITY_CAP[e.portion]);
    if (!atMost(e.quality, cap)) issue(`quality can be at most ${cap} for this source and portion`, 'quality');
  });

export type FoodEntry = z.infer<typeof FoodEntrySchema>;

// ---- Food day ------------------------------------------------------------------

/**
 * Food-log status of a day (Q3, Q11). No row = complete, except the current
 * day and a day with only 0 kcal (plan §4 rules 5 and 6); a row exists only
 * once the day is marked.
 */
export const FoodDaySchema = z.strictObject({
  date: IsoDateSchema,
  status: z.enum(['complete', 'incomplete']),
  schemaVersion: z.literal(FOOD_DAY_SCHEMA_VERSION),
});

export type FoodDay = z.infer<typeof FoodDaySchema>;

// ---- Food settings -------------------------------------------------------------

const MealSchema = z
  .strictObject({
    id: MealIdSchema,
    name: nonEmpty(40),
    /** Clock window that preselects this meal (Q1); `null` = never preselected. */
    window: z.strictObject({ start: LocalTimeSchema, end: LocalTimeSchema }).nullable(),
  })
  .refine((m) => m.window === null || m.window.start < m.window.end, {
    error: 'window must end after it starts',
    path: ['window'],
  });

/** Settings document `food` (plan §2): meals, their windows, the default meal. */
export const FoodSettingsSchema = z
  .strictObject({
    id: z.literal('food'),
    meals: z.array(MealSchema).min(1).max(8),
    /** Used when the clock is in no window. */
    defaultMealId: MealIdSchema,
    schemaVersion: z.literal(FOOD_SETTINGS_SCHEMA_VERSION),
  })
  .superRefine((s, ctx) => {
    const issue = (message: string, path: string): void => {
      ctx.addIssue({ code: 'custom', message, path: [path] });
    };
    const ids = s.meals.map((m) => m.id);
    const names = s.meals.map((m) => m.name.toLocaleLowerCase('en'));
    if (new Set(ids).size !== ids.length) issue('meal id listed twice', 'meals');
    if (new Set(names).size !== names.length) issue('meal name listed twice', 'meals');
    if (!ids.includes(s.defaultMealId)) issue('default meal is not in the list', 'defaultMealId');
    const windows = s.meals.flatMap((m) => (m.window === null ? [] : [m.window])).sort((a, b) => (a.start < b.start ? -1 : 1));
    for (let i = 1; i < windows.length; i += 1) {
      const prev = windows[i - 1];
      const cur = windows[i];
      if (prev !== undefined && cur !== undefined && cur.start < prev.end) {
        issue('meal windows overlap', 'meals');
        break;
      }
    }
  });

export type FoodSettings = z.infer<typeof FoodSettingsSchema>;

/** Q1 default meals; windows are editable conveniences, not recommendations. */
export const DEFAULT_FOOD_SETTINGS: FoodSettings = {
  id: 'food',
  meals: [
    { id: 'breakfast', name: 'Breakfast', window: { start: '05:00', end: '10:30' } },
    { id: 'lunch', name: 'Lunch', window: { start: '11:00', end: '14:30' } },
    { id: 'dinner', name: 'Dinner', window: { start: '17:00', end: '21:30' } },
    { id: 'snacks', name: 'Snacks', window: null },
  ],
  defaultMealId: 'snacks',
  schemaVersion: FOOD_SETTINGS_SCHEMA_VERSION,
};

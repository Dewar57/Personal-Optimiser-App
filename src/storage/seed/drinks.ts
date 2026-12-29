// Generic drinks (M3g plan §4.2, Q8 and D36): alcoholic drinks, caffeine drinks
// and yerba mate, all `own` and `assumed`. The numbers are the tables of
// docs/evidence/nutrition.md (Conventions: generic drinks, caffeine drinks,
// yerba mate), copied exactly: change the register first, then this file
// (`drinks.test.ts` compares them). None comes from NutriDatabáze.
import type { PoeDb } from '../db.ts';
import { FOOD_SCHEMA_VERSION, FoodSchema, type Food, type Nutrients } from '../schema/food.ts';
import { markTransaction } from '../sync/capture.ts';

interface Drink extends Pick<Food, 'name' | 'nameEn' | 'nutrients' | 'caffeineMgPerG' | 'note'> {
  /** Without `drink-`. Never changes: it is the same food on every device. */
  id: string;
  /** Label and ml. */
  servings?: readonly (readonly [label: string, amountMl: number])[];
}

/** Coffee, tea and mate without sugar or milk; the salt is not known. */
const NOTHING = { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0, fibreG: 0, sugarsG: 0, saturatedFatG: 0 } as const satisfies Nutrients;

/** Per 100 ml. Sugars, saturated fat, salt and caffeine are not known, so they are left out. */
const ALCOHOLIC: readonly Drink[] = [
  {
    id: 'beer-10',
    name: 'Pivo 10° (světlé výčepní)',
    nameEn: 'Beer 10° (pale draught)',
    nutrients: { kcal: 34, proteinG: 0.4, fatG: 0, carbsG: 2.9, fibreG: null, alcoholG: 3.23 },
    servings: [
      ['1 malé', 300],
      ['1 velké', 500],
    ],
    note: 'Mean of 24 Czech beers with 9 to 11 % original extract, 4.1 % vol (Olšovská et al. 2019). Brands differ; a label is better.',
  },
  {
    id: 'beer-12',
    name: 'Pivo 12° (světlý ležák)',
    nameEn: 'Beer 12° (pale lager)',
    nutrients: { kcal: 42, proteinG: 0.5, fatG: 0, carbsG: 3.5, fibreG: null, alcoholG: 3.87 },
    servings: [
      ['1 malé', 300],
      ['1 velké', 500],
    ],
    note: 'Mean of 45 Czech beers with 11 to 13 % original extract, 4.9 % vol (Olšovská et al. 2019). It includes 11° beers, so a 12° can be stronger.',
  },
  {
    id: 'cider',
    name: 'Cider',
    nutrients: { kcal: 50, proteinG: 0, fatG: 0, carbsG: 6.6, fibreG: null, alcoholG: 3.71 },
    servings: [
      ['1 malý', 300],
      ['1 velký', 500],
    ],
    note: 'Mean of 26 ciders from Czech producers, 4.7 % vol (Olšovská et al. 2019). They ranged from 38 to 61 kcal per 100 ml; a label is better.',
  },
  {
    id: 'wine-white',
    name: 'Víno bílé',
    nameEn: 'White wine',
    nutrients: { kcal: 82, proteinG: 0.1, fatG: 0, carbsG: 2.6, fibreG: null, alcoholG: 10.26 },
    servings: [['1 sklenka', 200]],
    note: 'US table wine, 13.0 % vol (USDA FoodData Central 174837). A lighter wine has less: 11.5 % vol is about 9.1 g of alcohol per 100 ml.',
  },
  {
    id: 'wine-red',
    name: 'Víno červené',
    nameEn: 'Red wine',
    nutrients: { kcal: 85, proteinG: 0.1, fatG: 0, carbsG: 2.6, fibreG: null, alcoholG: 10.57 },
    servings: [['1 sklenka', 200]],
    note: 'US table wine, 13.4 % vol (USDA FoodData Central 173190). A lighter wine has less: 11.5 % vol is about 9.1 g of alcohol per 100 ml.',
  },
  {
    id: 'spirits-40',
    name: 'Destilát 40 % (vodka, rum, gin, whisky)',
    nameEn: 'Spirits 40 % (vodka, rum, gin, whisky)',
    nutrients: { kcal: 217, proteinG: 0, fatG: 0, carbsG: 0, fibreG: null, alcoholG: 31.56 },
    servings: [['1 panák', 40]],
    note: 'Any spirit with 40 % vol (USDA FoodData Central 174815). Not for liqueurs, which contain sugar.',
  },
  {
    id: 'cuba-libre',
    name: 'Cuba Libre',
    nameEn: 'Cuba Libre (rum and cola)',
    nutrients: { kcal: 91, proteinG: 0, fatG: 0.2, carbsG: 7.7, fibreG: null, alcoholG: 8.77 },
    servings: [['1 sklenice', 180]],
    note: 'Rough guess from the recipe of the International Bartenders Association: 50 ml rum, 120 ml cola, 10 ml lime juice, without ice. A bar or a home pour can be far from it.',
  },
  {
    id: 'gin-tonic',
    name: 'Gin s tonikem',
    nameEn: 'Gin and tonic',
    nutrients: { kcal: 84, proteinG: 0, fatG: 0, carbsG: 6.7, fibreG: null, alcoholG: 8.44 },
    servings: [['1 sklenice', 220]],
    note: 'Rough guess from the recipe in USDA FoodData Central: 59 ml gin, 163 ml tonic, without ice. A bar or a home pour can be far from it.',
  },
];

/** Per 100 ml. The caffeine is EFSA's figure for a serving. */
const CAFFEINE: readonly Drink[] = [
  {
    id: 'espresso',
    name: 'Káva espresso',
    nameEn: 'Espresso',
    nutrients: { ...NOTHING, caffeineMg: 133.3, alcoholG: 0 },
    servings: [['1 šálek', 60]],
    note: 'Black, without sugar or milk. One caffeine figure for a wide range (EFSA: 80 mg in 60 ml): beans and brewing decide more than the name.',
  },
  {
    id: 'filter-coffee',
    name: 'Káva filtrovaná',
    nameEn: 'Filter coffee',
    nutrients: { ...NOTHING, caffeineMg: 45, alcoholG: 0 },
    servings: [['1 hrnek', 200]],
    note: 'Black, without sugar or milk. One caffeine figure for a wide range (EFSA: 90 mg in 200 ml): beans and brewing decide more than the name.',
  },
  {
    id: 'black-tea',
    name: 'Čaj černý',
    nameEn: 'Black tea',
    nutrients: { ...NOTHING, caffeineMg: 22.7, alcoholG: 0 },
    servings: [['1 hrnek', 220]],
    note: 'Without sugar or milk. One caffeine figure for a wide range (EFSA: 50 mg in 220 ml): the tea and brewing decide more than the name.',
  },
  {
    id: 'energy-drink',
    name: 'Energetický nápoj (s cukrem)',
    nameEn: 'Energy drink (with sugar)',
    nutrients: { kcal: 45, proteinG: 0.5, fatG: 0, carbsG: 10.7, fibreG: 0, sugarsG: 10.7, saturatedFatG: 0, saltG: 0.1, caffeineMg: 32, alcoholG: 0 },
    servings: [['1 plechovka', 250]],
    note: 'Use the label: brands differ, and this is one figure for a wide range. Energy from USDA FoodData Central 2710756, caffeine from EFSA (80 mg in 250 ml).',
  },
  {
    id: 'cola',
    name: 'Kola (s cukrem)',
    nameEn: 'Cola (with sugar)',
    nutrients: { kcal: 44, proteinG: 0, fatG: 0.3, carbsG: 10.9, fibreG: 0, sugarsG: 10.4, saturatedFatG: 0, saltG: 0.01, caffeineMg: 11.3, alcoholG: 0 },
    servings: [['1 plechovka', 330]],
    note: 'Use the label: brands differ, and this is one figure for a wide range. Energy from USDA FoodData Central 2710541, caffeine from EFSA (40 mg in 355 ml).',
  },
];

const MATE_NOTE =
  'Weigh the dry leaf that goes into the gourd. The caffeine per gram is from one study of two Argentine brands (Fragale et al. 2026). It counts the whole filling, so a gourd left half-drunk gives less. Without sugar or milk.';

/** Per 100 g of dry leaf. */
const MATE: readonly Drink[] = [
  { id: 'yerba-mate-stems', name: 'Yerba maté s větvičkami', nameEn: 'Yerba mate with stems', nutrients: NOTHING, caffeineMgPerG: 8, note: MATE_NOTE },
  { id: 'yerba-mate-stem-free', name: 'Yerba maté bez větviček', nameEn: 'Yerba mate, stem-free', nutrients: NOTHING, caffeineMgPerG: 9, note: MATE_NOTE },
];

/** The same on every device. */
const STAMP = '2026-12-29T00:00:00.000Z';

const asFood = ({ id, servings = [], ...drink }: Drink, basis: Food['basis']): Food =>
  FoodSchema.parse({
    ...drink,
    id: `drink-${id}`,
    kind: 'food',
    basis,
    servings: servings.map(([label, amount]) => ({ label, amount, unit: 'ml' })),
    source: 'own',
    quality: 'assumed',
    favourite: false,
    archived: false,
    revision: 1,
    createdAt: STAMP,
    updatedAt: STAMP,
    schemaVersion: FOOD_SCHEMA_VERSION,
  });

export const DRINKS: readonly Food[] = [
  ...[...ALCOHOLIC, ...CAFFEINE].map((drink) => asFood(drink, '100ml')),
  ...MATE.map((leaf) => asFood(leaf, '100g')),
];

/**
 * Adds the drinks this library has never had, and returns how many. Like the
 * starter foods (`foods.ts`), but the sync meta alone decides: with all of them
 * gone the owner deleted them all, and they stay deleted.
 */
export async function seedDrinks(db: PoeDb): Promise<number> {
  return db.transaction('rw', db.foods, db.syncMeta, async (tx) => {
    // The same on every device and beaten by any real edit (D28).
    markTransaction(tx, 'seed');
    const stored = await db.foods.bulkGet(DRINKS.map((d) => d.id));
    const seen = await db.syncMeta.bulkGet(DRINKS.map((d): ['foods', string] => ['foods', d.id]));
    const added = DRINKS.filter((_, i) => stored[i] === undefined && seen[i] === undefined);
    await db.foods.bulkAdd(added);
    return added.length;
  });
}

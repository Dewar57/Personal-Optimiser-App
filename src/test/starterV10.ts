// The USDA starter set as shipped before Dexie v11 (M3d commits 11 and 11a):
// without USDA's stated 0 mg of caffeine, and with three other names.
import starter from '../data/fdc-starter.json';
import type { FdcStarter } from '../storage/seed/foods.ts';

const OLD_NAMES = new Map([
  [169656, 'Cukr moučka'],
  [170931, 'Pepř černý'],
  [171326, 'Muškátový oříšek mletý'],
]);

/** All 352 foods (commit 11a). */
export const starterV10: FdcStarter = {
  ...starter,
  foods: starter.foods.map(({ nutrients, ...food }) => {
    const { caffeineMg, ...rest } = nutrients;
    return { ...food, name: OLD_NAMES.get(food.fdcId) ?? food.name, nutrients: caffeineMg ? { ...rest, caffeineMg } : rest };
  }),
};

/** The 26 pantry foods that commit 11a added (Q70, Q71). */
export const PANTRY_IDS: ReadonlySet<number> = new Set([
  171401, 169655, 169656, 168833, 169640, 169593, 173468, 170931, 171329, 170918, 170923, 170928, 171328, 171317, 170938, 171333,
  170917, 171315, 171321, 171326, 171320, 170926, 172231, 170924, 171325, 171330,
]);

/** The first 326 (commit 11). */
export const starter326: FdcStarter = { ...starterV10, foods: starterV10.foods.filter((f) => !PANTRY_IDS.has(f.fdcId)) };

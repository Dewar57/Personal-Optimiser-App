// The quick-add form and the food entry it makes (M3d plan §1 and §5; Q15,
// Q35 and Q39 in §11): kcal with optional macros, no food and no amount.
import { alcoholGFromVolume } from '../../engines/nutrition/foodMath.ts';
import {
  FOOD_ENTRY_SCHEMA_VERSION,
  FoodEntrySchema,
  type FoodEntry,
  type FoodSettings,
} from '../../storage/schema/food.ts';
import { toIssues } from '../../storage/validation.ts';
import { parseDecimal } from '../parseNumber.ts';
import { mealForTime } from './amountModel.ts';
import type { EntryResult } from './useEntryForm.ts';

export const QUICK_ADD_NAME = 'Quick add';

/** Kcal, then protein, so the common quick add needs only the first two (tap budget T4). */
export const QUICK_ADD_FIELDS = [
  { key: 'kcal', label: 'Energy', unit: 'kcal' },
  { key: 'proteinG', label: 'Protein', unit: 'g' },
  { key: 'fatG', label: 'Fat', unit: 'g' },
  { key: 'carbsG', label: 'Carbohydrate', unit: 'g' },
  { key: 'fibreG', label: 'Fibre', unit: 'g' },
] as const;
export type QuickAddField = (typeof QUICK_ADD_FIELDS)[number]['key'];

/** As typed; '' means not known. Only the fields of the picked unit count. */
export interface AlcoholFields {
  /** `vol`: typed as the ml of a drink and its % vol (`g-4`). */
  unit: 'g' | 'vol';
  g: string;
  ml: string;
  percentVol: string;
}

export interface QuickAddForm {
  /** As typed; '' is saved as "Quick add". */
  name: string;
  /** As typed; '' means not known, except kcal, which is required. */
  values: Record<QuickAddField, string>;
  alcohol: AlcoholFields;
  /** `HH:mm`, or '' for no time. */
  time: string;
  /** A meal Kuba picked; null follows the time. */
  meal: string | null;
}

/** `time` is the current clock time, or null on a past day (Q39); `meal` the pick of the add screen (Q40). */
export function newQuickAddForm(time: string | null, meal: string | null): QuickAddForm {
  return {
    name: '',
    values: { kcal: '', proteinG: '', fatG: '', carbsG: '', fibreG: '' },
    alcohol: { unit: 'g', g: '', ml: '', percentVol: '' },
    time: time ?? '',
    meal,
  };
}

/** The form of a logged quick add, filled in (Q35). */
export function loggedQuickAddForm({ name, nutrients: n, time, meal }: FoodEntry): QuickAddForm {
  const text = (v: number | null) => (v === null ? '' : String(v));
  return {
    name: name === QUICK_ADD_NAME ? '' : name,
    values: {
      kcal: text(n.kcal),
      proteinG: text(n.proteinG),
      fatG: text(n.fatG),
      carbsG: text(n.carbsG),
      fibreG: text(n.fibreG),
    },
    // Only the grams are stored.
    alcohol: { unit: 'g', g: text(n.alcoholG ?? null), ml: '', percentVol: '' },
    time: time ?? '',
    meal,
  };
}

type ParsedAlcohol = { grams: number | null; errors: [] } | { grams: null; errors: string[] };

/** Alcohol in g; ml and % vol are converted and kept to two decimals, as in the food editor. */
function parseAlcohol({ unit, ...typed }: AlcoholFields): ParsedAlcohol {
  if (unit === 'g') {
    const grams = parseDecimal(typed.g);
    return grams === 'invalid' ? { grams: null, errors: ['Alcohol: enter a number.'] } : { grams, errors: [] };
  }
  const ml = parseDecimal(typed.ml);
  const percentVol = parseDecimal(typed.percentVol);
  if (ml === null && percentVol === null) return { grams: null, errors: [] };
  const errors = [
    ...(ml === null ? ['Alcohol: enter the ml too.'] : []),
    ...(ml === 'invalid' ? ['Alcohol: enter the ml as a number.'] : []),
    ...(percentVol === null ? ['Alcohol: enter the % vol too.'] : []),
    ...(percentVol === 'invalid' || (percentVol ?? 0) > 100 ? ['Alcohol: enter % vol from 0 to 100.'] : []),
  ];
  if (typeof ml !== 'number' || typeof percentVol !== 'number' || errors.length > 0) return { grams: null, errors };
  return { grams: Number(alcoholGFromVolume(ml, percentVol).toFixed(2)), errors: [] };
}

/** The grams that ml and % vol make, to show beside them; null when there is none to show. */
export const convertedAlcoholG = (alcohol: AlcoholFields): number | null =>
  alcohol.unit === 'vol' ? parseAlcohol(alcohol).grams : null;

/** Another unit; grams made from ml and % vol are taken along, the other way there is no strength to show. */
export function withAlcoholUnit(alcohol: AlcoholFields, unit: AlcoholFields['unit']): AlcoholFields {
  const grams = convertedAlcoholG(alcohol);
  return { ...alcohol, unit, ...(unit === 'g' && grams !== null && { g: String(grams) }) };
}

/** `logged`: the entry being changed, whose caffeine has no field here and is kept. */
export function buildQuickAdd(
  day: Pick<FoodEntry, 'id' | 'date' | 'timeZone'>,
  form: QuickAddForm,
  settings: FoodSettings,
  logged: FoodEntry | null = null,
): EntryResult {
  const parsed = QUICK_ADD_FIELDS.map((f) => ({ ...f, value: parseDecimal(form.values[f.key]) }));
  const errors = parsed.flatMap(({ key, label, value }) => {
    if (value === 'invalid') return [`${label}: enter a number.`];
    return key === 'kcal' && value === null ? ['Energy: enter the kcal.'] : [];
  });
  const alcohol = parseAlcohol(form.alcohol);
  errors.push(...alcohol.errors);
  if (errors.length > 0) return { ok: false, errors };

  const result = FoodEntrySchema.safeParse({
    id: day.id,
    date: day.date,
    timeZone: day.timeZone,
    time: form.time === '' ? null : form.time,
    meal: form.meal ?? mealForTime(settings, form.time),
    foodId: null,
    name: form.name.trim() || QUICK_ADD_NAME,
    amount: null,
    unit: null,
    portion: null,
    nutrients: {
      ...logged?.nutrients,
      ...Object.fromEntries(parsed.map(({ key, value }) => [key, value])),
      // Absent and null both mean not known; a logged entry keeps the one it has.
      ...((alcohol.grams !== null || logged?.nutrients.alcoholG !== undefined) && { alcoholG: alcohol.grams }),
    },
    quality: 'assumed',
    source: 'quick-add',
    schemaVersion: FOOD_ENTRY_SCHEMA_VERSION,
  });
  if (result.success) return { ok: true, entry: result.data };
  return {
    ok: false,
    errors: toIssues(result.error).map(({ path, message }) => {
      const field = QUICK_ADD_FIELDS.find((f) => path === `nutrients.${f.key}`);
      return `${path === 'nutrients.alcoholG' ? 'Alcohol' : (field?.label ?? path)}: ${message}`;
    }),
  };
}

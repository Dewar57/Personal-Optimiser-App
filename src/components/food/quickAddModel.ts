// The quick-add form and the food entry it makes (M3d plan §1 and §5; Q15,
// Q35 and Q39 in §11): kcal with optional macros, no food and no amount.
import {
  FOOD_ENTRY_SCHEMA_VERSION,
  FoodEntrySchema,
  type FoodEntry,
  type FoodSettings,
} from '../../storage/schema/food.ts';
import { toIssues } from '../../storage/validation.ts';
import { parseDecimal } from '../log/parseNumber.ts';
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

export interface QuickAddForm {
  /** As typed; '' is saved as "Quick add". */
  name: string;
  /** As typed; '' means not known, except kcal, which is required. */
  values: Record<QuickAddField, string>;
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
    time: time ?? '',
    meal,
  };
}

/** `logged`: the entry being changed, whose values without a field here (caffeine, alcohol) are kept. */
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
    nutrients: { ...logged?.nutrients, ...Object.fromEntries(parsed.map(({ key, value }) => [key, value])) },
    quality: 'assumed',
    source: 'quick-add',
    schemaVersion: FOOD_ENTRY_SCHEMA_VERSION,
  });
  if (result.success) return { ok: true, entry: result.data };
  return {
    ok: false,
    errors: toIssues(result.error).map(({ path, message }) => {
      const field = QUICK_ADD_FIELDS.find((f) => path === `nutrients.${f.key}`);
      return `${field?.label ?? path}: ${message}`;
    }),
  };
}

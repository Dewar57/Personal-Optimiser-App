// The food editor's form and the food it makes (M3d plan §1 `#/food/edit`;
// Q5, Q28, Q43, Q45 and Q46 in §11). The kcal check and the kJ conversion are
// the nutrition engine's; the food schema has the bounds.
import {
  checkLabelKcal,
  kcalFromKj,
  nutrientsForAmount,
  type NullableNutrient,
} from '../../engines/nutrition/foodMath.ts';
import type { FoodContent } from '../../storage/repos/foodRepo.ts';
import {
  FOOD_SOURCE_QUALITY,
  type Food,
  type FoodEntry,
  type FoodSource,
  type Nutrients,
} from '../../storage/schema/food.ts';
import type { ValidationIssue } from '../../storage/validation.ts';
import { sameRecord } from '../../storage/sync/records.ts';
import { BASIS_UNIT, type NutrientBasis } from '../../types/food.ts';
import { fmtInt } from '../energy/format.ts';
import { parseDecimal } from '../log/parseNumber.ts';
import { FOOD_SOURCE_LABELS } from './format.ts';

interface NutrientField {
  key: NullableNutrient;
  label: string;
  unit: 'g' | 'mg';
}

export const MAIN_NUTRIENTS = [
  { key: 'proteinG', label: 'Protein', unit: 'g' },
  { key: 'fatG', label: 'Fat', unit: 'g' },
  { key: 'carbsG', label: 'Carbohydrate', unit: 'g' },
  { key: 'fibreG', label: 'Fibre', unit: 'g' },
] as const satisfies readonly NutrientField[];

/** Left out of a food when empty; caffeine and alcohol only here, not in the quick add (Q43). */
export const MORE_NUTRIENTS = [
  { key: 'sugarsG', label: 'Sugars', unit: 'g' },
  { key: 'saturatedFatG', label: 'Saturated fat', unit: 'g' },
  { key: 'saltG', label: 'Salt', unit: 'g' },
  { key: 'caffeineMg', label: 'Caffeine', unit: 'mg' },
  { key: 'alcoholG', label: 'Alcohol', unit: 'g' },
] as const satisfies readonly NutrientField[];

const ALL_NUTRIENTS: readonly NutrientField[] = [...MAIN_NUTRIENTS, ...MORE_NUTRIENTS];

export interface ServingRow {
  label: string;
  amount: string;
}

/** Everything as typed. */
export interface FoodForm {
  name: string;
  nameEn: string;
  brand: string;
  barcode: string;
  basis: NutrientBasis;
  energy: string;
  energyUnit: 'kcal' | 'kJ';
  /** '' means not known. */
  nutrients: Record<NullableNutrient, string>;
  servings: ServingRow[];
  /** Null until picked: the app does not guess where values come from (rule 3). */
  source: FoodSource | null;
  note: string;
}

export function newFoodForm(name: string): FoodForm {
  return {
    name,
    nameEn: '',
    brand: '',
    barcode: '',
    basis: '100g',
    energy: '',
    energyUnit: 'kcal',
    nutrients: {
      proteinG: '',
      fatG: '',
      carbsG: '',
      fibreG: '',
      sugarsG: '',
      saturatedFatG: '',
      saltG: '',
      caffeineMg: '',
      alcoholG: '',
    },
    servings: [],
    source: null,
    note: '',
  };
}

export const capitalized = (sentence: string): string => sentence.charAt(0).toUpperCase() + sentence.slice(1);

const text = (value: number | null | undefined): string => (value == null ? '' : String(value));

export function foodForm(food: Food): FoodForm {
  const n = food.nutrients;
  return {
    name: food.name,
    nameEn: food.nameEn ?? '',
    brand: food.brand ?? '',
    barcode: food.barcode ?? '',
    basis: food.basis,
    energy: String(n.kcal),
    energyUnit: 'kcal',
    nutrients: {
      proteinG: text(n.proteinG),
      fatG: text(n.fatG),
      carbsG: text(n.carbsG),
      fibreG: text(n.fibreG),
      sugarsG: text(n.sugarsG),
      saturatedFatG: text(n.saturatedFatG),
      saltG: text(n.saltG),
      caffeineMg: text(n.caffeineMg),
      alcoholG: text(n.alcoholG),
    },
    servings: food.servings.map((s) => ({ label: s.label, amount: String(s.amount) })),
    source: food.source,
    note: food.note ?? '',
  };
}

/** Sources to pick from: Kuba's own two, and a database food's own source. */
export function sourceChoices(base: Food | null): FoodSource[] {
  const own: FoodSource[] = ['label', 'own'];
  return base === null || own.includes(base.source) ? own : [base.source, ...own];
}

/** Energy in kcal; kJ are converted and kept to one decimal, finer than any label. */
function parseEnergy(form: Pick<FoodForm, 'energy' | 'energyUnit'>): number | null | 'invalid' {
  const value = parseDecimal(form.energy);
  if (typeof value !== 'number' || form.energyUnit === 'kcal') return value;
  return Number(kcalFromKj(value).toFixed(1));
}

/** The kcal a kJ value makes, to show next to it; null when there is none to show. */
export function convertedKcal(form: FoodForm): number | null {
  const kcal = form.energyUnit === 'kJ' ? parseEnergy(form) : null;
  return kcal === 'invalid' ? null : kcal;
}

type Parsed = { nutrients: Nutrients; errors: [] } | { nutrients: null; errors: string[] };

function parseNutrients(form: FoodForm, base: Food | null): Parsed {
  const errors: string[] = [];
  const kcal = parseEnergy(form);
  if (kcal === 'invalid') errors.push('Energy: enter a number.');
  if (kcal === null) errors.push('Energy: enter the kcal or kJ.');
  const read = (key: NullableNutrient, label: string): number | null => {
    const value = parseDecimal(form.nutrients[key]);
    if (value !== 'invalid') return value;
    errors.push(`${label}: enter a number.`);
    return null;
  };
  const [proteinG, fatG, carbsG, fibreG] = MAIN_NUTRIENTS.map((f) => read(f.key, f.label));
  const more = MORE_NUTRIENTS.flatMap(({ key, label }) => {
    const value = read(key, label);
    // Absent and null both mean not known; a stored food keeps the one it has.
    return value === null && base?.nutrients[key] === undefined ? [] : [[key, value] as const];
  });
  if (typeof kcal !== 'number' || errors.length > 0) return { nutrients: null, errors };
  return {
    nutrients: {
      kcal,
      proteinG: proteinG ?? null,
      fatG: fatG ?? null,
      carbsG: carbsG ?? null,
      fibreG: fibreG ?? null,
      ...Object.fromEntries(more),
    },
    errors: [],
  };
}

/**
 * The kcal check in words, or null (plan §3; Q24, Q25 and Q28): a possible typo,
 * never an error, and it changes nothing.
 */
export function kcalWarning(form: FoodForm): string | null {
  const { nutrients } = parseNutrients(form, null);
  if (nutrients === null) return null;
  const check = checkLabelKcal(nutrients);
  if (!check.warn) return null;
  const sum = `${check.isLowerBound ? 'The values entered alone' : 'The values entered'} add up to about ${fmtInt(check.atwaterKcal)} kcal, not ${fmtInt(nutrients.kcal)}.`;
  // Something not entered can only explain a sum that is too low.
  const missing =
    check.atwaterKcal > nutrients.kcal
      ? []
      : [
          ...(nutrients.fibreG === null ? ['fibre'] : []),
          ...(form.basis === '100ml' && nutrients.alcoholG == null ? ['alcohol'] : []),
        ];
  if (missing.length === 0) return `${sum} Check for a typo.`;
  return `${sum} ${capitalized(missing.join(' and '))} ${missing.length === 1 ? 'is' : 'are'} not entered, which may explain the difference; otherwise check for a typo.`;
}

export type FoodResult = { ok: true; content: FoodContent } | { ok: false; errors: string[] };

/** The food as entered; bounds are checked when it is saved. `base` is the stored food being edited. */
export function buildFood(id: string, form: FoodForm, base: Food | null): FoodResult {
  const errors: string[] = [];
  const name = form.name.trim();
  if (name === '') errors.push('Name: enter a name.');

  const { nutrients, errors: nutrientErrors } = parseNutrients(form, base);
  errors.push(...nutrientErrors);

  const unit = BASIS_UNIT[form.basis];
  const servings = form.servings
    .map((s) => ({ label: s.label.trim(), amount: s.amount.trim() }))
    // An empty row was added and not used.
    .filter((s) => s.label !== '' || s.amount !== '')
    .flatMap(({ label, amount: typed }) => {
      const amount = parseDecimal(typed);
      if (label === '') errors.push(`Serving of ${typed} ${unit}: enter a name.`);
      if (typeof amount !== 'number') errors.push(`Serving ${label}: enter the ${unit}.`);
      return label === '' || typeof amount !== 'number' ? [] : [{ label, amount, unit }];
    });

  const { source } = form;
  if (source === null) {
    errors.push('Source: pick where the values come from.');
  } else if (base !== null && nutrients !== null && source === base.source && !['label', 'own'].includes(source)) {
    // Changed values are no longer the database's (rule 3, Q46).
    if (form.basis !== base.basis || !sameRecord(nutrients, base.nutrients)) {
      errors.push(`Source: these are no longer the values of ${FOOD_SOURCE_LABELS[source]}. Pick label or own estimate.`);
    }
  }
  if (errors.length > 0 || nutrients === null || source === null) return { ok: false, errors };

  const optional = (key: 'nameEn' | 'brand' | 'barcode' | 'note') => {
    const value = key === 'barcode' ? form.barcode.replace(/\s/g, '') : form[key].trim();
    return value === '' ? {} : { [key]: value };
  };
  return {
    ok: true,
    content: {
      id,
      kind: 'food',
      name,
      ...optional('nameEn'),
      ...optional('brand'),
      ...optional('barcode'),
      ...optional('note'),
      basis: form.basis,
      nutrients,
      servings,
      source,
      // Each of the two sources to pick has one quality (plan §5).
      quality: base !== null && source === base.source ? base.quality : (FOOD_SOURCE_QUALITY[source][0] ?? 'assumed'),
      // Not in the editor, so kept. A density is only for foods per 100 ml.
      ...(base?.densityGPerMl !== undefined && form.basis === '100ml' && { densityGPerMl: base.densityGPerMl }),
      ...(base?.sourceRef && { sourceRef: base.sourceRef }),
      ...(base?.ediblePortion !== undefined && { ediblePortion: base.ediblePortion }),
      ...(base?.facts && { facts: base.facts }),
    },
  };
}

/** Logged entries of a food that "also update" can change, and those it cannot (Q6, Q14). */
export function entriesToUpdate(
  entries: readonly FoodEntry[],
  food: Food,
  basis: NutrientBasis,
): { updatable: number; other: number } {
  const logged = entries.filter((e) => e.foodId === food.id);
  const updatable = logged.filter(
    ({ amount, unit }) => amount !== null && unit !== null && nutrientsForAmount({ ...food, basis }, amount, unit) !== null,
  ).length;
  return { updatable, other: logged.length - updatable };
}

const FIELD_LABELS: Readonly<Record<string, string>> = {
  name: 'Name',
  nameEn: 'English name',
  brand: 'Brand',
  barcode: 'Barcode',
  note: 'Note',
  servings: 'Servings',
  nutrients: 'Nutrients',
  'nutrients.kcal': 'Energy',
  ...Object.fromEntries(ALL_NUTRIENTS.map((f) => [`nutrients.${f.key}`, f.label])),
};

/** A failed save in the editor's own words. */
export function issueText({ path, message }: ValidationIssue): string {
  if (path === '') return `${capitalized(message)}.`;
  const serving = /^servings\.(\d+)/.exec(path)?.[1];
  const label = serving === undefined ? (FIELD_LABELS[path] ?? path) : `Serving ${String(Number(serving) + 1)}`;
  return `${label}: ${message}.`;
}

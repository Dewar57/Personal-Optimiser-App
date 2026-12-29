// The supplement editor's form and the supplement it makes (M3g plan §4.3 and
// §11, commit 11). The caffeine and the other ingredients are typed for the
// usual dose and stored per unit of it. A stored value stays what it is per
// unit until its field is typed in: another usual dose changes the amount
// shown, never the value per unit. The schema has the bounds.
import { amountInDose, amountPerUnit, convertMass } from '../../engines/nutrition/supplements.ts';
import type { SupplementContent } from '../../storage/repos/supplementRepo.ts';
import type { DOSE_UNITS, INGREDIENT_UNITS, Supplement } from '../../storage/schema/supplement.ts';
import type { ValidationIssue } from '../../storage/validation.ts';
import { parseDecimal } from '../parseNumber.ts';
import { capitalized } from './foodEditorModel.ts';

export type DoseUnit = (typeof DOSE_UNITS)[number];
export type IngredientUnit = (typeof INGREDIENT_UNITS)[number];
export type DoseQuality = Supplement['doseQuality'];

export interface IngredientRow {
  name: string;
  /** As typed, for the usual dose; null while the stored value stands. */
  typed: string | null;
  unit: IngredientUnit;
  /** What is stored for this row; null for a new one. */
  stored: { perUnit: number; unit: IngredientUnit } | null;
}

/** Everything as typed. */
export interface SupplementForm {
  name: string;
  usualDose: string;
  /** Null until picked: the app does not guess the unit or how the dose is known (rule 3). */
  doseUnit: DoseUnit | null;
  doseQuality: DoseQuality | null;
  /** mg in the usual dose, as typed; null while the stored value stands. '' means not known. */
  caffeine: string | null;
  ingredients: IngredientRow[];
  daily: boolean;
  note: string;
}

export const DOSE_QUALITY_LABELS: Readonly<Record<DoseQuality, string>> = {
  measured: 'Weighed or counted',
  estimated: 'Scoop',
};

export const newSupplementForm = (): SupplementForm => ({
  name: '',
  usualDose: '',
  doseUnit: null,
  doseQuality: null,
  caffeine: '',
  ingredients: [],
  daily: false,
  note: '',
});

export const supplementForm = (s: Supplement): SupplementForm => ({
  name: s.name,
  usualDose: String(s.usualDose),
  doseUnit: s.doseUnit,
  doseQuality: s.doseQuality,
  caffeine: null,
  ingredients: (s.ingredients ?? []).map(({ name, perUnit, unit }) => ({ name, typed: null, unit, stored: { perUnit, unit } })),
  daily: s.daily,
  note: s.note ?? '',
});

/** An amount without the noise of a division, as it can be typed. */
const plain = (value: number, digits: number): string =>
  value.toLocaleString('en', { maximumSignificantDigits: digits, useGrouping: false });

/** The usual dose typed; null while it is not a number above 0. */
function doseOf(form: SupplementForm): number | null {
  const dose = parseDecimal(form.usualDose);
  return typeof dose === 'number' && dose > 0 ? dose : null;
}

type Dosed = Pick<Supplement, 'usualDose' | 'doseUnit'>;

/**
 * The amount in the usual dose of a stored value per unit. In the stored unit
 * it follows the dose. In another unit "per unit" is another thing, so the
 * amount of the stored dose stays: 5 g corrected to 5 ml, or to 5000 mg.
 */
function storedAmount(perUnit: number, form: SupplementForm, base: Dosed): number {
  const dose = form.doseUnit === base.doseUnit ? doseOf(form) : null;
  return amountInDose(perUnit, dose ?? base.usualDose);
}

const storedText = (perUnit: number | null | undefined, form: SupplementForm, base: Dosed | null): string =>
  perUnit == null || base === null ? '' : plain(storedAmount(perUnit, form, base), 6);

/** A stored value per unit in the row's present unit. */
const rowPerUnit = ({ stored, unit }: IngredientRow): number | null => stored && convertMass(stored.perUnit, stored.unit, unit);

/** What the caffeine field shows. */
export const caffeineText = (form: SupplementForm, base: Supplement | null): string =>
  form.caffeine ?? storedText(base?.caffeineMgPerUnit, form, base);

/** What the amount field of an ingredient shows. */
export const ingredientText = (row: IngredientRow, form: SupplementForm, base: Supplement | null): string =>
  row.typed ?? storedText(rowPerUnit(row), form, base);

/** The form with this caffeine typed; typing the stored value again leaves it as it is stored. */
export const withCaffeine = (form: SupplementForm, typed: string, base: Supplement | null): SupplementForm => ({
  ...form,
  caffeine: base !== null && typed === storedText(base.caffeineMgPerUnit, form, base) ? null : typed,
});

/** The form with a changed ingredient. */
export const withIngredientRow = (form: SupplementForm, index: number, change: Partial<Omit<IngredientRow, 'stored'>>, base: Supplement | null): SupplementForm => ({
  ...form,
  ingredients: form.ingredients.map((row, i) => {
    if (i !== index) return row;
    const next = { ...row, ...change };
    return next.stored !== null && next.typed === storedText(rowPerUnit(next), form, base) ? { ...next, typed: null } : next;
  }),
});

export const withNewIngredient = (form: SupplementForm): SupplementForm => ({
  ...form,
  ingredients: [...form.ingredients, { name: '', typed: '', unit: 'mg', stored: null }],
});

/** The value per unit that a field gives: null when it is empty or, for the screen, has no dose to divide by. */
function perUnitOf(typed: string | null, stored: number | null | undefined, form: SupplementForm, base: Supplement | null): number | null | 'invalid' {
  const dose = doseOf(form);
  if (typed === null) {
    if (stored == null || base === null) return null;
    if (form.doseUnit === base.doseUnit) return stored;
    return dose === null ? null : amountPerUnit(storedAmount(stored, form, base), dose);
  }
  const amount = parseDecimal(typed);
  if (typeof amount !== 'number') return amount;
  return dose === null ? null : amountPerUnit(amount, dose);
}

/** "= 66.67 mg per piece", to show beside a field; null when there is nothing to show. */
function perUnitText(value: number | null | 'invalid', unit: string, form: SupplementForm): string | null {
  if (typeof value !== 'number' || form.doseUnit === null) return null;
  return `= ${plain(value, 4)} ${unit} per ${form.doseUnit}`;
}

export const caffeinePerUnitText = (form: SupplementForm, base: Supplement | null): string | null =>
  perUnitText(perUnitOf(form.caffeine, base?.caffeineMgPerUnit, form, base), 'mg', form);

export const ingredientPerUnitText = (row: IngredientRow, form: SupplementForm, base: Supplement | null): string | null =>
  perUnitText(perUnitOf(row.typed, rowPerUnit(row), form, base), row.unit, form);

/** "2 pieces", "5 g". */
export const doseText = (dose: number, unit: DoseUnit): string => `${plain(dose, 6)} ${unit === 'piece' && dose !== 1 ? 'pieces' : unit}`;

/** The usual dose in words, once there is one. */
export function usualDoseText(form: SupplementForm): string | null {
  const dose = doseOf(form);
  return dose === null || form.doseUnit === null ? null : doseText(dose, form.doseUnit);
}

/** What another usual dose or unit does to the stored values below it; null when it does nothing. */
export function doseChangeText(form: SupplementForm, base: Supplement | null): string | null {
  const hasStored =
    (form.caffeine === null && base?.caffeineMgPerUnit != null) || form.ingredients.some((row) => row.typed === null && row.stored !== null);
  if (base === null || !hasStored) return null;
  if (form.doseUnit !== base.doseUnit) return 'The unit changed. The stored amounts below now count for the new usual dose: check them.';
  const dose = doseOf(form);
  if (dose === null || dose === base.usualDose) return null;
  return `The usual dose changed. What is stored per ${base.doseUnit} stays, so the stored amounts below follow the dose.`;
}

export type SupplementResult = { ok: true; content: SupplementContent } | { ok: false; errors: string[] };

/** The supplement as entered; bounds are checked when it is saved. `base` is what the form was opened with. */
export function buildSupplement(id: string, form: SupplementForm, base: Supplement | null): SupplementResult {
  const errors: string[] = [];
  const name = form.name.trim();
  if (name === '') errors.push('Name: enter a name.');
  const usualDose = doseOf(form);
  if (usualDose === null) errors.push('Usual dose: enter a number above 0.');
  const { doseUnit, doseQuality } = form;
  if (doseUnit === null) errors.push('Usual dose: pick a unit.');
  if (doseQuality === null) errors.push('Usual dose: pick how it is known.');

  const caffeine = perUnitOf(form.caffeine, base?.caffeineMgPerUnit, form, base);
  if (caffeine === 'invalid') errors.push('Caffeine: enter a number.');

  const ingredients = form.ingredients.flatMap((row) => {
    const label = row.name.trim();
    const typed = ingredientText(row, form, base).trim();
    // An empty row was added and not used.
    if (label === '' && typed === '') return [];
    if (label === '') errors.push(`Ingredient of ${typed} ${row.unit}: enter a name.`);
    const amount = parseDecimal(typed);
    if (row.typed !== null && (typeof amount !== 'number' || amount === 0)) {
      errors.push(`${label === '' ? 'Ingredient' : label}: enter an amount above 0, or remove it.`);
    }
    const perUnit = perUnitOf(row.typed, rowPerUnit(row), form, base);
    return typeof perUnit === 'number' ? [{ name: label, perUnit, unit: row.unit }] : [];
  });
  if (errors.length > 0 || usualDose === null || doseUnit === null || doseQuality === null || caffeine === 'invalid') return { ok: false, errors };

  const note = form.note.trim();
  return {
    ok: true,
    content: {
      id,
      name,
      doseUnit,
      usualDose,
      doseQuality,
      // Absent and null both mean not known; a stored supplement keeps the one it has.
      ...(caffeine !== null ? { caffeineMgPerUnit: caffeine } : base?.caffeineMgPerUnit === null && { caffeineMgPerUnit: null }),
      ...(ingredients.length > 0 && { ingredients }),
      daily: form.daily,
      archived: base?.archived ?? false,
      ...(note !== '' && { note }),
    },
  };
}

const FIELD_LABELS: Readonly<Record<string, string>> = {
  name: 'Name',
  usualDose: 'Usual dose',
  caffeineMgPerUnit: 'Caffeine',
  ingredients: 'Ingredients',
  note: 'Note',
};

/** A failed save in the editor's own words. `ingredients` are those that were to be saved. */
export function supplementIssueText({ path, message }: ValidationIssue, ingredients: SupplementContent['ingredients'] = []): string {
  if (path === '') return `${capitalized(message)}.`;
  const index = /^ingredients\.(\d+)/.exec(path)?.[1];
  const label = index === undefined ? (FIELD_LABELS[path] ?? path) : (ingredients[Number(index)]?.name ?? 'Ingredient');
  return `${label}: ${message}.`;
}

/** The line under a supplement's name in the library: facts from the record, for its usual dose. */
export function supplementSummary(s: Supplement): string {
  const amount = (perUnit: number): string => plain(amountInDose(perUnit, s.usualDose), 4);
  return [
    `${doseText(s.usualDose, s.doseUnit)}, ${s.doseQuality}`,
    ...(s.daily ? ['daily'] : []),
    ...(s.caffeineMgPerUnit == null ? [] : [`caffeine ${amount(s.caffeineMgPerUnit)} mg`]),
    ...(s.ingredients ?? []).map((i) => `${i.name} ${amount(i.perUnit)} ${i.unit}`),
    ...(s.archived ? ['archived'] : []),
  ].join(' · ');
}

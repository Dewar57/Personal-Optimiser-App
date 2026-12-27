// Pure model behind the fields of Today: a value of the day ⇄ what is typed.
// Today holds only what Kuba measures himself (D33); all else on a stored day is
// kept by `dayLogRepo.saveValues`, which writes only the values given here.
import type { z } from 'zod';
import { dayValues, type DayPatch } from '../../storage/dayValues.ts';
import { AlcoholUnitsSchema, WaistCmSchema, WeightKgSchema, type DayLog } from '../../storage/schema/dayLog.ts';
import { isPresent, MISSING } from '../../types/quality.ts';
import { dayText } from '../dateText.ts';
import { parseDecimal } from '../parseNumber.ts';

type Reading = DayLog['weightKg'];

export type FieldName = 'weightKg' | 'waistCm' | 'alcoholUnits';

/** As typed; parsed on save. */
export type DayForm = Record<FieldName, string>;

const SCHEMAS: Record<FieldName, z.ZodType<number>> = {
  weightKg: WeightKgSchema,
  waistCm: WaistCmSchema,
  alcoholUnits: AlcoholUnitsSchema,
};

const NOT_A_NUMBER: Record<FieldName, string> = {
  weightKg: 'Enter a number, e.g. 80.4',
  waistCm: 'Enter a number, e.g. 85.5',
  alcoholUnits: 'Enter a number',
};

const show = (value: number | null): string => (value === null ? '' : String(value));

export function formFromLog(log: DayLog | null): DayForm {
  const { weightKg, waistCm, alcoholUnits } = dayValues(log);
  return { weightKg: show(weightKg.value), waistCm: show(waistCm.value), alcoholUnits: show(alcoholUnits) };
}

export type FieldErrors = Partial<Record<FieldName, string>>;
export type PatchResult = { ok: true; patch: DayPatch } | { ok: false; errors: FieldErrors };

/** An unchanged value keeps its original reading (and source); a changed one is measured by hand. */
const toReading = (value: number | null, existing: Reading): Reading => {
  if (value === null) return MISSING;
  return existing.value === value ? existing : { value, quality: 'measured', source: 'manual' };
};

/** What saving the typed fields writes into the day `log`; an empty field takes the value away. */
export function buildPatch(fields: Partial<DayForm>, log: DayLog | null): PatchResult {
  const existing = dayValues(log);
  const errors: FieldErrors = {};
  const patch: DayPatch = {};
  for (const [name, text] of Object.entries(fields) as [FieldName, string][]) {
    const value = parseDecimal(text);
    if (value === 'invalid') {
      errors[name] = NOT_A_NUMBER[name];
      continue;
    }
    const checked = value === null ? null : SCHEMAS[name].safeParse(value);
    if (checked?.success === false) errors[name] = checked.error.issues[0]?.message ?? NOT_A_NUMBER[name];
    else if (name === 'alcoholUnits') patch.alcoholUnits = value;
    else patch[name] = toReading(value, existing[name]);
  }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, patch };
}

/** The weight must be there: it is deleted with its own button. */
export function buildWeightPatch(text: string, log: DayLog | null): PatchResult {
  return text.trim() === '' ? { ok: false, errors: { weightKg: NOT_A_NUMBER.weightKg } } : buildPatch({ weightKg: text }, log);
}

const unitsText = (units: number): string => `${String(units)} ${units === 1 ? 'unit' : 'units'}`;

/** `85 cm`, `2 units`: the waist and the units of a day, those that are logged. */
export function waistAndUnits(log: DayLog | null): string[] {
  const { waistCm, alcoholUnits } = dayValues(log);
  return [
    ...(isPresent(waistCm) ? [`${String(waistCm.value)} cm`] : []),
    ...(alcoholUnits === null ? [] : [unitsText(alcoholUnits)]),
  ];
}

/** What the Undo line calls the typed values that a patch took away from `before`; null when it took none. */
export function goneText(before: DayLog, patch: DayPatch): string | null {
  const was = dayValues(before);
  const names = [
    ...(patch.weightKg?.source === 'missing' && isPresent(was.weightKg) ? [`weight ${String(was.weightKg.value)} kg`] : []),
    ...(patch.waistCm?.source === 'missing' && isPresent(was.waistCm) ? [`waist ${String(was.waistCm.value)} cm`] : []),
    ...(patch.alcoholUnits === null && was.alcoholUnits !== null ? [`${unitsText(was.alcoholUnits)} of alcohol`] : []),
  ];
  return names.length === 0 ? null : `${names.join(' and ')}, ${dayText(before.date)}`;
}

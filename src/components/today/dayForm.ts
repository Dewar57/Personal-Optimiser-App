// Pure model behind the weight field of Today: the value of the day ⇄ what is typed.
// Today holds only what Kuba measures himself (D33); all else on a stored day is
// kept by `dayLogRepo.saveValues`, which writes only the values given here.
import { dayValues, type DayPatch } from '../../storage/dayValues.ts';
import { WeightKgSchema, type DayLog } from '../../storage/schema/dayLog.ts';
import { isPresent } from '../../types/quality.ts';
import { dayText } from '../dateText.ts';
import { parseDecimal } from '../parseNumber.ts';

const NOT_A_WEIGHT = 'Enter a number, e.g. 80.4';

/** The weight of the day as the field shows it; empty when there is none. */
export function weightText(log: DayLog | null): string {
  const { weightKg } = dayValues(log);
  return isPresent(weightKg) ? String(weightKg.value) : '';
}

export type PatchResult = { ok: true; patch: DayPatch } | { ok: false; error: string };

/**
 * What saving the typed weight writes into the day `log`. The same value keeps
 * its reading and source; a changed one is measured by hand. It must be there:
 * a weight is deleted with its own button.
 */
export function buildWeightPatch(text: string, log: DayLog | null): PatchResult {
  const value = parseDecimal(text);
  if (value === null || value === 'invalid') return { ok: false, error: NOT_A_WEIGHT };
  const checked = WeightKgSchema.safeParse(value);
  if (!checked.success) return { ok: false, error: checked.error.issues[0]?.message ?? NOT_A_WEIGHT };
  const { weightKg } = dayValues(log);
  return { ok: true, patch: { weightKg: weightKg.value === value ? weightKg : { value, quality: 'measured', source: 'manual' } } };
}

/** What the Undo line calls the typed values that a patch took away from `before`; null when it took none. */
export function goneText(before: DayLog, patch: DayPatch): string | null {
  const was = dayValues(before);
  const names = [
    ...(patch.weightKg?.source === 'missing' && isPresent(was.weightKg) ? [`weight ${String(was.weightKg.value)} kg`] : []),
    ...(patch.waistCm?.source === 'missing' && isPresent(was.waistCm) ? [`waist ${String(was.waistCm.value)} cm`] : []),
  ];
  return names.length === 0 ? null : `${names.join(' and ')}, ${dayText(before.date)}`;
}

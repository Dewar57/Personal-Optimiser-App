// The values of a day that Today edits, each by itself (design step 1, §7).
// Several small forms write into the same `DayLog`, so each one hands over only
// its own value, and the rest of the day stays as it is stored now.
import { MISSING } from '../types/quality.ts';
import type { DayLog } from './schema/dayLog.ts';
import { sameRecord } from './sync/records.ts';

export interface DayValues {
  weightKg: DayLog['weightKg'];
  waistCm: DayLog['weightKg'];
  /** The manual mark; null = none. */
  isTrainingDay: boolean | null;
  sick: boolean;
  travel: boolean;
  alcoholUnits: number | null;
}

export type DayValueKey = keyof DayValues;

/** The values to write, and only those. */
export type DayPatch = Partial<DayValues>;

/** Nothing logged; saving one of these deletes the value. */
export const NO_VALUES: Readonly<DayValues> = Object.freeze({
  weightKg: MISSING,
  waistCm: MISSING,
  isTrainingDay: null,
  sick: false,
  travel: false,
  alcoholUnits: null,
});

export function dayValues(log: DayLog | null | undefined): DayValues {
  if (log == null) return NO_VALUES;
  return {
    weightKg: log.weightKg,
    waistCm: log.waistCm ?? MISSING,
    isTrainingDay: log.isTrainingDay,
    sick: log.flags?.sick ?? false,
    travel: log.flags?.travel ?? false,
    alcoholUnits: log.flags?.alcoholUnits ?? null,
  };
}

export const keysOf = (patch: DayPatch): DayValueKey[] => (Object.keys(NO_VALUES) as DayValueKey[]).filter((key) => patch[key] !== undefined);

/** The same value of the day in both, with its quality and source. */
export const sameValue = (key: DayValueKey, a: DayPatch, b: DayPatch): boolean => sameRecord(a[key], b[key]);

export const hasValue = (key: DayValueKey, values: DayPatch): boolean => !sameValue(key, values, NO_VALUES);

/** A day on which nothing is logged yet. */
export const newDay = (date: string, timeZone: string): DayLog => ({
  date,
  timeZone,
  weightKg: MISSING,
  intakeKcal: MISSING,
  isTrainingDay: null,
  schemaVersion: 1,
});

/** The day with the patch written into it. A value that goes leaves no empty field behind. */
export function withValues(log: DayLog, patch: DayPatch): DayLog {
  const { weightKg, waistCm, isTrainingDay, sick, travel, alcoholUnits } = patch;
  const next: DayLog = { ...log };
  if (weightKg !== undefined) next.weightKg = weightKg;
  if (isTrainingDay !== undefined) next.isTrainingDay = isTrainingDay;
  if (waistCm?.source === 'missing') delete next.waistCm;
  else if (waistCm !== undefined) next.waistCm = waistCm;
  if (sick !== undefined || travel !== undefined || alcoholUnits !== undefined) {
    const flags = { ...log.flags };
    if (sick === true) flags.sick = true;
    else if (sick === false) delete flags.sick;
    if (travel === true) flags.travel = true;
    else if (travel === false) delete flags.travel;
    if (alcoholUnits === null) delete flags.alcoholUnits;
    else if (alcoholUnits !== undefined) flags.alcoholUnits = alcoholUnits;
    if (Object.keys(flags).length === 0) delete next.flags;
    else next.flags = flags;
  }
  return next;
}

/** Nothing is left on the day, also nothing that Today does not show. */
export const isEmptyDay = (log: DayLog): boolean => sameRecord(withValues(log, dayValues(log)), newDay(log.date, log.timeZone));

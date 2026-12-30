// Entries of the supplement log made from the library (M3g plan §2 and §4.3).
// Each is a snapshot: a later change of the supplement leaves it alone.
import { amountInDose, amountInOtherDose } from '../engines/nutrition/supplements.ts';
import { dailyEntryId, SUPPLEMENT_ENTRY_SCHEMA_VERSION, type Supplement, type SupplementEntry } from './schema/supplement.ts';

export type TakenEntry = Extract<SupplementEntry, { status: 'taken' }>;
export type SkippedEntry = Extract<SupplementEntry, { status: 'skipped' }>;

/** The day an entry belongs to, and the time zone it is logged in. */
export type LogDay = Pick<SupplementEntry, 'date' | 'timeZone'>;

const base = (supplement: Supplement, { date, timeZone }: LogDay): Omit<SkippedEntry, 'id' | 'status'> => ({
  date,
  timeZone,
  supplementId: supplement.id,
  name: supplement.name,
  source: 'manual',
  schemaVersion: SUPPLEMENT_ENTRY_SCHEMA_VERSION,
});

/** A dose of a supplement, with its caffeine and other ingredients. What is not known stays so, never 0 (rule 3). */
export function takenEntry(s: Supplement, day: LogDay, { id, dose, time }: Pick<TakenEntry, 'id' | 'dose' | 'time'>): TakenEntry {
  return {
    ...base(s, day),
    id,
    status: 'taken',
    time,
    dose,
    unit: s.doseUnit,
    caffeineMg: s.caffeineMgPerUnit == null ? null : amountInDose(s.caffeineMgPerUnit, dose),
    ...(s.ingredients && { ingredients: s.ingredients.map(({ name, perUnit, unit }) => ({ name, dose: amountInDose(perUnit, dose), unit })) }),
    quality: s.doseQuality,
  };
}

export const skippedEntry = (s: Supplement, day: LogDay): SkippedEntry => ({ ...base(s, day), id: dailyEntryId(day.date, s.id), status: 'skipped' });

/** A logged entry with another dose: from its own values, never from the supplement as it is now. */
export function withDose(entry: TakenEntry, dose: number): TakenEntry {
  const scale = (amount: number): number => amountInOtherDose(amount, entry.dose, dose);
  return {
    ...entry,
    dose,
    caffeineMg: entry.caffeineMg === null ? null : scale(entry.caffeineMg),
    ...(entry.ingredients && { ingredients: entry.ingredients.map((i) => ({ ...i, dose: scale(i.dose) })) }),
  };
}

/**
 * The daily supplements without an entry among those of a day, taken or
 * skipped: what "Take daily" logs. It says what can be logged now, never what
 * was missed: `daily` is today's setting and has no history (`g-3`).
 */
export function openDaily(library: readonly Supplement[], entries: readonly SupplementEntry[]): Supplement[] {
  return library.filter((s) => s.daily && !s.archived && !entries.some((e) => e.supplementId === s.id));
}

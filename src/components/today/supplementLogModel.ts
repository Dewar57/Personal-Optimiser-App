// The form of one dose and the entry it makes (M3g plan §1 and §4.3). The
// caffeine and the other ingredients follow the dose; the schema has the bounds.
import { takenEntry, withDose, type LogDay, type TakenEntry } from '../../storage/supplementDose.ts';
import type { Supplement } from '../../storage/schema/supplement.ts';
import type { ValidationIssue } from '../../storage/validation.ts';
import { capitalized } from '../food/foodEditorModel.ts';
import { contentsText, doseText, plain } from '../food/supplementText.ts';
import { parseDecimal } from '../parseNumber.ts';

/** Everything as typed. */
export interface DoseForm {
  dose: string;
  /** '' = no time. */
  time: string;
}

export const newDoseForm = (s: Supplement, time: string | null): DoseForm => ({ dose: String(s.usualDose), time: time ?? '' });
export const loggedDoseForm = (e: TakenEntry): DoseForm => ({ dose: String(e.dose), time: e.time ?? '' });

export type DoseResult = { ok: true; entry: TakenEntry } | { ok: false; errors: string[] };

function build(form: DoseForm, make: (dose: number, time: string | null) => TakenEntry): DoseResult {
  const dose = parseDecimal(form.dose);
  if (typeof dose !== 'number' || dose === 0) return { ok: false, errors: ['Dose: enter a number above 0.'] };
  return { ok: true, entry: make(dose, form.time === '' ? null : form.time) };
}

/** A new entry from the supplement. */
export const buildNewDose = (s: Supplement, day: LogDay & { id: string }, form: DoseForm): DoseResult =>
  build(form, (dose, time) => takenEntry(s, { date: day.date, timeZone: day.timeZone }, { id: day.id, dose, time }));

/** The logged entry with what was changed. The rest of it stays as it was logged. */
export const buildLoggedDose = (entry: TakenEntry, form: DoseForm): DoseResult => build(form, (dose, time) => ({ ...withDose(entry, dose), time }));

/** What saving the dose stores, under the field. */
export function doseNote(entry: TakenEntry): string {
  const contents = contentsText(entry);
  return [
    `Saved as ${entry.quality}.`,
    ...(contents.length > 0 ? [`In this dose: ${contents.join(' · ')}.`] : []),
    ...(entry.caffeineMg === null ? ['Its caffeine is not known.'] : []),
  ].join(' ');
}

const FIELD_LABELS: Readonly<Record<string, string>> = { dose: 'Dose', time: 'Time', caffeineMg: 'Caffeine in this dose' };

/**
 * "2 × the usual dose of 2 pieces", when another one is typed: a label that
 * counts per serving is easily read as per tablet (`g-9`). A fact, never a
 * warning; null for the usual dose.
 */
export function timesUsualText(dose: number, { usualDose, doseUnit }: Supplement): string | null {
  const times = plain(dose / usualDose, 3);
  return times === '1' ? null : `This is ${times} × the usual dose of ${doseText(usualDose, doseUnit)}.`;
}

/** A failed save in the form's own words. */
export function doseIssueText({ path, message }: ValidationIssue, entry: TakenEntry | null): string {
  const index = /^ingredients\.(\d+)/.exec(path)?.[1];
  const label = index === undefined ? FIELD_LABELS[path] : entry?.ingredients?.[Number(index)]?.name;
  return `${label === undefined ? capitalized(message) : `${label}: ${message}`}.`;
}

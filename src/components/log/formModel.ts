// Pure model behind the daily log form: DayLog ⇄ form strings, merge, validate.
// The form holds only what Kuba measures himself (D33). A stored intake, sleep,
// training sessions or caffeine is kept as it is when a day is edited.
import { DayLogSchema, type DayLog } from '../../storage/schema/dayLog.ts';
import { MISSING, type DataQuality, type Reading } from '../../types/quality.ts';
import { parseDecimal } from './parseNumber.ts';

/** As typed; parsed on save. */
export interface FlagsForm {
  sick: boolean;
  travel: boolean;
  alcoholUnits: string;
}

export interface CoreForm {
  date: string;
  weight: string;
  waist: string;
  isTrainingDay: boolean | null;
  flags: FlagsForm;
}

/** Keys: 'date' | 'weight' | 'waist' | 'form', or a dotted path (e.g. 'flags.alcoholUnits'). */
export type FieldErrors = Partial<Record<string, string>>;

export const EMPTY_FLAGS: FlagsForm = { sick: false, travel: false, alcoholUnits: '' };

const flagsFromLog = (log: DayLog | undefined): FlagsForm => ({
  sick: log?.flags?.sick ?? false,
  travel: log?.flags?.travel ?? false,
  alcoholUnits: log?.flags?.alcoholUnits === undefined ? '' : String(log.flags.alcoholUnits),
});

export type SaveResult =
  | { ok: true; log: DayLog; warnings: string[] }
  | { ok: false; errors: FieldErrors };

const show = (r: Reading<number> | undefined): string => (r?.value === null || r === undefined ? '' : String(r.value));

export function formFromLog(date: string, log: DayLog | undefined, suggestedTraining: boolean | null): CoreForm {
  return {
    date,
    weight: show(log?.weightKg),
    waist: show(log?.waistCm),
    isTrainingDay: log ? log.isTrainingDay : suggestedTraining,
    flags: flagsFromLog(log),
  };
}

/** Same weekday a week earlier, else null: a guess the user confirms by saving. */
export function suggestTrainingDay(logs: readonly DayLog[], date: string): boolean | null {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 7);
  const weekAgo = d.toISOString().slice(0, 10);
  return logs.find((l) => l.date === weekAgo)?.isTrainingDay ?? null;
}

/** A reading a day log can store: food-log totals are computed, never stored. */
type StoredReading = DayLog['weightKg'];
type ReadingInput = StoredReading | 'invalid';

/** An unchanged value keeps its original reading (and source); a changed one is manual. */
function toReading(raw: string, existing: StoredReading | undefined, quality: DataQuality): ReadingInput {
  const parsed = parseDecimal(raw);
  if (parsed === 'invalid') return 'invalid';
  if (parsed === null) return MISSING;
  if (existing && existing.value === parsed) return existing;
  return { value: parsed, quality, source: 'manual' };
}

const PATH_TO_FIELD: Record<string, string> = {
  date: 'date',
  weightKg: 'weight',
  waistCm: 'waist',
};

/** Writes the flags onto the candidate; the form is authoritative for them. */
function applyFlags(candidate: DayLog, flags: FlagsForm, errors: FieldErrors): void {
  delete candidate.flags;
  const alcoholUnits = parseDecimal(flags.alcoholUnits);
  if (alcoholUnits === 'invalid') {
    errors['flags.alcoholUnits'] = 'Enter a number';
    return;
  }
  if (flags.sick || flags.travel || alcoholUnits !== null) {
    candidate.flags = {
      ...(flags.sick ? { sick: true } : {}),
      ...(flags.travel ? { travel: true } : {}),
      ...(alcoholUnits === null ? {} : { alcoholUnits }),
    };
  }
}

export function buildDayLog(form: CoreForm, existing: DayLog | undefined, timeZone: string): SaveResult {
  const errors: FieldErrors = {};
  const weightKg = toReading(form.weight, existing?.weightKg, 'measured');
  const waistCm = toReading(form.waist, existing?.waistCm, 'measured');
  if (weightKg === 'invalid') errors.weight = 'Enter a number, e.g. 80.4';
  if (waistCm === 'invalid') errors.waist = 'Enter a number, e.g. 85.5';
  if (weightKg === 'invalid' || waistCm === 'invalid') return { ok: false, errors };

  const base: DayLog = existing
    ? { ...existing }
    : { date: form.date, timeZone, weightKg: MISSING, intakeKcal: MISSING, isTrainingDay: null, schemaVersion: 1 };
  const candidate: DayLog = { ...base, date: form.date, weightKg, isTrainingDay: form.isTrainingDay };
  if (waistCm.value === null) delete candidate.waistCm;
  else candidate.waistCm = waistCm;
  applyFlags(candidate, form.flags, errors);
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const parsed = DayLogSchema.safeParse(candidate);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const head = String(issue.path[0]);
      const field = PATH_TO_FIELD[head] ?? (issue.path.length > 0 ? issue.path.map(String).join('.') : 'form');
      errors[field] ??= issue.message;
    }
    return { ok: false, errors };
  }
  const warnings = weightKg.value === null ? ['No weight: this day is not used by the energy engine.'] : [];
  return { ok: true, log: parsed.data, warnings };
}

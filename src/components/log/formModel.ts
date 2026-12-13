// Pure model behind the daily log form: DayLog ⇄ form strings, merge, validate.
import { DayLogSchema, type DayLog } from '../../storage/schema/dayLog.ts';
import { MISSING, type DataQuality, type Reading } from '../../types/quality.ts';
import { parseDecimal } from './parseNumber.ts';

export interface CoreForm {
  date: string;
  weight: string;
  intake: string;
  waist: string;
  isTrainingDay: boolean | null;
}

export type FormField = 'date' | 'weight' | 'intake' | 'waist' | 'form';
export type FieldErrors = Partial<Record<FormField, string>>;

export type SaveResult =
  | { ok: true; log: DayLog; warnings: string[] }
  | { ok: false; errors: FieldErrors };

const show = (r: Reading<number> | undefined): string => (r?.value === null || r === undefined ? '' : String(r.value));

export function formFromLog(date: string, log: DayLog | undefined, suggestedTraining: boolean | null): CoreForm {
  return {
    date,
    weight: show(log?.weightKg),
    intake: show(log?.intakeKcal),
    waist: show(log?.waistCm),
    isTrainingDay: log ? log.isTrainingDay : suggestedTraining,
  };
}

/** Same weekday a week earlier, else null: a guess the user confirms by saving. */
export function suggestTrainingDay(logs: readonly DayLog[], date: string): boolean | null {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 7);
  const weekAgo = d.toISOString().slice(0, 10);
  return logs.find((l) => l.date === weekAgo)?.isTrainingDay ?? null;
}

type ReadingInput = Reading<number> | 'invalid';

/** An unchanged value keeps its original reading (and source); a changed one is manual. */
function toReading(raw: string, existing: Reading<number> | undefined, quality: DataQuality): ReadingInput {
  const parsed = parseDecimal(raw);
  if (parsed === 'invalid') return 'invalid';
  if (parsed === null) return MISSING;
  if (existing && existing.value === parsed) return existing;
  return { value: parsed, quality, source: 'manual' };
}

const PATH_TO_FIELD: Record<string, FormField> = {
  date: 'date',
  weightKg: 'weight',
  intakeKcal: 'intake',
  waistCm: 'waist',
};

export function buildDayLog(form: CoreForm, existing: DayLog | undefined, timeZone: string): SaveResult {
  const errors: FieldErrors = {};
  const weightKg = toReading(form.weight, existing?.weightKg, 'measured');
  const intakeKcal = toReading(form.intake, existing?.intakeKcal, 'estimated');
  const waistCm = toReading(form.waist, existing?.waistCm, 'measured');
  if (weightKg === 'invalid') errors.weight = 'Enter a number, e.g. 80.4';
  if (intakeKcal === 'invalid') errors.intake = 'Enter a whole number of kcal, or leave empty';
  if (waistCm === 'invalid') errors.waist = 'Enter a number, e.g. 85.5';
  if (weightKg === 'invalid' || intakeKcal === 'invalid' || waistCm === 'invalid') return { ok: false, errors };

  const base: DayLog = existing
    ? { ...existing }
    : { date: form.date, timeZone, weightKg: MISSING, intakeKcal: MISSING, isTrainingDay: null, schemaVersion: 1 };
  const candidate: DayLog = { ...base, date: form.date, weightKg, intakeKcal, isTrainingDay: form.isTrainingDay };
  if (waistCm.value === null) delete candidate.waistCm;
  else candidate.waistCm = waistCm;

  const parsed = DayLogSchema.safeParse(candidate);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = PATH_TO_FIELD[String(issue.path[0])] ?? 'form';
      errors[field] ??= issue.message;
    }
    return { ok: false, errors };
  }
  const warnings = weightKg.value === null ? ['No weight: this day is not used by the energy engine.'] : [];
  return { ok: true, log: parsed.data, warnings };
}

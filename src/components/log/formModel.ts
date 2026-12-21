// Pure model behind the daily log form: DayLog ⇄ form strings, merge, validate.
import { DayLogSchema, type DayLog } from '../../storage/schema/dayLog.ts';
import { MISSING, type DataQuality, type Reading } from '../../types/quality.ts';
import { parseDecimal } from './parseNumber.ts';

export type SessionType = 'strength' | 'cardio' | 'mixed' | 'other';

export interface SessionRow {
  durationMin: string;
  type: SessionType;
  rpe: string;
}

export interface CaffeineRow {
  time: string;
  mg: string;
}

/** Optional sections (decision D-Q2). Strings as typed; parsed on save. */
export interface MoreForm {
  sleepOnset: string;
  sleepWake: string;
  sleepQuality: '' | '1' | '2' | '3' | '4' | '5';
  sessions: SessionRow[];
  caffeine: CaffeineRow[];
  sick: boolean;
  travel: boolean;
  alcoholUnits: string;
}

export interface CoreForm {
  date: string;
  weight: string;
  intake: string;
  waist: string;
  isTrainingDay: boolean | null;
  more: MoreForm;
}

/** Keys: 'date' | 'weight' | 'intake' | 'waist' | 'form', or a dotted path in `more` (e.g. 'caffeine.1.mg'). */
export type FieldErrors = Partial<Record<string, string>>;

/** Approximate caffeine per serving; editable after picking. */
export const CAFFEINE_PRESETS = [
  { label: 'Espresso', mg: 63 },
  { label: 'Coffee', mg: 95 },
  { label: 'Energy drink', mg: 80 },
] as const;

export const EMPTY_MORE: MoreForm = {
  sleepOnset: '',
  sleepWake: '',
  sleepQuality: '',
  sessions: [],
  caffeine: [],
  sick: false,
  travel: false,
  alcoholUnits: '',
};

export function moreFromLog(log: DayLog | undefined): MoreForm {
  if (!log) return { ...EMPTY_MORE, sessions: [], caffeine: [] };
  return {
    sleepOnset: log.sleep?.onset ?? '',
    sleepWake: log.sleep?.wake ?? '',
    sleepQuality: log.sleep?.quality === undefined ? '' : (String(log.sleep.quality) as MoreForm['sleepQuality']),
    sessions: (log.training ?? []).map((t) => ({ durationMin: String(t.durationMin), type: t.type, rpe: String(t.rpe) })),
    caffeine: (log.caffeine ?? []).map((c) => ({ time: c.time, mg: String(c.mg) })),
    sick: log.flags?.sick ?? false,
    travel: log.flags?.travel ?? false,
    alcoholUnits: log.flags?.alcoholUnits === undefined ? '' : String(log.flags.alcoholUnits),
  };
}

export function hasMore(more: MoreForm): boolean {
  return (
    more.sleepOnset !== '' ||
    more.sleepWake !== '' ||
    more.sessions.length > 0 ||
    more.caffeine.length > 0 ||
    more.sick ||
    more.travel ||
    more.alcoholUnits !== ''
  );
}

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
    more: moreFromLog(log),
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
type StoredReading = DayLog['intakeKcal'];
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
  intakeKcal: 'intake',
  waistCm: 'waist',
};

const isBlank = (s: string): boolean => s.trim() === '';

/** Writes the optional sections onto the candidate; the form is authoritative for them. */
function applyMore(candidate: DayLog, more: MoreForm, errors: FieldErrors): void {
  const num = (raw: string, path: string): number | undefined => {
    const n = parseDecimal(raw);
    if (n === 'invalid') errors[path] = 'Enter a number';
    return typeof n === 'number' ? n : undefined;
  };

  delete candidate.sleep;
  if (!isBlank(more.sleepOnset) || !isBlank(more.sleepWake)) {
    if (isBlank(more.sleepOnset) || isBlank(more.sleepWake)) {
      errors['sleep'] = 'Enter both sleep onset and wake time, or neither';
    } else {
      candidate.sleep = {
        onset: more.sleepOnset,
        wake: more.sleepWake,
        ...(more.sleepQuality === '' ? {} : { quality: Number(more.sleepQuality) as 1 | 2 | 3 | 4 | 5 }),
      };
    }
  }

  delete candidate.training;
  const sessions = more.sessions
    .map((row, i) => ({ row, i }))
    .filter(({ row }) => !isBlank(row.durationMin) || !isBlank(row.rpe));
  if (sessions.length > 0) {
    candidate.training = sessions.map(({ row, i }) => ({
      durationMin: num(row.durationMin, `training.${i}.durationMin`) ?? Number.NaN,
      type: row.type,
      rpe: num(row.rpe, `training.${i}.rpe`) ?? Number.NaN,
    }));
  }

  delete candidate.caffeine;
  const doses = more.caffeine.map((row, i) => ({ row, i })).filter(({ row }) => !isBlank(row.mg));
  if (doses.length > 0) {
    candidate.caffeine = doses.map(({ row, i }) => ({
      time: row.time,
      mg: num(row.mg, `caffeine.${i}.mg`) ?? Number.NaN,
    }));
  }

  delete candidate.flags;
  const alcohol = isBlank(more.alcoholUnits) ? undefined : num(more.alcoholUnits, 'flags.alcoholUnits');
  if (more.sick || more.travel || alcohol !== undefined) {
    candidate.flags = {
      ...(more.sick ? { sick: true } : {}),
      ...(more.travel ? { travel: true } : {}),
      ...(alcohol === undefined ? {} : { alcoholUnits: alcohol }),
    };
  }
}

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
  applyMore(candidate, form.more, errors);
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

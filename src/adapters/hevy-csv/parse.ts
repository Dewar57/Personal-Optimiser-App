// Parses a Hevy "Export workouts" CSV (D23, M3c plan §5). Pure: no Dexie, no
// DOM. One row per set. Nothing is dropped silently: every skipped row and
// every unused value is reported.
import Papa from 'papaparse';

export const HEVY_COLUMNS = [
  'title',
  'start_time',
  'end_time',
  'description',
  'exercise_title',
  'superset_id',
  'exercise_notes',
  'set_index',
  'set_type',
  'weight_kg',
  'reps',
  'distance_km',
  'duration_seconds',
  'rpe',
] as const;

export type HevySetType = 'normal' | 'warmup' | 'dropset' | 'failure';

export interface HevyRow {
  /** 1-based record in the file (the header is row 1). */
  row: number;
  title: string;
  /** Local day and time as written; Hevy gives no time zone. */
  date: string;
  startTime: string;
  endDate: string | null;
  endTime: string | null;
  description: string;
  exerciseTitle: string;
  supersetId: string | null;
  exerciseNotes: string;
  setIndex: number;
  setType: HevySetType;
  /** null when the cell is empty (bodyweight). */
  weightKg: number | null;
  reps: number | null;
  distanceKm: number | null;
  durationSec: number | null;
  rpe: number | null;
}

export interface HevyIssue {
  /** Record number (header = 1); 0 for a note about the whole file. */
  row: number;
  severity: 'error' | 'warning';
  reason: string;
}

export type HevyParseResult = { ok: true; rows: HevyRow[]; issues: HevyIssue[] } | { ok: false; reason: string };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATE_TIME = /^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4}), (\d{2}):(\d{2})$/;

/** `5 Dec 2026, 22:47` → ['2026-12-05', '22:47']; any other format → null (never guessed). */
export function parseHevyDateTime(text: string): [date: string, time: string] | null {
  const m = DATE_TIME.exec(text.trim());
  if (m === null) return null;
  const [, day, mon, year, hh, mm] = m;
  const month = MONTHS.indexOf(mon ?? '');
  if (month < 0 || day === undefined || year === undefined || hh === undefined || mm === undefined) return null;
  const date = `${year}-${String(month + 1).padStart(2, '0')}-${day.padStart(2, '0')}`;
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) return null;
  if (Number(hh) > 23 || Number(mm) > 59) return null;
  return [date, `${hh}:${mm}`];
}

const NUMBER = /^-?\d+(\.\d+)?$/;

export function parseHevyCsv(text: string): HevyParseResult {
  // Hevy exports can mix CRLF and LF line ends; Papa would then join rows.
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), {
    skipEmptyLines: true,
    newline: '\n',
  });
  const [header, ...body] = parsed.data;
  if (header === undefined) return { ok: false, reason: 'The file is empty.' };
  const names = header.map((h) => h.trim());
  const missing = HEVY_COLUMNS.filter((c) => !names.includes(c));
  const unknown = names.filter((n) => !(HEVY_COLUMNS as readonly string[]).includes(n));
  if (missing.length > 0 || unknown.length > 0) {
    return {
      ok: false,
      reason:
        'Not a Hevy workout export, or Hevy changed its format: ' +
        [missing.length > 0 ? `missing ${missing.join(', ')}` : '', unknown.length > 0 ? `unknown ${unknown.join(', ')}` : '']
          .filter(Boolean)
          .join('; ') +
        '.',
    };
  }
  const col = (row: string[], c: (typeof HEVY_COLUMNS)[number]): string => (row[names.indexOf(c)] ?? '').trim();

  const rows: HevyRow[] = [];
  const issues: HevyIssue[] = [];
  body.forEach((row, i) => {
    const rowNo = i + 2;
    const fail = (reason: string) => {
      issues.push({ row: rowNo, severity: 'error', reason });
    };
    const num = (c: (typeof HEVY_COLUMNS)[number]): number | null | 'invalid' => {
      const v = col(row, c);
      if (v === '') return null;
      return NUMBER.test(v) ? Number(v) : 'invalid';
    };
    const start = parseHevyDateTime(col(row, 'start_time'));
    if (start === null) {
      fail(`start_time "${col(row, 'start_time')}" is not like "5 Dec 2026, 22:47"`);
      return;
    }
    const endText = col(row, 'end_time');
    const end = endText === '' ? null : parseHevyDateTime(endText);
    const setType = col(row, 'set_type');
    if (!['normal', 'warmup', 'dropset', 'failure'].includes(setType)) {
      fail(`unknown set_type "${setType}"`);
      return;
    }
    const values = {
      setIndex: num('set_index'),
      weightKg: num('weight_kg'),
      reps: num('reps'),
      distanceKm: num('distance_km'),
      durationSec: num('duration_seconds'),
      rpe: num('rpe'),
    };
    const bad = Object.entries(values).filter(([, v]) => v === 'invalid');
    if (bad.length > 0) {
      fail(`not a number: ${bad.map(([k]) => k).join(', ')}`);
      return;
    }
    const v = values as { [K in keyof typeof values]: number | null };
    if (v.setIndex === null || !Number.isInteger(v.setIndex) || v.setIndex < 0) {
      fail('set_index missing');
      return;
    }
    const exerciseTitle = col(row, 'exercise_title');
    if (exerciseTitle === '') {
      fail('exercise_title missing');
      return;
    }
    rows.push({
      row: rowNo,
      title: col(row, 'title'),
      date: start[0],
      startTime: start[1],
      endDate: end?.[0] ?? null,
      endTime: end?.[1] ?? null,
      description: col(row, 'description'),
      exerciseTitle,
      supersetId: col(row, 'superset_id') || null,
      exerciseNotes: col(row, 'exercise_notes'),
      setIndex: v.setIndex,
      setType: setType as HevySetType,
      weightKg: v.weightKg,
      reps: v.reps,
      distanceKm: v.distanceKm,
      durationSec: v.durationSec,
      rpe: v.rpe,
    });
  });
  return { ok: true, rows, issues };
}

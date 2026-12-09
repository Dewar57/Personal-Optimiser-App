// Parses a Trenda CSV export into DayLog records. Pure: no Dexie, no DOM.
// Unlike Trenda, nothing is dropped silently: every skipped row is reported.
import Papa from 'papaparse';
import { DayLogSchema, type DayLog } from '../../storage/schema/dayLog.ts';
import { TimeZoneSchema } from '../../storage/schema/primitives.ts';
import { MISSING, type Reading } from '../../types/quality.ts';
import { TRENDA_COLUMNS, type TrendaColumn } from './format.ts';

export interface RowIssue {
  /** 1-based line in the file (the header is line 1). */
  line: number;
  column?: TrendaColumn;
  /** error: the row was not imported; warning: imported or file-level note. */
  severity: 'error' | 'warning';
  reason: string;
}

export interface TrendaCsvResult {
  rows: DayLog[];
  issues: RowIssue[];
  format: { delimiter: string; decimalComma: boolean };
}

export interface ParseOptions {
  /** IANA zone stored on every imported day; the CSV has none. */
  timeZone: string;
}

const NUMBER = /^-?\d+(\.\d+)?$/;

const FIELD_COLUMN: Record<string, TrendaColumn> = {
  date: 'Date',
  weightKg: 'Weight',
  intakeKcal: 'Calories',
  waistCm: 'Waist',
  isTrainingDay: 'Training',
};

export function parseTrendaCsv(text: string, options: ParseOptions): TrendaCsvResult {
  const timeZone = TimeZoneSchema.parse(options.timeZone);
  const clean = text.replace(/^\uFEFF/, '');
  const parsed = Papa.parse<string[]>(clean, { header: false, skipEmptyLines: false, delimitersToGuess: [',', ';', '\t'] });
  const delimiter = parsed.meta.delimiter || ',';
  const decimalComma = delimiter === ';';
  const issues: RowIssue[] = [];
  const result = (rows: DayLog[]): TrendaCsvResult => ({ rows, issues, format: { delimiter, decimalComma } });

  const [header = [], ...body] = parsed.data;
  const names = header.map((h) => h.trim().toLowerCase());
  const required = TRENDA_COLUMNS.slice(0, 2);
  const headerOk = TRENDA_COLUMNS.every((col, i) => names[i] === undefined || names[i] === col.toLowerCase());
  if (names.length < required.length || !headerOk) {
    issues.push({
      line: 1,
      severity: 'error',
      reason: `expected header ${TRENDA_COLUMNS.join(',')} (Date and Weight required, in this order); found "${header.join(delimiter)}"`,
    });
    return result([]);
  }
  if (names.length > TRENDA_COLUMNS.length) {
    issues.push({
      line: 1,
      severity: 'warning',
      reason: `extra columns ignored: ${header.slice(TRENDA_COLUMNS.length).join(', ')}`,
    });
  }

  const toNumber = (raw: string): number | undefined => {
    const s = decimalComma ? raw.replace(',', '.') : raw;
    return NUMBER.test(s) ? Number(s) : undefined;
  };

  const candidates: { line: number; log: DayLog }[] = [];
  body.forEach((cols, index) => {
    const line = index + 2;
    if (cols.every((c) => c.trim() === '')) return; // blank line
    const cell = (col: TrendaColumn): string => (cols[TRENDA_COLUMNS.indexOf(col)] ?? '').trim();
    const error = (column: TrendaColumn, reason: string): void => {
      issues.push({ line, column, severity: 'error', reason });
    };

    const weight = toNumber(cell('Weight'));
    if (weight === undefined) {
      error('Weight', cell('Weight') === '' ? 'weight is required' : `not a number: "${cell('Weight')}"`);
      return;
    }

    let intakeKcal: Reading<number> = MISSING;
    if (cell('Calories') !== '') {
      const kcal = toNumber(cell('Calories'));
      if (kcal === undefined) {
        error('Calories', `not a number: "${cell('Calories')}"`);
        return;
      }
      intakeKcal = { value: kcal, quality: 'estimated', source: 'csv-import' };
    }

    let waistCm: Reading<number> | undefined;
    if (cell('Waist') !== '') {
      const waist = toNumber(cell('Waist'));
      if (waist === undefined) {
        error('Waist', `not a number: "${cell('Waist')}"`);
        return;
      }
      waistCm = { value: waist, quality: 'measured', source: 'csv-import' };
    }

    const training = cell('Training').toLowerCase();
    if (training !== '' && training !== 'yes' && training !== 'no') {
      error('Training', `expected Yes or No, found "${cell('Training')}"`);
      return;
    }

    const candidate = {
      date: cell('Date'),
      timeZone,
      weightKg: { value: weight, quality: 'measured', source: 'csv-import' },
      ...(waistCm ? { waistCm } : {}),
      intakeKcal,
      isTrainingDay: training === '' ? null : training === 'yes',
      schemaVersion: 1,
    };
    const valid = DayLogSchema.safeParse(candidate);
    if (!valid.success) {
      for (const issue of valid.error.issues) {
        const field = String(issue.path[0] ?? '');
        issues.push({
          line,
          ...(FIELD_COLUMN[field] ? { column: FIELD_COLUMN[field] } : {}),
          severity: 'error',
          reason: issue.message,
        });
      }
      return;
    }
    candidates.push({ line, log: valid.data });
  });

  // A date that appears twice is ambiguous: import neither, report both.
  const linesByDate = new Map<string, number[]>();
  for (const { line, log } of candidates) linesByDate.set(log.date, [...(linesByDate.get(log.date) ?? []), line]);
  const rows: DayLog[] = [];
  for (const { line, log } of candidates) {
    const lines = linesByDate.get(log.date) ?? [];
    if (lines.length > 1) {
      issues.push({
        line,
        column: 'Date',
        severity: 'error',
        reason: `${log.date} appears on lines ${lines.join(', ')}; none of them imported`,
      });
    } else {
      rows.push(log);
    }
  }

  issues.sort((a, b) => a.line - b.line);
  return result(rows);
}

// NutriDatabáze export → foods (M3d plan §5, Q8). Pure: no Dexie, no DOM. The
// owner picks his own registered download; its terms forbid passing it on, so
// no real row may be bundled, committed or used in a test. Nothing is dropped
// silently: every skipped row and every changed value is reported, and missing
// and unreadable values are counted.
import Papa from 'papaparse';
import { FOOD_SCHEMA_VERSION, FoodSchema, ROUNDING_SLACK_G, type Food, type Nutrients } from '../../storage/schema/food.ts';
import { toIssues } from '../../storage/validation.ts';

/**
 * The columns that are read, matched by name. Carbohydrate is the available
 * one (CHO). The total (CHOT) includes fibre, so it stands in only for a food
 * that has no CHO and whose fibre is 0 (Q90). The unit is part of the name, so
 * a column whose unit changes is missing rather than misread.
 */
const COLUMNS = {
  code: 'OrigFdCd',
  name: 'OrigFdNm',
  nameEn: 'EngFdNam',
  ediblePortion: 'EDIBLE',
  kcal: 'ENERC [kcal]',
  proteinG: 'PROT [g]',
  fatG: 'FAT [g]',
  carbsG: 'CHO [g]',
  totalCarbsG: 'CHOT [g]',
  fibreG: 'FIBT [g]',
  sugarsG: 'SUGAR [g]',
  saturatedFatG: 'FASAT [g]',
  saltG: 'NACL [g]',
} as const;
type Column = keyof typeof COLUMNS;

/** One food of the export, per 100 g of its edible part. */
export interface NdbFood {
  id: string;
  code: string;
  name: string;
  nameEn?: string;
  nutrients: Nutrients;
  ediblePortion: number | null;
}

export interface NdbIssue {
  /** Record number in the file (header = 1). */
  row: number;
  reason: string;
}

export type NdbParseResult =
  | {
      ok: true;
      foods: NdbFood[];
      /** Values the database does not give ("-" or an empty cell), in `foods`. */
      missingValues: number;
      /** Values that are there but make no sense, in `foods`. */
      unreadableValues: number;
      /** Foods in `foods` with a value that is not the file's. */
      changes: NdbIssue[];
      /** Rows that are not in `foods`. */
      issues: NdbIssue[];
    }
  | { ok: false; reason: string };

/**
 * The file as text. A spreadsheet program may save "CSV" as Windows-1250 and
 * "Unicode text" as UTF-16, which read as UTF-8 would garble the Czech names.
 */
export function decodeExport(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1250').decode(bytes);
  }
}

/** Fixed id from the code, the same on every device (plan §2); null when the code has no letter or digit. */
function idOf(code: string): string | null {
  const slug = code
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug === '' ? null : `ndb-${slug}`;
}

/** A new library food from version `version` of the database, made at `at` (ISO instant). */
export function toFood({ id, code, name, nameEn, nutrients, ediblePortion }: NdbFood, version: string, at: string): Food {
  return {
    id,
    kind: 'food',
    name,
    ...(nameEn !== undefined && { nameEn }),
    basis: '100g',
    nutrients,
    servings: [],
    source: 'ndb',
    quality: 'estimated',
    sourceRef: { ndbCode: code, ndbVersion: version },
    ediblePortion,
    favourite: false,
    archived: false,
    revision: 1,
    createdAt: at,
    updatedAt: at,
    schemaVersion: FOOD_SCHEMA_VERSION,
  };
}

/** A decimal point, or the comma that a Czech spreadsheet writes. */
const NUMBER = /^\d+([.,]\d+)?$/;

/** How the export writes a value the database does not have. */
const NO_VALUE = '-';
const isBlank = (cell: string): boolean => cell === '' || cell === NO_VALUE;

/** The delimiter used most in the header; no column name contains one. */
function delimiterOf(text: string): string {
  const header = text.trimStart().split('\n', 1)[0] ?? '';
  const uses = (d: string): number => header.split(d).length;
  return ['\t', ';', ','].reduce((best, d) => (uses(d) > uses(best) ? d : best));
}

export function parseNutriDatabaze(text: string): NdbParseResult {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const parsed = Papa.parse<string[]>(clean, { delimiter: delimiterOf(clean), newline: '\n' });
  const rows = parsed.data.map((cells, i) => ({ row: i + 1, cells: cells.map((c) => c.trim()) }));
  const [header, ...body] = rows.filter(({ cells }) => cells.some((c) => c !== ''));
  if (header === undefined) return { ok: false, reason: 'The file is empty.' };

  const names = header.cells.map((c) => c.replace(/\s+/g, ' '));
  const missing = Object.values(COLUMNS).filter((c) => !names.includes(c));
  if (missing.length > 0) {
    return {
      ok: false,
      reason:
        `Not a NutriDatabáze export, or its format changed: missing ${missing.join(', ')}. ` +
        'If the file is a spreadsheet, save it as CSV or text first.',
    };
  }

  const foods: NdbFood[] = [];
  const seen = new Set<string>();
  const changes: NdbIssue[] = [];
  let missingValues = 0;
  let unreadableValues = 0;
  // A quotation mark that is never closed can swallow the rows after it.
  const issues: NdbIssue[] = parsed.errors
    .filter((e) => e.type === 'Quotes')
    .map((e) => ({ row: (e.row ?? 0) + 1, reason: 'a quotation mark is not closed; rows after it may be missing' }));

  for (const { row, cells } of body) {
    const text = (c: Column): string => cells[names.indexOf(COLUMNS[c])] ?? '';
    const about = (reason: string): NdbIssue => {
      const what = [text('code'), text('name')].filter((s) => s !== '').join(' ');
      return { row, reason: what === '' ? reason : `${what}: ${reason}` };
    };
    const skip = (reason: string): void => {
      issues.push(about(reason));
    };
    // A delimiter inside an unquoted cell shifts every value after it.
    if (cells.slice(names.length).some((c) => c !== '')) {
      skip('more cells than columns');
      continue;
    }

    let missing = 0;
    let unreadable = 0;
    const num = (c: Column): number | null => {
      const cell = text(c);
      if (isBlank(cell)) {
        missing += 1;
        return null;
      }
      if (NUMBER.test(cell)) return Number(cell.replace(',', '.'));
      unreadable += 1;
      return null;
    };
    const kcal = num('kcal');
    if (kcal === null) {
      skip(unreadable > 0 ? `the energy "${text('kcal')}" is not a number` : 'no energy in kcal');
      continue;
    }
    const code = text('code');
    const id = idOf(code);
    if (id === null) {
      skip('no food code');
      continue;
    }
    if (seen.has(id)) {
      skip('this code is in the file twice; the first one is used');
      continue;
    }
    let ediblePortion = num('ediblePortion');
    if (ediblePortion !== null && (ediblePortion <= 0 || ediblePortion > 1)) {
      ediblePortion = null;
      unreadable += 1;
    }
    const changed: string[] = [];
    const fibreG = num('fibreG');
    const useTotal = fibreG === 0 && isBlank(text('carbsG')) && !isBlank(text('totalCarbsG'));
    const carbsG = num(useTotal ? 'totalCarbsG' : 'carbsG');
    if (useTotal && carbsG !== null) changed.push('no available carbohydrate; the total is used, as fibre is 0');
    // CHO is the total minus fibre and the sugars come from elsewhere, so they
    // can contradict each other. Only the sugars are given up, not the food (Q89).
    let sugarsG = num('sugarsG');
    if (sugarsG !== null && carbsG !== null && sugarsG > carbsG + ROUNDING_SLACK_G) {
      changed.push(`sugars (${String(sugarsG)} g) exceed carbohydrate (${String(carbsG)} g); sugars saved as not known`);
      sugarsG = null;
    }
    const food: NdbFood = {
      id,
      code,
      name: text('name'),
      ...(text('nameEn') !== '' && { nameEn: text('nameEn') }),
      nutrients: {
        kcal,
        proteinG: num('proteinG'),
        fatG: num('fatG'),
        carbsG,
        fibreG,
        sugarsG,
        saturatedFatG: num('saturatedFatG'),
        saltG: num('saltG'),
      },
      ediblePortion,
    };
    // The version and the time come later and do not matter to the check.
    const checked = FoodSchema.safeParse(toFood(food, '-', '1970-01-01T00:00:00.000Z'));
    if (!checked.success) {
      skip(toIssues(checked.error).map((i) => `${i.path} ${i.message}`).join('; '));
      continue;
    }
    seen.add(id);
    missingValues += missing;
    unreadableValues += unreadable;
    changes.push(...changed.map(about));
    foods.push(food);
  }
  return { ok: true, foods, missingValues, unreadableValues, changes, issues };
}

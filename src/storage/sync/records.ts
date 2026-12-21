// Synced records as the sync engine sees them: which schema validates each
// table, how a record's key is read, and record equality.
import type { Table } from 'dexie';
import type { z } from 'zod';
import type { PoeDb } from '../db.ts';
import { DayLogSchema } from '../schema/dayLog.ts';
import { FoodDaySchema, FoodEntrySchema, FoodSchema } from '../schema/food.ts';
import { AnySettingsSchema } from '../schema/settings.ts';
import { ExerciseSchema, RoutineSchema, WorkoutSchema } from '../schema/strength.ts';
import type { SyncedTable } from '../schema/sync.ts';
import { toIssues } from '../validation.ts';

const SCHEMAS: Record<SyncedTable, z.ZodType> = {
  settings: AnySettingsSchema,
  exercises: ExerciseSchema,
  routines: RoutineSchema,
  workouts: WorkoutSchema,
  dayLogs: DayLogSchema,
  foods: FoodSchema,
  foodEntries: FoodEntrySchema,
  foodDays: FoodDaySchema,
};

/** Tables keyed by their date; the rest are keyed by id. */
const DATE_KEYED: ReadonlySet<SyncedTable> = new Set(['dayLogs', 'foodDays']);

/** A synced table, typed loosely: the engine handles records of every table alike. */
export function syncedTable(db: PoeDb, table: SyncedTable): Table<object, string> {
  return db.table<object, string>(table);
}

/** The primary key of a record: the date of a day log or food day, the id of the rest. */
export function recordKey(table: SyncedTable, record: object): string | null {
  const value = (record as Record<string, unknown>)[DATE_KEYED.has(table) ? 'date' : 'id'];
  return typeof value === 'string' ? value : null;
}

export type Checked = { ok: true; value: object } | { ok: false; reason: string };

/** Validates a record received from another device with this app's schema. */
export function checkRecord(table: SyncedTable, key: string, data: unknown): Checked {
  const parsed = SCHEMAS[table].safeParse(data);
  if (!parsed.success) {
    const issues = toIssues(parsed.error)
      .slice(0, 3)
      .map((i) => `${i.path || '(root)'}: ${i.message}`)
      .join('; ');
    return { ok: false, reason: issues };
  }
  const value = parsed.data as object;
  if (recordKey(table, value) !== key) return { ok: false, reason: 'key does not match the record' };
  return { ok: true, value };
}

/** JSON with object keys sorted, so equal records give equal text. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return v;
    return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  });
}

/** Same data, whatever the key order; null stands for a deleted record. */
export function sameRecord(a: unknown, b: unknown): boolean {
  return canonical(a ?? null) === canonical(b ?? null);
}

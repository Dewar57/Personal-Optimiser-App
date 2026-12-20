// Synced records as data (D28, plan 2026-12-19-m3s-sync §4): validation of a
// remote record by its table's own schema, equality of two records, and the
// order in which a page of remote records is applied.
import type { z } from 'zod';
import { DayLogSchema, type DayLog } from '../schema/dayLog.ts';
import { AnySettingsSchema, type AnySettings } from '../schema/settings.ts';
import {
  ExerciseSchema,
  RoutineSchema,
  WorkoutSchema,
  type Exercise,
  type Routine,
  type Workout,
} from '../schema/strength.ts';
import type { SyncedTable } from '../schema/sync.ts';
import { SEED_EXERCISES } from '../seed/exercises.ts';
import { toIssues } from '../validation.ts';

export type SyncedRecord = DayLog | AnySettings | Exercise | Workout | Routine;

const SCHEMAS: Record<SyncedTable, z.ZodType<SyncedRecord>> = {
  dayLogs: DayLogSchema,
  settings: AnySettingsSchema,
  exercises: ExerciseSchema,
  workouts: WorkoutSchema,
  routines: RoutineSchema,
};

/** Puts are applied in this order, so references resolve: routines and workouts name exercises. */
export const PUT_ORDER: readonly SyncedTable[] = ['settings', 'exercises', 'routines', 'workouts', 'dayLogs'];
/** Deletes go the other way, so a workout deleted with its exercise is gone before the exercise is checked. */
export const DELETE_ORDER: readonly SyncedTable[] = [...PUT_ORDER].reverse();

/** A record's primary key: a day log's date, else its id. */
export const keyOf = (record: SyncedRecord): string => ('id' in record ? record.id : record.date);

export type ParsedRecord = { ok: true; record: SyncedRecord } | { ok: false; message: string };

/** Validates remote data with the table's schema and checks it is the record named by `key`. */
export function parseRecord(table: SyncedTable, key: string, data: unknown): ParsedRecord {
  const result = SCHEMAS[table].safeParse(data);
  if (!result.success) {
    return { ok: false, message: toIssues(result.error).map((i) => `${i.path || '(root)'}: ${i.message}`).join('; ') };
  }
  const own = keyOf(result.data);
  return own === key ? { ok: true, record: result.data } : { ok: false, message: `record key ${own} does not match ${key}` };
}

/** JSON with object keys sorted, so two equal records compare equal whatever their key order. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) =>
    v !== null && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  );
}

/** Same record state; null (or undefined) is a deleted or missing record. */
export function sameData(a: unknown, b: unknown): boolean {
  return canonical(a ?? null) === canonical(b ?? null);
}

const SEEDS_BY_ID = new Map(SEED_EXERCISES.map((e) => [e.id, e]));

/** A seeded exercise exactly as the app ships it: it holds nothing the owner wrote. */
export function isUntouchedSeed(table: SyncedTable, key: string, record: unknown): boolean {
  const seed = table === 'exercises' ? SEEDS_BY_ID.get(key) : undefined;
  return seed !== undefined && record !== undefined && record !== null && sameData(record, seed);
}

// Moves `DayLog.strength` (allowed by schema v1, never written by the app)
// into exercises and workouts (M3b Q7). Used by the Dexie v2 upgrade and by
// the import of version 1 backups.
import type { Effort } from '../types/strength.ts';
import type { DayLog, DayLogV1 } from './schema/dayLog.ts';
import { EXERCISE_SCHEMA_VERSION, WORKOUT_SCHEMA_VERSION, type Exercise, type Workout } from './schema/strength.ts';

export interface SplitStrength {
  dayLogs: DayLog[];
  /** Exercises created for names not found in `existing`. */
  exercises: Exercise[];
  workouts: Workout[];
}

const nameKey = (name: string): string => name.trim().toLocaleLowerCase('en');

/**
 * One workout per day log that has strength entries. Exercise names are
 * matched case-insensitively against `existing`; unknown names become user
 * exercises with external load and no muscle mapping (to be filled in).
 * RIR wins over RPE when both were logged; RPE is rounded to the nearest half.
 */
export function splitLegacyStrength(
  logs: readonly DayLogV1[],
  existing: readonly Exercise[],
  newId: () => string,
): SplitStrength {
  const byName = new Map(existing.map((e) => [nameKey(e.name), e.id]));
  const exercises: Exercise[] = [];
  const workouts: Workout[] = [];
  const dayLogs = logs.map((log): DayLog => {
    const { strength, ...rest } = log;
    if (strength === undefined || strength.length === 0) return rest;
    workouts.push({
      id: newId(),
      date: log.date,
      timeZone: log.timeZone,
      source: 'manual',
      entries: strength.map((entry) => {
        let exerciseId = byName.get(nameKey(entry.exercise));
        if (exerciseId === undefined) {
          exerciseId = newId();
          byName.set(nameKey(entry.exercise), exerciseId);
          exercises.push({
            id: exerciseId,
            name: entry.exercise.trim(),
            loadType: 'external',
            muscles: { direct: [], indirect: [] },
            archived: false,
            origin: 'user',
            schemaVersion: EXERCISE_SCHEMA_VERSION,
          });
        }
        return {
          exerciseId,
          sets: entry.sets.map((s) => {
            let effort: Effort = null;
            if (s.rir !== undefined) effort = { kind: 'rir', value: s.rir };
            else if (s.rpe !== undefined) effort = { kind: 'rpe', value: Math.round(s.rpe * 2) / 2 };
            return { type: 'working' as const, loadKg: s.loadKg, reps: s.reps, effort };
          }),
        };
      }),
      schemaVersion: WORKOUT_SCHEMA_VERSION,
    });
    return rest;
  });
  return { dayLogs, exercises, workouts };
}

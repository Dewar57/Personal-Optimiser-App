import type { PoeDb } from '../db.ts';
import {
  DRAFT_ID,
  WORKOUT_SCHEMA_VERSION,
  WorkoutDraftSchema,
  WorkoutSchema,
  type Workout,
  type WorkoutDraft,
  type WorkoutEntry,
} from '../schema/strength.ts';
import { parseOrThrow, ValidationError } from '../validation.ts';

export interface DraftRepo {
  /** The workout being logged, if any. */
  get(): Promise<WorkoutDraft | undefined>;
  /** Validates and stores the draft (called after every change). */
  save(draft: WorkoutDraft): Promise<void>;
  /** Throws the draft away. */
  discard(): Promise<void>;
  /**
   * Saves the done sets as a workout with id `id` and clears the draft, in one
   * transaction. Returns the workout, or null when no set was done (the draft
   * is then left in place).
   */
  finish(id: string, endTime: string): Promise<Workout | null>;
}

/**
 * Draft → workout: keeps done sets only, drops exercises with none, and
 * ungroups supersets left with a single exercise.
 */
export function workoutFromDraft(draft: WorkoutDraft, id: string, endTime: string): Workout | null {
  const entries: WorkoutEntry[] = draft.entries
    .map((e) => ({
      exerciseId: e.exerciseId,
      ...(e.note === undefined ? {} : { note: e.note }),
      supersetGroup: e.supersetGroup ?? null,
      sets: e.sets.filter((s) => s.done).map((s) => ({ type: s.type, loadKg: s.loadKg, reps: s.reps, effort: s.effort })),
    }))
    .filter((e) => e.sets.length > 0);
  if (entries.length === 0) return null;
  const counts = new Map<number, number>();
  for (const e of entries) {
    const g = e.supersetGroup;
    if (g !== null && g !== undefined) counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  for (const e of entries) {
    const g = e.supersetGroup;
    if (g !== null && g !== undefined && (counts.get(g) ?? 0) < 2) e.supersetGroup = null;
  }
  return parseOrThrow(
    WorkoutSchema,
    {
      id,
      date: draft.date,
      timeZone: draft.timeZone,
      startTime: draft.startTime,
      endTime,
      source: draft.source,
      entries,
      schemaVersion: WORKOUT_SCHEMA_VERSION,
    },
    `Workout ${draft.date}`,
  );
}

export function createDraftRepo(db: PoeDb): DraftRepo {
  return {
    get: () => db.drafts.get(DRAFT_ID),
    save: async (draft) => {
      await db.drafts.put(parseOrThrow(WorkoutDraftSchema, draft, 'Workout draft'));
    },
    discard: () => db.drafts.delete(DRAFT_ID),
    finish: async (id, endTime) =>
      db.transaction('rw', [db.drafts, db.exercises, db.workouts], async () => {
        const draft = await db.drafts.get(DRAFT_ID);
        if (draft === undefined) throw new ValidationError('Workout draft', [{ path: '', message: 'no workout in progress' }]);
        const workout = workoutFromDraft(draft, id, endTime);
        if (workout === null) return null;
        const ids = [...new Set(workout.entries.map((e) => e.exerciseId))];
        const found = await db.exercises.bulkGet(ids);
        const missing = ids.filter((_, i) => found[i] === undefined);
        if (missing.length > 0) {
          throw new ValidationError(`Workout ${workout.date}`, [{ path: 'entries', message: `unknown exercise ${missing.join(', ')}` }]);
        }
        await db.workouts.put(workout);
        await db.drafts.delete(DRAFT_ID);
        return workout;
      }),
  };
}

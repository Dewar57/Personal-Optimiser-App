// Per-exercise history for the logger and the exercise detail (M3c plan §4).
// Pure: workouts in, plain data out. No formula of its own: e1RM comes from
// the e1RM engine (`E1RM_ALGORITHM_VERSION`), so no algorithm version here.
import type { Estimate } from '../../types/quality.ts';
import type { LoadType } from '../../types/strength.ts';
import { bestE1rm, e1rmDeadliftNote, e1rmValidation, type E1rmSetInput } from './e1rm.ts';

export interface HistoryWorkoutInput {
  id: string;
  date: string;
  startTime?: string | undefined;
  entries: readonly { exerciseId: string; sets: readonly E1rmSetInput[] }[];
}

/** A point in time: a day, and optionally a local start time that day. */
export interface Moment {
  date: string;
  startTime?: string | undefined;
}

const key = (m: Moment): string => `${m.date} ${m.startTime ?? ''}`;
const chronological = (a: Moment, b: Moment): number => key(a).localeCompare(key(b));

export interface PreviousSets {
  workoutId: string;
  date: string;
  /** Every set of the exercise in that workout, in logged order. */
  sets: E1rmSetInput[];
}

/**
 * The sets of the most recent workout before `before` that has the exercise,
 * for prefilling the logger (M3c Q2). Null when there is none.
 */
export function previousSets(
  workouts: readonly HistoryWorkoutInput[],
  exerciseId: string,
  before: Moment,
): PreviousSets | null {
  let best: HistoryWorkoutInput | null = null;
  for (const w of workouts) {
    if (chronological(w, before) >= 0) continue;
    if (!w.entries.some((e) => e.exerciseId === exerciseId && e.sets.length > 0)) continue;
    if (best === null || chronological(w, best) > 0) best = w;
  }
  if (best === null) return null;
  return {
    workoutId: best.id,
    date: best.date,
    sets: best.entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets.map((s) => ({ ...s }))),
  };
}

export interface E1rmPoint {
  workoutId: string;
  date: string;
  /** The set the estimate came from. */
  set: E1rmSetInput;
  estimate: Estimate<number>;
  isLowerBound: boolean;
}

/**
 * Best e1RM per workout (highest confidence, then highest value), in date
 * order. Workouts with no estimable set are left out; bodyweight and assisted
 * exercises give an empty series (M3b Q5). `validatedIds` and
 * `deadliftIds` are the e1RM config (E1RM_VALIDATED_EXERCISE_IDS,
 * E1RM_DEADLIFT_EXERCISE_IDS).
 */
export function e1rmSeries(
  workouts: readonly HistoryWorkoutInput[],
  exerciseId: string,
  loadType: LoadType,
  validatedIds: ReadonlySet<string>,
  deadliftIds: ReadonlySet<string>,
): E1rmPoint[] {
  const validation = e1rmValidation(exerciseId, validatedIds);
  const deadliftNote = e1rmDeadliftNote(exerciseId, deadliftIds);
  const points: (E1rmPoint & Moment)[] = [];
  for (const w of workouts) {
    const sets = w.entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
    const best = bestE1rm(sets, loadType, validation, deadliftNote);
    const set = best === null ? undefined : sets[best.setIndex];
    if (best === null || set === undefined) continue;
    points.push({
      workoutId: w.id,
      date: w.date,
      startTime: w.startTime,
      set,
      estimate: best.estimate,
      isLowerBound: best.isLowerBound,
    });
  }
  return points.sort(chronological).map(({ workoutId, date, set, estimate, isLowerBound }) => ({
    workoutId,
    date,
    set,
    estimate,
    isLowerBound,
  }));
}

// Personal records per exercise (M3b plan §2). Descriptive: records are what
// was logged, so no evidence level applies; e1RM records carry their Estimate.
import type { Confidence, Estimate } from '../../types/quality.ts';
import type { LoadType } from '../../types/strength.ts';
import { bestE1rm, e1rmDeadliftNote, e1rmValidation, type E1rmSetInput } from './e1rm.ts';

export interface RecordWorkoutInput {
  id: string;
  date: string;
  startTime?: string | undefined;
  entries: readonly { exerciseId: string; sets: readonly E1rmSetInput[] }[];
}

export type PrKind = 'e1rm' | 'loadAtReps' | 'repsAtLoad';

export interface PrEvent {
  workoutId: string;
  date: string;
  kind: PrKind;
  loadKg: number;
  reps: number;
  /** For `e1rm` events. */
  e1rm?: Estimate<number>;
}

export interface LoggedRecord {
  workoutId: string;
  date: string;
  loadKg: number;
  reps: number;
}

export interface ExerciseRecords {
  /** Highest e1RM among the most confident estimates. */
  bestE1rm: (LoggedRecord & { estimate: Estimate<number>; isLowerBound: boolean }) | null;
  /** Best load for each rep count (least assistance for assisted exercises); none for bodyweight. */
  loadAtReps: LoggedRecord[];
  /** Most reps at each load. */
  repsAtLoad: LoggedRecord[];
  /**
   * Records beaten, in date order. A workout's best set is compared with the
   * records as they stood before that workout, so a first session sets
   * records without events.
   */
  events: PrEvent[];
}

const RANK: Record<Confidence, number> = { unknown: 0, low: 1, moderate: 2, high: 3 };

const chronological = (a: RecordWorkoutInput, b: RecordWorkoutInput): number =>
  a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? '');

/** `validatedIds` and `deadliftIds` are the e1RM config (E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS). */
export function exerciseRecords(
  workouts: readonly RecordWorkoutInput[],
  exerciseId: string,
  loadType: LoadType,
  validatedIds: ReadonlySet<string>,
  deadliftIds: ReadonlySet<string>,
): ExerciseRecords {
  const validation = e1rmValidation(exerciseId, validatedIds);
  const deadliftNote = e1rmDeadliftNote(exerciseId, deadliftIds);
  /** True when load `a` beats load `b` for this load type. */
  const betterLoad = (a: number, b: number): boolean => (loadType === 'assisted' ? a < b : a > b);
  const loadAtReps = new Map<number, LoggedRecord>();
  const repsAtLoad = new Map<number, LoggedRecord>();
  let best: ExerciseRecords['bestE1rm'] = null;
  const events: PrEvent[] = [];

  for (const workout of [...workouts].sort(chronological)) {
    const sets = workout.entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
    const counted = sets.filter((s) => s.type !== 'warmup' && s.reps > 0);
    if (counted.length === 0) continue;
    const at = (s: E1rmSetInput): LoggedRecord => ({ workoutId: workout.id, date: workout.date, loadKg: s.loadKg, reps: s.reps });

    // This workout's best set per key, compared with the records before it.
    const sessionLoadAtReps = new Map<number, E1rmSetInput>();
    const sessionRepsAtLoad = new Map<number, E1rmSetInput>();
    for (const s of counted) {
      const l = sessionLoadAtReps.get(s.reps);
      if (l === undefined || betterLoad(s.loadKg, l.loadKg)) sessionLoadAtReps.set(s.reps, s);
      const r = sessionRepsAtLoad.get(s.loadKg);
      if (r === undefined || s.reps > r.reps) sessionRepsAtLoad.set(s.loadKg, s);
    }
    if (loadType !== 'bodyweight') {
      for (const [reps, s] of sessionLoadAtReps) {
        const before = loadAtReps.get(reps);
        if (before !== undefined && betterLoad(s.loadKg, before.loadKg)) {
          events.push({ workoutId: workout.id, date: workout.date, kind: 'loadAtReps', loadKg: s.loadKg, reps });
        }
        if (before === undefined || betterLoad(s.loadKg, before.loadKg)) loadAtReps.set(reps, at(s));
      }
    }
    for (const [loadKg, s] of sessionRepsAtLoad) {
      const before = repsAtLoad.get(loadKg);
      if (before !== undefined && s.reps > before.reps) {
        events.push({ workoutId: workout.id, date: workout.date, kind: 'repsAtLoad', loadKg, reps: s.reps });
      }
      if (before === undefined || s.reps > before.reps) repsAtLoad.set(loadKg, at(s));
    }

    const top = bestE1rm(sets, loadType, validation, deadliftNote);
    if (top !== null) {
      const s = sets[top.setIndex] as E1rmSetInput;
      const rankNew = RANK[top.estimate.confidence];
      const rankOld = best === null ? -1 : RANK[best.estimate.confidence];
      if (best !== null && rankNew >= rankOld && top.estimate.value > best.estimate.value) {
        events.push({ workoutId: workout.id, date: workout.date, kind: 'e1rm', loadKg: s.loadKg, reps: s.reps, e1rm: top.estimate });
      }
      if (best === null || rankNew > rankOld || (rankNew === rankOld && top.estimate.value > best.estimate.value)) {
        best = { ...at(s), estimate: top.estimate, isLowerBound: top.isLowerBound };
      }
    }
  }

  return {
    bestE1rm: best,
    loadAtReps: [...loadAtReps.entries()].sort(([a], [b]) => a - b).map(([, r]) => r),
    repsAtLoad: [...repsAtLoad.entries()].sort(([a], [b]) => a - b).map(([, r]) => r),
    events,
  };
}

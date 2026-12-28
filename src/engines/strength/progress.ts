// Progress flag per exercise, `stall-v1` (M3b plan §2). A heuristic with low
// evidence: "no new record lately" is not proof that progress stopped.
import { EVIDENCE } from '../../evidence/rules.ts';
import type { EvidenceLevel } from '../../types/quality.ts';
import type { LoadType } from '../../types/strength.ts';
import { addDays } from '../calendar.ts';
import { exerciseRecords, type PrKind, type RecordWorkoutInput } from './records.ts';

export const PROGRESS_ALGORITHM_VERSION = 'stall-v1';

export interface ProgressConfig {
  windowWeeks: number;
  minSessions: number;
}

export const DEFAULT_PROGRESS_CONFIG: ProgressConfig = { windowWeeks: 4, minSessions: 3 };

export type ProgressStatus = 'progressing' | 'flat' | 'notEnoughData';

export interface ProgressFlag {
  status: ProgressStatus;
  /** Evidence level of the rule itself. */
  evidence: EvidenceLevel;
  algorithmVersion: string;
  /** First day of the window, YYYY-MM-DD; the window ends `today`. */
  windowStart: string;
  sessionsInWindow: number;
  basis: string;
}

const KIND_TEXT: Record<PrKind, string> = { e1rm: 'e1RM', loadAtReps: 'load at reps', repsAtLoad: 'reps at load' };

/**
 * Progressing: a record was beaten in the last `windowWeeks` (e1RM, load at
 * a rep count, or reps at a load). Flat: at least `minSessions` sessions in
 * the window and no record beaten. Otherwise not enough data.
 * `validatedIds` and `deadliftIds` are the e1RM config
 * (E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS); they do not change
 * which records count, since all sets of one exercise share one class.
 */
export function progressFlag(
  workouts: readonly RecordWorkoutInput[],
  exerciseId: string,
  loadType: LoadType,
  today: string,
  validatedIds: ReadonlySet<string>,
  deadliftIds: ReadonlySet<string>,
  config: ProgressConfig = DEFAULT_PROGRESS_CONFIG,
): ProgressFlag {
  const windowStart = addDays(today, -7 * config.windowWeeks + 1);
  const past = workouts.filter((w) => w.date <= today);
  const sessionsInWindow = past.filter(
    (w) => w.date >= windowStart && w.entries.some((e) => e.exerciseId === exerciseId && e.sets.some((s) => s.type !== 'warmup')),
  ).length;
  const recent = exerciseRecords(past, exerciseId, loadType, validatedIds, deadliftIds).events.filter((e) => e.date >= windowStart);
  const window = `${sessionsInWindow} session${sessionsInWindow === 1 ? '' : 's'} in ${config.windowWeeks} weeks`;

  let status: ProgressStatus;
  let basis: string;
  const last = recent.at(-1);
  if (last !== undefined) {
    status = 'progressing';
    basis = `${window}; new record on ${last.date} (${[...new Set(recent.map((e) => KIND_TEXT[e.kind]))].join(', ')}).`;
  } else if (sessionsInWindow >= config.minSessions) {
    status = 'flat';
    basis = `${window}, no new record (e1RM, load at reps or reps at load).`;
  } else {
    status = 'notEnoughData';
    basis = `${window}; at least ${config.minSessions} needed.`;
  }
  return {
    status,
    evidence: EVIDENCE.progressFlag.level,
    algorithmVersion: PROGRESS_ALGORITHM_VERSION,
    windowStart,
    sessionsInWindow,
    basis: `${basis} Heuristic (${EVIDENCE.progressFlag.level} evidence), ${EVIDENCE.progressFlag.sentence}.`,
  };
}

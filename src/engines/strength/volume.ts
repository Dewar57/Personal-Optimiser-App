// Weekly hard sets per muscle group, `strength-volume-v1` (M3b plan §2).
// Counts are arithmetic on logged sets, not physiological estimates.
// Fractional counting: direct sets 1, indirect sets 0.5 (pelland-2026).
// Conventions, not findings (docs/evidence/strength.md): the 4-RIR hard-set
// threshold, and counting drop sets like working sets.
import { addDays, weekStartOf } from '../calendar.ts';
import { MUSCLE_GROUPS, type Effort, type MuscleGroup, type SetType } from '../../types/strength.ts';
import { hardness, rirFromEffort } from './effort.ts';

export const VOLUME_ALGORITHM_VERSION = 'strength-volume-v1';

export interface VolumeConfig {
  /** A set at this RIR or less is hard (M3b Q1: 4, a convention with no cited threshold; adjustable). */
  hardSetMaxRir: number;
  /** Weight of an indirect set (pelland-2026: 0.5 fit best). */
  indirectSetWeight: number;
}

export const DEFAULT_VOLUME_CONFIG: VolumeConfig = { hardSetMaxRir: 4, indirectSetWeight: 0.5 };

export interface VolumeWorkoutInput {
  id: string;
  date: string;
  entries: readonly { exerciseId: string; sets: readonly { type: SetType; effort: Effort }[] }[];
}

export interface VolumeExerciseInput {
  id: string;
  muscles: { direct: readonly MuscleGroup[]; indirect: readonly MuscleGroup[] };
}

export interface MuscleWeek {
  /** Hard sets of exercises that train this muscle directly. */
  directSets: number;
  /** Hard sets of exercises that train it indirectly. */
  indirectSets: number;
  /** directSets + indirectSetWeight × indirectSets. */
  fractionalSets: number;
  /** Working and drop sets with no usable effort, weighted the same way; never assumed hard. */
  effortUnknownSets: number;
  /** Workouts with at least one working or drop set training it directly. */
  sessions: number;
}

export interface VolumeWeek {
  /** Monday, YYYY-MM-DD. */
  weekStart: string;
  /** Sunday, YYYY-MM-DD. */
  weekEnd: string;
  muscles: Record<MuscleGroup, MuscleWeek>;
  /** Working and drop sets of exercises that are unknown or have no muscles mapped. */
  unmappedSets: number;
}

export interface WeeklyVolume {
  algorithmVersion: string;
  config: VolumeConfig;
  weeks: VolumeWeek[];
}

const emptyMuscles = (): Record<MuscleGroup, MuscleWeek> =>
  Object.fromEntries(
    MUSCLE_GROUPS.map((m) => [m, { directSets: 0, indirectSets: 0, fractionalSets: 0, effortUnknownSets: 0, sessions: 0 }]),
  ) as Record<MuscleGroup, MuscleWeek>;

/**
 * Calendar weeks (Monday to Sunday) from the week of `from` to the week of
 * `to`, empty weeks included. Only workouts dated `from`…`to` count.
 */
export function weeklyVolume(
  workouts: readonly VolumeWorkoutInput[],
  exercises: readonly VolumeExerciseInput[],
  from: string,
  to: string,
  config: VolumeConfig = DEFAULT_VOLUME_CONFIG,
): WeeklyVolume {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const weeks = new Map<string, VolumeWeek>();
  for (let start = weekStartOf(from); start <= to; start = addDays(start, 7)) {
    weeks.set(start, { weekStart: start, weekEnd: addDays(start, 6), muscles: emptyMuscles(), unmappedSets: 0 });
  }

  for (const workout of workouts) {
    if (workout.date < from || workout.date > to) continue;
    const week = weeks.get(weekStartOf(workout.date));
    if (week === undefined) continue;
    const trainedDirectly = new Set<MuscleGroup>();
    for (const entry of workout.entries) {
      const exercise = byId.get(entry.exerciseId);
      // Convention: drop sets count like working sets (strength-volume-v1); only warm-ups are excluded.
      const counted = entry.sets.filter((s) => s.type !== 'warmup');
      if (counted.length === 0) continue;
      if (exercise === undefined || exercise.muscles.direct.length + exercise.muscles.indirect.length === 0) {
        week.unmappedSets += counted.length;
        continue;
      }
      exercise.muscles.direct.forEach((m) => trainedDirectly.add(m));
      for (const set of counted) {
        const kind = hardness(rirFromEffort(set.effort), config.hardSetMaxRir);
        if (kind === 'notHard') continue;
        for (const [muscles, weight, isDirect] of [
          [exercise.muscles.direct, 1, true],
          [exercise.muscles.indirect, config.indirectSetWeight, false],
        ] as const) {
          for (const m of muscles) {
            const mw = week.muscles[m];
            if (kind === 'unknown') {
              mw.effortUnknownSets += weight;
            } else {
              if (isDirect) mw.directSets += 1;
              else mw.indirectSets += 1;
              mw.fractionalSets += weight;
            }
          }
        }
      }
    }
    trainedDirectly.forEach((m) => (week.muscles[m].sessions += 1));
  }

  return { algorithmVersion: VOLUME_ALGORITHM_VERSION, config, weeks: [...weeks.values()] };
}

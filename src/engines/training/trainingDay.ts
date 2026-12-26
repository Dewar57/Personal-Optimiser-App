// Whether a day was a training day, `training-day-v1` (M3g plan §3). The rules
// are conventions (docs/evidence/strength.md, Conventions: training day). The
// result is an input of the targets and the weekly averages, so it is a
// `Reading`, never an `Estimate`. It says nothing about how hard a day was.
import { MISSING, type Reading } from '../../types/quality.ts';

export const TRAINING_DAY_VERSION = 'training-day-v1';

export interface TrainingDayInput {
  /** The day, YYYY-MM-DD. */
  date: string;
  /** The current local date where the user is, YYYY-MM-DD; also when a past day is shown. */
  currentDate: string;
  /** A workout is logged on the day. */
  hasWorkout: boolean;
  /** The manual mark: training, rest, or `null` for none. */
  mark: boolean | null;
  /** The day of the first logged workout, YYYY-MM-DD; `null` without any. */
  firstWorkoutDate: string | null;
}

/**
 * The first rule that fits decides:
 * 1. a logged workout: training, whatever the mark says;
 * 2. a manual mark: as marked;
 * 3. the current day (or a later one): not known, because it is not over;
 * 4. a past day from the first logged workout on: rest, assumed;
 * 5. an earlier day: not known.
 */
export function trainingDay({
  date,
  currentDate,
  hasWorkout,
  mark,
  firstWorkoutDate,
}: TrainingDayInput): Reading<boolean> {
  if (hasWorkout) return { value: true, quality: 'measured', source: 'workout-log' };
  if (mark !== null) return { value: mark, quality: 'measured', source: 'manual' };
  if (date >= currentDate) return MISSING;
  if (firstWorkoutDate !== null && date >= firstWorkoutDate) {
    return { value: false, quality: 'assumed', source: 'default' };
  }
  return MISSING;
}

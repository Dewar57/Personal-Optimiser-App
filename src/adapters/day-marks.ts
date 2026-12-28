// What is logged on a day, for the pyramids of the week strip (design step 1,
// §5). A mark means "logged" and nothing more: no score (AGENTS rule 6).
import type { DayLog } from '../storage/schema/dayLog.ts';
import { isPresent } from '../types/quality.ts';

/**
 * The steps of the pyramid from the base up, in Kuba's order (D37). Sleep joins
 * as the base with the first night (design step 6); sleep typed into old day
 * logs is no such night.
 */
export const DAY_MARK_AREAS = ['food', 'training', 'body'] as const;
export type DayMarkArea = (typeof DAY_MARK_AREAS)[number];

export type DayMarks = Readonly<Record<DayMarkArea, boolean>>;

export interface DayMarksInput {
  /** The days asked for. */
  dates: readonly string[];
  logs: readonly Pick<DayLog, 'date' | 'intakeKcal' | 'weightKg'>[];
  /** The days with a food entry. */
  foodDates: readonly string[];
  /** The days with a logged workout; the mark "Training" in the day log does not count. */
  workoutDates: readonly string[];
  /** The days with a tape measurement; a waist in an old day log does not count. */
  measuredDates: readonly string[];
}

export function dayMarks({ dates, logs, foodDates, workoutDates, measuredDates }: DayMarksInput): ReadonlyMap<string, DayMarks> {
  return new Map(
    dates.map((date) => {
      const log = logs.find((l) => l.date === date);
      return [
        date,
        {
          food: foodDates.includes(date) || (log !== undefined && isPresent(log.intakeKcal)),
          training: workoutDates.includes(date),
          body: measuredDates.includes(date) || (log !== undefined && isPresent(log.weightKg)),
        },
      ];
    }),
  );
}

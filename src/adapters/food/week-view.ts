// The seven days of the week strip on Food: what was eaten, where it comes
// from and the target of each day (design step 2, §5).
import { addDays } from '../../engines/calendar.ts';
import { TDEE_WINDOW_DAYS } from '../../engines/energy/tdee-regression-v2/config.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import type { EnergyGoal } from '../../storage/schema/energyGoal.ts';
import type { EnergySettings } from '../../storage/schema/settings.ts';
import type { Estimate } from '../../types/quality.ts';
import { kcalTargetOn, type FoodLog } from '../energy-view.ts';
import { dayIntake, type DayIntake } from './day-intake.ts';

export interface FoodWeekDay extends DayIntake {
  /** As the Food card of that day shows it; null without a TDEE. */
  target: Estimate<number> | null;
}

export interface FoodWeekInput {
  /** The Monday. */
  week: string;
  /** The current local date where the user is. */
  today: string;
  /** Logs and entries at least from `firstDayFor(week)` to the end of the week. */
  logs: readonly DayLog[];
  food: FoodLog;
  energySettings: EnergySettings;
  goals: readonly EnergyGoal[];
}

/** The first day that the targets of a week look at. */
export const firstDayFor = (week: string): string => addDays(week, 1 - TDEE_WINDOW_DAYS);

/** The days of the week up to today; a future day is not in it. */
export function buildFoodWeek({ week, today, logs, food, energySettings, goals }: FoodWeekInput): ReadonlyMap<string, FoodWeekDay> {
  const dates = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(week, i)).filter((date) => date <= today);
  return new Map(
    dates.map((date) => [
      date,
      {
        ...dayIntake({
          date,
          today,
          log: logs.find((l) => l.date === date),
          entries: food.entries.filter((e) => e.date === date),
          status: food.days.find((d) => d.date === date)?.status ?? null,
        }),
        target: kcalTargetOn(date, logs, energySettings, goals, food),
      },
    ]),
  );
}

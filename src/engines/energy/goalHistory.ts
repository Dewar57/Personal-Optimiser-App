// Dated goals (M3g plan §4.5, roadmap decision 46): a new goal must not change
// the targets of past days. Pure lookup, no formula, so no algorithm version.

export interface Goal {
  /** Daily kcal relative to the TDEE; above 0 is a bulk. */
  goalOffsetKcal: number;
  proteinGPerKgRange: [number, number];
}

/** A goal that is valid from `date` until the next change. */
export interface GoalChange extends Goal {
  date: string;
}

/**
 * The goal of a day: the latest change on or before it, otherwise the goal
 * `before` the first change (the one in the energy settings). `changes` can be
 * in any order.
 */
export function goalOn(date: string, changes: readonly GoalChange[], before: Goal): Goal {
  let latest: GoalChange | null = null;
  for (const change of changes) {
    if (change.date <= date && (latest === null || change.date > latest.date)) latest = change;
  }
  const { goalOffsetKcal, proteinGPerKgRange } = latest ?? before;
  return { goalOffsetKcal, proteinGPerKgRange };
}

/** The day of the first change after `date`, where a goal valid from `date` ends; null when there is none. */
export function nextChangeDate(date: string, changes: readonly GoalChange[]): string | null {
  return changes.reduce<string | null>((next, c) => (c.date > date && (next === null || c.date < next) ? c.date : next), null);
}

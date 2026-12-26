import { goalOn, type Goal } from '../../engines/energy/goalHistory.ts';
import { ENERGY_GOAL_SCHEMA_VERSION, EnergyGoalSchema, type EnergyGoal } from '../../storage/schema/energyGoal.ts';
import { fmtSigned } from '../energy/format.ts';
import { parseDecimal } from '../log/parseNumber.ts';

/** Everything the goal form is filled from. */
export interface GoalHistory {
  /** The goal before the first change, from the energy settings. */
  before: Goal;
  /** Ascending by date. */
  changes: readonly EnergyGoal[];
  today: string;
}

/**
 * Only what the owner changed; null follows the goal of the chosen day. So a
 * goal that arrives from another device while the protein is being typed is
 * not written back to its old value.
 */
export interface GoalForm {
  validFrom: string | null;
  goalOffsetKcal: number | null;
  /** As typed. */
  proteinLow: string | null;
  proteinHigh: string | null;
}

export type ShownGoal = { [K in keyof GoalForm]: NonNullable<GoalForm[K]> };

export const emptyGoalForm = (): GoalForm => ({ validFrom: null, goalOffsetKcal: null, proteinLow: null, proteinHigh: null });

/** What the fields show. */
export function shownGoal(form: GoalForm, { before, changes, today }: GoalHistory): ShownGoal {
  const validFrom = form.validFrom ?? today;
  const goal = goalOn(validFrom, changes, before);
  return {
    validFrom,
    goalOffsetKcal: form.goalOffsetKcal ?? goal.goalOffsetKcal,
    proteinLow: form.proteinLow ?? String(goal.proteinGPerKgRange[0]),
    proteinHigh: form.proteinHigh ?? String(goal.proteinGPerKgRange[1]),
  };
}

export type GoalResult =
  /** `goal` is null when the chosen day already has it, so there is nothing to save. */
  { ok: true; goal: EnergyGoal | null } | { ok: false; errors: Record<string, string> };

/** Parses and validates the form. A future start date is refused (M3g plan Q12). */
export function buildGoal(form: GoalForm, history: GoalHistory): GoalResult {
  const shown = shownGoal(form, history);
  const errors: Record<string, string> = {};
  if (shown.validFrom > history.today) errors['date'] = 'A goal can start today or earlier, not in the future';
  const num = (field: string, input: string): number => {
    const v = parseDecimal(input);
    if (typeof v === 'number') return v;
    errors[field] = v === null ? 'Required' : 'Enter a number, e.g. 1.6';
    return NaN;
  };
  const range: [number, number] = [num('proteinGPerKgRange.0', shown.proteinLow), num('proteinGPerKgRange.1', shown.proteinHigh)];
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const parsed = EnergyGoalSchema.safeParse({
    date: shown.validFrom,
    goalOffsetKcal: shown.goalOffsetKcal,
    proteinGPerKgRange: range,
    schemaVersion: ENERGY_GOAL_SCHEMA_VERSION,
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) errors[issue.path.join('.')] ??= issue.message;
    return { ok: false, errors };
  }
  const goal = parsed.data;
  const now = goalOn(goal.date, history.changes, history.before);
  const same =
    now.goalOffsetKcal === goal.goalOffsetKcal && now.proteinGPerKgRange.every((v, i) => v === goal.proteinGPerKgRange[i]);
  return { ok: true, goal: same ? null : goal };
}

/** The history with the change of a day replaced or, with null, taken out. */
export function withChange(history: GoalHistory, date: string, change: EnergyGoal | null): GoalHistory {
  const changes = history.changes.filter((c) => c.date !== date);
  if (change !== null) changes.push(change);
  return { ...history, changes: changes.sort((a, b) => (a.date < b.date ? -1 : 1)) };
}

/** Label in kcal/day, the value the target uses (review-fixes plan §9 F1). */
export function goalLabel(offsetKcal: number): string {
  if (offsetKcal === 0) return 'Maintain: 0 kcal/day';
  return `${offsetKcal < 0 ? 'Lose' : 'Gain'}: ${fmtSigned(offsetKcal)} kcal/day`;
}

const gPerKg = (v: number): string => (Number.isInteger(v) ? v.toFixed(1) : String(v));

/** Both parts of a goal in one line, for the list of changes. */
export function goalText({ goalOffsetKcal, proteinGPerKgRange: [low, high] }: Goal): string {
  return `${goalLabel(goalOffsetKcal)} · protein ${gPerKg(low)}–${gPerKg(high)} g/kg`;
}

import { describe, expect, it } from 'vitest';
import type { EnergyGoal } from '../../storage/schema/energyGoal.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { maintain } from '../../test/logRefitFixtures.ts';
import { buildGoal, emptyGoalForm, goalText, shownGoal, withChange, type GoalForm, type GoalHistory } from './goalForm.ts';

const TODAY = '2026-12-26';
// −550 kcal, 1.6–2.0 g/kg, then maintain from 20 December.
const history: GoalHistory = { before: DEFAULT_ENERGY_SETTINGS, changes: [maintain], today: TODAY };
const form = (patch: Partial<GoalForm> = {}): GoalForm => ({ ...emptyGoalForm(), ...patch });

describe('goal form', () => {
  it('shows the goal of the chosen day, today by default', () => {
    expect(shownGoal(form(), history)).toEqual({ validFrom: TODAY, goalOffsetKcal: 0, proteinLow: '1.6', proteinHigh: '2' });
    expect(shownGoal(form({ validFrom: '2026-12-19' }), history).goalOffsetKcal).toBe(-550);
  });

  it('has nothing to save while the goal is that of the day, typed again or not', () => {
    for (const patch of [{}, { goalOffsetKcal: 0 }, { proteinLow: '1,60' }, { validFrom: '2026-12-10' }]) {
      expect(buildGoal(form(patch), history)).toEqual({ ok: true, goal: null });
    }
  });

  it('keeps the part not touched as it was on the chosen day', () => {
    // Protein changed from before the switch to maintain: that week stays a cut.
    expect(buildGoal(form({ validFrom: '2026-12-10', proteinHigh: '2,2' }), history)).toEqual({
      ok: true,
      goal: { date: '2026-12-10', goalOffsetKcal: -550, proteinGPerKgRange: [1.6, 2.2], schemaVersion: 1 },
    });
  });

  it('takes a start date of today or earlier and refuses a later one', () => {
    const goal = { goalOffsetKcal: 275 };
    expect(buildGoal(form(goal), history)).toMatchObject({ ok: true, goal: { date: TODAY, goalOffsetKcal: 275 } });
    expect(buildGoal(form({ ...goal, validFrom: '2025-01-01' }), history)).toMatchObject({ ok: true, goal: { date: '2025-01-01' } });
    expect(buildGoal(form({ ...goal, validFrom: '2026-12-27' }), history)).toEqual({
      ok: false,
      errors: { date: 'A goal can start today or earlier, not in the future' },
    });
  });

  it('reports protein that is missing, no number, out of bounds or descending', () => {
    const errorsOf = (patch: Partial<GoalForm>) => {
      const result = buildGoal(form(patch), history);
      return result.ok ? null : result.errors;
    };
    expect(errorsOf({ proteinLow: 'a', proteinHigh: '' })).toEqual({
      'proteinGPerKgRange.0': 'Enter a number, e.g. 1.6',
      'proteinGPerKgRange.1': 'Required',
    });
    expect(errorsOf({ proteinHigh: '9' })).toEqual({ 'proteinGPerKgRange.1': 'must be at most 3.5 g/kg' });
    expect(errorsOf({ proteinLow: '2.2' })).toEqual({ proteinGPerKgRange: 'protein range must be ascending' });
  });

  it('replaces or takes out the change of a day, keeping the order', () => {
    const early: EnergyGoal = { ...maintain, date: '2026-12-01', goalOffsetKcal: 275 };
    const both = withChange(history, early.date, early);
    expect(both.changes).toEqual([early, maintain]);
    expect(withChange(both, early.date, { ...early, goalOffsetKcal: -275 }).changes[0]?.goalOffsetKcal).toBe(-275);
    expect(withChange(both, maintain.date, null).changes).toEqual([early]);
  });

  it('writes a goal in one line', () => {
    expect(goalText({ goalOffsetKcal: -550, proteinGPerKgRange: [1.75, 2] })).toBe('Lose: −550 kcal/day · protein 1.75–2.0 g/kg');
  });
});

import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { EnergyGoalSchema, type EnergyGoal } from '../schema/energyGoal.ts';
import { parseOrThrow } from '../validation.ts';

/** Goal changes (M3g plan §2). The goal before the first one is in the energy settings. */
export interface EnergyGoalRepo {
  /** All goal changes, ascending by date. */
  all(): Promise<EnergyGoal[]>;
  /** Validates, then inserts or replaces the change of its day. With `edit`, fails when the record is no longer the one edited (`ChangedMeanwhileError`). */
  put(goal: EnergyGoal, edit?: EditBase<EnergyGoal>): Promise<void>;
  delete(date: string): Promise<void>;
}

export function createEnergyGoalRepo(db: PoeDb): EnergyGoalRepo {
  return {
    all: () => db.energyGoals.orderBy('date').toArray(),
    put: async (goal, edit) => {
      const valid = parseOrThrow(EnergyGoalSchema, goal, `Goal from ${goal.date}`);
      await db.transaction('rw', db.energyGoals, db.syncConflicts, async () => {
        await checkEdit(db, 'energyGoals', valid.date, { mine: valid, stored: await db.energyGoals.get(valid.date), edit });
        await db.energyGoals.put(valid);
      });
    },
    delete: (date) => db.energyGoals.delete(date),
  };
}

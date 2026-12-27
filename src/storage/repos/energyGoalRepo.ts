import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { EnergyGoalSchema, type EnergyGoal } from '../schema/energyGoal.ts';
import { deleteWithUndo, type Deleted } from '../undo.ts';
import { parseOrThrow } from '../validation.ts';

/** Goal changes (M3g plan §2). The goal before the first one is in the energy settings. */
export interface EnergyGoalRepo {
  /** All goal changes, ascending by date. */
  all(): Promise<EnergyGoal[]>;
  /** Validates, then inserts or replaces the change of its day. With `edit`, fails when the record is no longer the one edited (`ChangedMeanwhileError`). */
  put(goal: EnergyGoal, edit?: EditBase<EnergyGoal>): Promise<void>;
  /** Null when the day has no change. */
  delete(date: string): Promise<Deleted<EnergyGoal> | null>;
}

export function createEnergyGoalRepo(db: PoeDb): EnergyGoalRepo {
  const repo: EnergyGoalRepo = {
    all: () => db.energyGoals.orderBy('date').toArray(),
    put: async (goal, edit) => {
      const valid = parseOrThrow(EnergyGoalSchema, goal, `Goal from ${goal.date}`);
      await db.transaction('rw', db.energyGoals, db.syncConflicts, async () => {
        await checkEdit(db, 'energyGoals', valid.date, { mine: valid, stored: await db.energyGoals.get(valid.date), edit });
        await db.energyGoals.put(valid);
      });
    },
    delete: (date) => deleteWithUndo<EnergyGoal>(db, 'energyGoals', date, { putBack: (record) => repo.put(record), uses: [db.syncConflicts] }),
  };
  return repo;
}

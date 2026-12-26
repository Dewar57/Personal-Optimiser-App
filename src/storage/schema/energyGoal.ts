// Dated goals (M3g plan §2 and §4.5). The goal before the first record is the
// one in the energy settings, so this table holds only the changes after it.
import { z } from 'zod';
import { IsoDateSchema } from './primitives.ts';
import { GoalOffsetKcalSchema, ProteinGPerKgRangeSchema } from './settings.ts';

export const ENERGY_GOAL_SCHEMA_VERSION = 1;

/** One per day on which the goal changed; valid from `date` until the next record. */
export const EnergyGoalSchema = z.strictObject({
  date: IsoDateSchema,
  goalOffsetKcal: GoalOffsetKcalSchema,
  proteinGPerKgRange: ProteinGPerKgRangeSchema,
  schemaVersion: z.literal(ENERGY_GOAL_SCHEMA_VERSION),
});

export type EnergyGoal = z.infer<typeof EnergyGoalSchema>;

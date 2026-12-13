import { z } from 'zod';
import { LOAD_TYPES, MUSCLE_GROUPS, SET_TYPES } from '../../types/strength.ts';
import { boundedNumber, IsoDateSchema, LocalTimeSchema, TimeZoneSchema } from './primitives.ts';

export const EXERCISE_SCHEMA_VERSION = 1;
export const WORKOUT_SCHEMA_VERSION = 1;

/** Record ids: random UUIDs, or `seed-…` for the seeded exercise library. */
export const RecordIdSchema = z.string().regex(/^[a-z0-9-]{1,64}$/, 'expected a lowercase id');

export const MuscleGroupSchema = z.enum(MUSCLE_GROUPS);

const muscleList = z
  .array(MuscleGroupSchema)
  .refine((list) => new Set(list).size === list.length, 'muscle listed twice');

export const ExerciseSchema = z
  .strictObject({
    id: RecordIdSchema,
    name: z.string().trim().min(1).max(80),
    loadType: z.enum(LOAD_TYPES),
    /** Direct sets count 1, indirect 0.5 toward weekly volume (pelland-2026). */
    muscles: z.strictObject({ direct: muscleList, indirect: muscleList }),
    archived: z.boolean(),
    origin: z.enum(['seed', 'user']),
    schemaVersion: z.literal(EXERCISE_SCHEMA_VERSION),
  })
  .refine((e) => !e.muscles.direct.some((m) => e.muscles.indirect.includes(m)), {
    error: 'a muscle cannot be both direct and indirect',
    path: ['muscles'],
  });

export type Exercise = z.infer<typeof ExerciseSchema>;

/** Halves allowed (RPE 8.5, RIR 1.5), as on the RIR-based RPE scale. */
const halfStep = (min: number, max: number, unit: string) =>
  boundedNumber(min, max, unit).refine((v) => Number.isInteger(v * 2), `${unit} must be a whole or half number`);

export const EffortSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('rir'), value: halfStep(0, 10, 'RIR') }),
    z.strictObject({ kind: z.literal('rpe'), value: halfStep(1, 10, 'RPE') }),
  ])
  .nullable();

export const StrengthSetSchema = z.strictObject({
  type: z.enum(SET_TYPES),
  /** Lifted, added or assisting load by the exercise's load type; kg. */
  loadKg: boundedNumber(0, 1000, 'kg'),
  reps: z.number().int().min(0).max(100),
  effort: EffortSchema,
});

export const WorkoutSchema = z
  .strictObject({
    id: RecordIdSchema,
    date: IsoDateSchema,
    timeZone: TimeZoneSchema,
    startTime: LocalTimeSchema.optional(),
    endTime: LocalTimeSchema.optional(),
    /** Provenance of every value in the workout (M3b Q10). */
    source: z.enum(['manual', 'hevy-csv']),
    entries: z.array(
      z.strictObject({
        exerciseId: RecordIdSchema,
        note: z.string().max(500).optional(),
        sets: z.array(StrengthSetSchema),
      }),
    ),
    schemaVersion: z.literal(WORKOUT_SCHEMA_VERSION),
  });

export type StrengthSet = z.infer<typeof StrengthSetSchema>;
export type Workout = z.infer<typeof WorkoutSchema>;

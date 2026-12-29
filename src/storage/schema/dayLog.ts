import { z } from 'zod';
import { boundedNumber, IsoDateSchema, LocalTimeSchema, TimeZoneSchema } from './primitives.ts';
import { ReadingSchema } from './reading.ts';

export const DAY_LOG_SCHEMA_VERSION = 1;

// Sanity bounds catch typos and unit mix-ups; they are not physiology.
export const WeightKgSchema = boundedNumber(30, 300, 'kg');
export const WaistCmSchema = boundedNumber(40, 200, 'cm');
const AlcoholUnitsSchema = boundedNumber(0, 50, 'units');
export const IntakeKcalSchema = boundedNumber(0, 15000, 'kcal');

const TrainingSessionSchema = z.strictObject({
  durationMin: boundedNumber(1, 600, 'min'),
  type: z.enum(['strength', 'cardio', 'mixed', 'other']),
  rpe: boundedNumber(1, 10, 'RPE'),
});

/** Spec §4 DayLog. Fields for later milestones are optional. */
export const DayLogSchema = z.strictObject({
  date: IsoDateSchema,
  timeZone: TimeZoneSchema,
  sleep: z
    .strictObject({
      onset: LocalTimeSchema,
      wake: LocalTimeSchema,
      quality: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
    })
    .optional(),
  weightKg: ReadingSchema(WeightKgSchema),
  waistCm: ReadingSchema(WaistCmSchema).optional(),
  intakeKcal: ReadingSchema(IntakeKcalSchema),
  /** The manual mark (C2); null = none. A logged workout wins over it (`training-day-v1`). */
  isTrainingDay: z.boolean().nullable(),
  training: z.array(TrainingSessionSchema).optional(),
  goalMode: z.enum(['cut', 'maintain', 'bulk']).optional(),
  caffeine: z.array(z.strictObject({ time: LocalTimeSchema, mg: boundedNumber(1, 1000, 'mg') })).optional(),
  meals: z.strictObject({ first: LocalTimeSchema.optional(), last: LocalTimeSchema.optional() }).optional(),
  light: z
    .strictObject({
      morningOutdoorMin: boundedNumber(0, 1440, 'min').optional(),
      evening: z.enum(['bright', 'dim', 'filtered']).optional(),
    })
    .optional(),
  flags: z
    .strictObject({
      sick: z.boolean().optional(),
      travel: z.boolean().optional(),
      /** Typed in before M3g; alcohol now comes from the food log. Kept, never converted. */
      alcoholUnits: AlcoholUnitsSchema.optional(),
    })
    .optional(),
  measured: z
    .strictObject({
      cbtMin: LocalTimeSchema.optional(),
      restingHr: boundedNumber(25, 220, 'bpm').optional(),
      hrvMs: boundedNumber(1, 500, 'ms').optional(),
    })
    .optional(),
  schemaVersion: z.literal(DAY_LOG_SCHEMA_VERSION),
});

export type DayLog = z.infer<typeof DayLogSchema>;

/**
 * Strength as sketched in day logs before Dexie schema v2. Nothing in the app
 * wrote it, but schema v1 allowed it, so v1 databases and backups may hold it.
 * Schema v2 moves it into the exercises and workouts tables (M3b Q7).
 */
export const LegacyStrengthSchema = z.array(
  z.strictObject({
    exercise: z.string().trim().min(1),
    sets: z.array(
      z.strictObject({
        loadKg: boundedNumber(0, 1000, 'kg'),
        reps: z.number().int().min(0).max(100),
        rpe: boundedNumber(1, 10, 'RPE').optional(),
        rir: z.number().int().min(0).max(10).optional(),
      }),
    ),
  }),
);

/** A day log as Dexie schema v1 and backup version 1 allowed it. */
export const DayLogV1Schema = z.strictObject({ ...DayLogSchema.shape, strength: LegacyStrengthSchema.optional() });

export type DayLogV1 = z.infer<typeof DayLogV1Schema>;

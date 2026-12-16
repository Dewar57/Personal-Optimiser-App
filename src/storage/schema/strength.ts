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
    /** Rest after a set, s; absent or null uses the default (M3c, Kuba 2026-12-16). */
    restSec: z.number().int().min(0).max(900).nullable().optional(),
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

/**
 * Entries sharing a `supersetGroup` form one superset (spec D27). Optional, so
 * workouts stored before schema v3 stay valid without a rewrite.
 */
export const SupersetGroupSchema = z.number().int().min(0).max(99).nullable().optional();

/** Superset groups must be adjacent runs of at least two entries. */
export function supersetIssues(entries: readonly { supersetGroup?: number | null | undefined }[]): string | null {
  const seen = new Set<number>();
  for (let i = 0; i < entries.length; i += 1) {
    const g = entries[i]?.supersetGroup ?? null;
    if (g === null) continue;
    const prev = entries[i - 1]?.supersetGroup ?? null;
    if (prev === g) continue;
    if (seen.has(g)) return `superset ${g} is split; its exercises must be next to each other`;
    seen.add(g);
    if ((entries[i + 1]?.supersetGroup ?? null) !== g) return `superset ${g} has only one exercise`;
  }
  return null;
}

/**
 * Keeps superset groups valid: each group one adjacent run of two or more.
 * A later run of a group already seen, and a run of one, are ungrouped.
 */
export function normalizeGroups<T extends { supersetGroup?: number | null | undefined }>(entries: readonly T[]): T[] {
  const out = entries.map((e) => ({ ...e }));
  const seen = new Set<number>();
  let i = 0;
  while (i < out.length) {
    const g = out[i]?.supersetGroup ?? null;
    let j = i + 1;
    while (j < out.length && g !== null && (out[j]?.supersetGroup ?? null) === g) j += 1;
    if (g !== null && (j - i < 2 || seen.has(g))) {
      for (let k = i; k < j; k += 1) {
        const e = out[k];
        if (e !== undefined) e.supersetGroup = null;
      }
    }
    if (g !== null) seen.add(g);
    i = j;
  }
  return out;
}

const supersetRefine = (list: readonly { supersetGroup?: number | null | undefined }[], ctx: z.RefinementCtx) => {
  const message = supersetIssues(list);
  if (message !== null) ctx.addIssue({ code: 'custom', message });
};

const WorkoutEntrySchema = z.strictObject({
  exerciseId: RecordIdSchema,
  note: z.string().max(500).optional(),
  supersetGroup: SupersetGroupSchema,
  sets: z.array(StrengthSetSchema),
});

const workoutShape = {
  date: IsoDateSchema,
  timeZone: TimeZoneSchema,
  startTime: LocalTimeSchema.optional(),
  endTime: LocalTimeSchema.optional(),
  /** Provenance of every value in the workout (M3b Q10). */
  source: z.enum(['manual', 'hevy-csv']),
};

export const WorkoutSchema = z.strictObject({
  id: RecordIdSchema,
  ...workoutShape,
  entries: z.array(WorkoutEntrySchema).superRefine(supersetRefine),
  schemaVersion: z.literal(WORKOUT_SCHEMA_VERSION),
});

export type StrengthSet = z.infer<typeof StrengthSetSchema>;
export type Workout = z.infer<typeof WorkoutSchema>;
export type WorkoutEntry = Workout['entries'][number];

// ---- Routines (M3c) ----------------------------------------------------------

export const ROUTINE_SCHEMA_VERSION = 1;

export const RoutineItemSchema = z
  .strictObject({
    exerciseId: RecordIdSchema,
    sets: z.number().int().min(1).max(20),
    repsMin: z.number().int().min(1).max(100),
    repsMax: z.number().int().min(1).max(100),
    /** Planned reps in reserve; shown as RPE (10 − RIR) when effort input is RPE. */
    targetRir: halfStep(0, 10, 'RIR').nullable(),
    restSec: z.number().int().min(0).max(900).nullable(),
    supersetGroup: SupersetGroupSchema,
    note: z.string().max(500).optional(),
  })
  .refine((i) => i.repsMin <= i.repsMax, { error: 'reps range must be ascending', path: ['repsMax'] });

export const RoutineSchema = z.strictObject({
  id: RecordIdSchema,
  name: z.string().trim().min(1).max(80),
  archived: z.boolean(),
  items: z.array(RoutineItemSchema).superRefine(supersetRefine),
  schemaVersion: z.literal(ROUTINE_SCHEMA_VERSION),
});

export type Routine = z.infer<typeof RoutineSchema>;
export type RoutineItem = z.infer<typeof RoutineItemSchema>;

// ---- Workout draft (M3c) -----------------------------------------------------

export const DRAFT_SCHEMA_VERSION = 1;
export const DRAFT_ID = 'active';

/** A set in the logger: `done` once its ✓ was tapped; only done sets are saved. */
export const DraftSetSchema = StrengthSetSchema.extend({ done: z.boolean() });

/**
 * The workout being logged; at most one, saved after every change. Not backed
 * up (M3c Q5). Becomes a Workout, with a new id, when finished.
 */
export const WorkoutDraftSchema = z.strictObject({
  id: z.literal(DRAFT_ID),
  ...workoutShape,
  startTime: LocalTimeSchema,
  routineId: RecordIdSchema.nullable(),
  entries: z
    .array(WorkoutEntrySchema.extend({ sets: z.array(DraftSetSchema) }))
    .superRefine(supersetRefine),
  /** Running rest timer: the instant ✓ was tapped (epoch ms) and its length. */
  rest: z
    .strictObject({
      startedAtMs: z.number().int().min(0),
      durationSec: z.number().int().min(0).max(900),
    })
    .nullable(),
  schemaVersion: z.literal(DRAFT_SCHEMA_VERSION),
});

export type WorkoutDraft = z.infer<typeof WorkoutDraftSchema>;
export type DraftSet = z.infer<typeof DraftSetSchema>;
export type DraftEntry = WorkoutDraft['entries'][number];

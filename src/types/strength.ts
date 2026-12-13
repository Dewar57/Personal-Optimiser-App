// Shared strength vocabulary (spec D14, M3b plan). Storage schemas and the
// strength engines both build on these lists.

/** Muscle groups for weekly volume (M3b Q3: 17 groups). */
export const MUSCLE_GROUPS = [
  'chest',
  'lats',
  'upperBack',
  'traps',
  'frontDelts',
  'sideDelts',
  'rearDelts',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'lowerBack',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'calves',
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

/**
 * How `loadKg` is meant: `external` is the weight lifted; `bodyweight` has no
 * added load; `bodyweightPlus` is load added to body weight (weighted dip);
 * `assisted` is assistance subtracted from body weight (assisted pull-up).
 */
export const LOAD_TYPES = ['external', 'bodyweight', 'bodyweightPlus', 'assisted'] as const;
export type LoadType = (typeof LOAD_TYPES)[number];

/** Set types (M3b Q9). A set to failure is a working set at 0 RIR. */
export const SET_TYPES = ['warmup', 'working', 'drop'] as const;
export type SetType = (typeof SET_TYPES)[number];

/** Effort as typed (M3b Q6): reps in reserve or RPE; null when not logged. */
export type Effort = { kind: 'rir'; value: number } | { kind: 'rpe'; value: number } | null;

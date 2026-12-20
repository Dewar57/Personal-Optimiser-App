// Seed exercise library (M3b Q4). Muscle mappings are conventions, not
// measurements: a muscle is `direct` when the exercise is usually counted as
// training it, `indirect` when it works as a synergist (counted 0.5 in weekly
// volume, pelland-2026). Every mapping is editable in the app.
import type { MuscleGroup, LoadType } from '../../types/strength.ts';
import type { PoeDb } from '../db.ts';
import { markBaselineTransaction } from '../sync/capture.ts';
import { EXERCISE_SCHEMA_VERSION, ExerciseSchema, type Exercise } from '../schema/strength.ts';

type Seed = [name: string, loadType: LoadType, direct: MuscleGroup[], indirect: MuscleGroup[]];

const SEEDS: readonly Seed[] = [
  // Legs
  ['Barbell back squat', 'external', ['quads', 'glutes'], ['adductors', 'lowerBack']],
  ['Barbell front squat', 'external', ['quads'], ['glutes', 'adductors', 'upperBack']],
  ['Hack squat', 'external', ['quads'], ['glutes']],
  ['Leg press', 'external', ['quads', 'glutes'], ['adductors']],
  ['Bulgarian split squat', 'external', ['quads', 'glutes'], ['adductors']],
  ['Walking lunge', 'external', ['quads', 'glutes'], ['adductors', 'hamstrings']],
  ['Leg extension', 'external', ['quads'], []],
  ['Conventional deadlift', 'external', ['glutes', 'hamstrings', 'lowerBack'], ['quads', 'traps', 'forearms']],
  ['Romanian deadlift', 'external', ['hamstrings', 'glutes'], ['lowerBack']],
  ['Barbell hip thrust', 'external', ['glutes'], ['hamstrings']],
  ['Lying leg curl', 'external', ['hamstrings'], []],
  ['Seated leg curl', 'external', ['hamstrings'], []],
  ['Hip adduction machine', 'external', ['adductors'], []],
  ['Standing calf raise', 'external', ['calves'], []],
  ['Seated calf raise', 'external', ['calves'], []],
  ['Back extension', 'bodyweightPlus', ['lowerBack', 'glutes'], ['hamstrings']],
  // Chest
  ['Barbell bench press', 'external', ['chest'], ['triceps', 'frontDelts']],
  ['Incline barbell bench press', 'external', ['chest', 'frontDelts'], ['triceps']],
  ['Dumbbell bench press', 'external', ['chest'], ['triceps', 'frontDelts']],
  ['Incline dumbbell press', 'external', ['chest', 'frontDelts'], ['triceps']],
  ['Machine chest press', 'external', ['chest'], ['triceps', 'frontDelts']],
  ['Cable fly', 'external', ['chest'], ['frontDelts']],
  ['Dip', 'bodyweightPlus', ['chest', 'triceps'], ['frontDelts']],
  ['Push-up', 'bodyweight', ['chest'], ['triceps', 'frontDelts']],
  // Shoulders
  ['Barbell overhead press', 'external', ['frontDelts'], ['triceps', 'sideDelts']],
  ['Seated dumbbell shoulder press', 'external', ['frontDelts'], ['triceps', 'sideDelts']],
  ['Dumbbell lateral raise', 'external', ['sideDelts'], []],
  ['Cable lateral raise', 'external', ['sideDelts'], []],
  ['Reverse pec deck', 'external', ['rearDelts'], ['upperBack']],
  ['Face pull', 'external', ['rearDelts'], ['upperBack', 'traps']],
  // Back
  ['Pull-up', 'bodyweightPlus', ['lats'], ['biceps', 'upperBack']],
  ['Chin-up', 'bodyweightPlus', ['lats'], ['biceps', 'upperBack']],
  ['Assisted pull-up', 'assisted', ['lats'], ['biceps', 'upperBack']],
  ['Lat pulldown', 'external', ['lats'], ['biceps', 'upperBack']],
  ['Barbell row', 'external', ['upperBack', 'lats'], ['biceps', 'rearDelts', 'lowerBack']],
  ['Chest-supported row', 'external', ['upperBack', 'lats'], ['biceps', 'rearDelts']],
  ['Seated cable row', 'external', ['upperBack', 'lats'], ['biceps', 'rearDelts']],
  ['One-arm dumbbell row', 'external', ['lats', 'upperBack'], ['biceps', 'rearDelts']],
  ['Barbell shrug', 'external', ['traps'], ['forearms']],
  // Arms
  ['Barbell curl', 'external', ['biceps'], ['forearms']],
  ['Incline dumbbell curl', 'external', ['biceps'], ['forearms']],
  ['Hammer curl', 'external', ['biceps', 'forearms'], []],
  ['Cable triceps pushdown', 'external', ['triceps'], []],
  ['Overhead cable triceps extension', 'external', ['triceps'], []],
  ['EZ-bar skull crusher', 'external', ['triceps'], []],
  // Core
  ['Cable crunch', 'external', ['abs'], []],
  ['Hanging leg raise', 'bodyweight', ['abs'], []],
];

/** Stable id from the name, so seeds are the same on every device. */
const seedId = (name: string): string =>
  `seed-${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`;

export const SEED_EXERCISES: readonly Exercise[] = SEEDS.map(([name, loadType, direct, indirect]) =>
  ExerciseSchema.parse({
    id: seedId(name),
    name,
    loadType,
    muscles: { direct, indirect },
    archived: false,
    origin: 'seed',
    schemaVersion: EXERCISE_SCHEMA_VERSION,
  }),
);

/**
 * Adds the seed library when the exercise table is empty (first use).
 * Returns the number added. Once the owner has any exercise, it does nothing,
 * so deleted or edited seeds never come back. Seeds are written at sync clock
 * 0 (baseline data): an edit of a seed on any device beats them (D28).
 */
export async function seedExercisesIfEmpty(db: PoeDb): Promise<number> {
  return db.transaction('rw', db.exercises, async (tx) => {
    markBaselineTransaction(tx);
    if ((await db.exercises.count()) > 0) return 0;
    await db.exercises.bulkAdd([...SEED_EXERCISES]);
    return SEED_EXERCISES.length;
  });
}

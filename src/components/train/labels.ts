import { EXERCISE_SCHEMA_VERSION, type Exercise } from '../../storage/schema/strength.ts';
import type { LoadType, MuscleGroup } from '../../types/strength.ts';

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  lats: 'Lats',
  upperBack: 'Upper back',
  traps: 'Traps',
  frontDelts: 'Front delts',
  sideDelts: 'Side delts',
  rearDelts: 'Rear delts',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  abs: 'Abs',
  lowerBack: 'Lower back',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  adductors: 'Adductors',
  calves: 'Calves',
};

export const LOAD_TYPE_LABELS: Record<LoadType, string> = {
  external: 'Weight (kg lifted)',
  bodyweightPlus: 'Bodyweight + added kg',
  bodyweight: 'Bodyweight (reps only)',
  assisted: 'Assisted (kg of assistance)',
};

/** `80` → '80', `82.5` → '82.5', `1.25` → '1.25'. */
export function fmtKg(kg: number): string {
  return String(Math.round(kg * 100) / 100);
}

/** Short load text for a set, by load type. */
export function loadText(loadType: LoadType, loadKg: number): string {
  switch (loadType) {
    case 'external':
      return `${fmtKg(loadKg)} kg`;
    case 'bodyweightPlus':
      return `BW + ${fmtKg(loadKg)} kg`;
    case 'bodyweight':
      return 'BW';
    case 'assisted':
      return `assist − ${fmtKg(loadKg)} kg`;
  }
}

/** A blank user exercise for the editor. */
export function newExercise(id: string): Exercise {
  return {
    id,
    name: '',
    loadType: 'external',
    muscles: { direct: [], indirect: [] },
    archived: false,
    origin: 'user',
    schemaVersion: EXERCISE_SCHEMA_VERSION,
  };
}

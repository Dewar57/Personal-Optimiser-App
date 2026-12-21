import { describe, expect, it } from 'vitest';
import { E1RM_DEADLIFT_EXERCISE_IDS, E1RM_VALIDATED_EXERCISE_IDS } from '../../engines/strength/e1rm.ts';
import { freshDb } from '../../test/db.ts';
import { MUSCLE_GROUPS } from '../../types/strength.ts';
import { createExerciseRepo } from '../repos/exerciseRepo.ts';
import { SEED_EXERCISES, seedExercisesIfEmpty } from './exercises.ts';

describe('seed exercise library', () => {
  it('has about 40 exercises with unique ids and names', () => {
    expect(SEED_EXERCISES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(SEED_EXERCISES.map((e) => e.id)).size).toBe(SEED_EXERCISES.length);
    expect(new Set(SEED_EXERCISES.map((e) => e.name.toLowerCase())).size).toBe(SEED_EXERCISES.length);
  });

  it('trains every muscle group directly at least once', () => {
    const direct = new Set(SEED_EXERCISES.flatMap((e) => e.muscles.direct));
    expect(MUSCLE_GROUPS.filter((m) => !direct.has(m))).toEqual([]);
  });

  it('has every exercise the e1RM equations count as validated (e1rm-v4)', () => {
    const ids = new Set(SEED_EXERCISES.map((e) => e.id));
    expect([...E1RM_VALIDATED_EXERCISE_IDS].filter((id) => !ids.has(id))).toEqual([]);
  });

  it('has every exercise the e1RM deadlift note is configured for, and it is the conventional deadlift (e1rm-v5)', () => {
    const byId = new Map(SEED_EXERCISES.map((e) => [e.id, e.name]));
    expect([...E1RM_DEADLIFT_EXERCISE_IDS].map((id) => byId.get(id))).toEqual(['Conventional deadlift']);
  });

  it('derives stable ids from names', () => {
    expect(SEED_EXERCISES.find((e) => e.name === 'EZ-bar skull crusher')?.id).toBe('seed-ez-bar-skull-crusher');
  });

  it('seeds an empty library once, and never over existing exercises', async () => {
    const db = freshDb();
    expect(await seedExercisesIfEmpty(db)).toBe(SEED_EXERCISES.length);
    expect(await seedExercisesIfEmpty(db)).toBe(0);
    const repo = createExerciseRepo(db);
    await repo.delete('seed-push-up');
    expect(await seedExercisesIfEmpty(db)).toBe(0);
    expect(await repo.get('seed-push-up')).toBeUndefined();
  });
});

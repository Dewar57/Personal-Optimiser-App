import { describe, expect, it } from 'vitest';
import { freshDb } from '../../test/db.ts';
import { DEFAULT_STRENGTH_SETTINGS } from '../schema/settings.ts';
import type { Exercise, Routine, WorkoutDraft } from '../schema/strength.ts';
import { ValidationError } from '../validation.ts';
import { createDraftRepo, workoutFromDraft } from './draftRepo.ts';
import { createExerciseRepo } from './exerciseRepo.ts';
import { createRoutineRepo } from './routineRepo.ts';
import { createSettingsRepo } from './settingsRepo.ts';
import { createWorkoutRepo } from './workoutRepo.ts';

const exercise = (id: string, name: string): Exercise => ({
  id,
  name,
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: [] },
  archived: false,
  origin: 'user',
  schemaVersion: 1,
});

const set = (done: boolean, reps = 10) => ({ type: 'working' as const, loadKg: 40, reps, effort: null, done });

const draft = (entries: WorkoutDraft['entries']): WorkoutDraft => ({
  id: 'active',
  date: '2026-12-16',
  timeZone: 'Europe/Prague',
  startTime: '17:00',
  source: 'manual',
  routineId: null,
  entries,
  rest: null,
  schemaVersion: 1,
});

async function withExercises() {
  const db = freshDb();
  const repo = createExerciseRepo(db);
  await repo.put(exercise('a', 'A'));
  await repo.put(exercise('b', 'B'));
  await repo.put(exercise('c', 'C'));
  return db;
}

describe('routineRepo', () => {
  const routine: Routine = {
    id: 'r1',
    name: 'Push',
    archived: false,
    items: [{ exerciseId: 'a', sets: 3, repsMin: 8, repsMax: 12, targetRir: 2, restSec: null }],
    schemaVersion: 1,
  };

  it('stores, lists by name and deletes', async () => {
    const db = await withExercises();
    const repo = createRoutineRepo(db);
    await repo.put(routine);
    await repo.put({ ...routine, id: 'r0', name: 'legs' });
    expect((await repo.all()).map((r) => r.name)).toEqual(['legs', 'Push']);
    await repo.delete('r0');
    expect((await repo.all()).map((r) => r.id)).toEqual(['r1']);
  });

  it('rejects a routine with an unknown exercise and writes nothing', async () => {
    const db = await withExercises();
    const repo = createRoutineRepo(db);
    await expect(repo.put({ ...routine, items: [{ ...routine.items[0], exerciseId: 'zz' } as Routine['items'][number]] })).rejects.toThrow(
      /unknown exercise zz/,
    );
    expect(await repo.all()).toEqual([]);
  });
});

describe('draftRepo', () => {
  it('saves, reads back and discards the draft', async () => {
    const db = await withExercises();
    const repo = createDraftRepo(db);
    await repo.save(draft([{ exerciseId: 'a', sets: [set(true)] }]));
    expect((await repo.get())?.entries[0]?.sets[0]?.done).toBe(true);
    await repo.discard();
    expect(await repo.get()).toBeUndefined();
  });

  it('survives closing and reopening the database', async () => {
    const db = await withExercises();
    await createDraftRepo(db).save(draft([{ exerciseId: 'a', sets: [set(true)] }]));
    db.close();
    await db.open();
    expect((await createDraftRepo(db).get())?.startTime).toBe('17:00');
  });

  it('finish writes one workout with the done sets and clears the draft', async () => {
    const db = await withExercises();
    const repo = createDraftRepo(db);
    await repo.save(draft([{ exerciseId: 'a', sets: [set(true, 10), set(false, 9), set(true, 8)] }, { exerciseId: 'b', sets: [set(false)] }]));
    const workout = await repo.finish('w1', '18:10');
    expect(workout?.entries).toEqual([
      {
        exerciseId: 'a',
        supersetGroup: null,
        sets: [
          { type: 'working', loadKg: 40, reps: 10, effort: null },
          { type: 'working', loadKg: 40, reps: 8, effort: null },
        ],
      },
    ]);
    expect(await createWorkoutRepo(db).all()).toEqual([workout]);
    expect(await repo.get()).toBeUndefined();
  });

  it('finish with no done set saves nothing and keeps the draft', async () => {
    const db = await withExercises();
    const repo = createDraftRepo(db);
    await repo.save(draft([{ exerciseId: 'a', sets: [set(false)] }]));
    expect(await repo.finish('w1', '18:10')).toBeNull();
    expect(await createWorkoutRepo(db).all()).toEqual([]);
    expect(await repo.get()).toBeDefined();
  });

  it('finish without a draft throws', async () => {
    await expect(createDraftRepo(freshDb()).finish('w1', '18:10')).rejects.toThrow(ValidationError);
  });
});

describe('workoutFromDraft', () => {
  it('ungroups a superset left with one exercise', () => {
    const w = workoutFromDraft(
      draft([
        { exerciseId: 'a', supersetGroup: 0, sets: [set(true)] },
        { exerciseId: 'b', supersetGroup: 0, sets: [set(false)] },
        { exerciseId: 'c', supersetGroup: 1, sets: [set(true)] },
        { exerciseId: 'a', supersetGroup: 1, sets: [set(true)] },
      ]),
      'w1',
      '18:00',
    );
    expect(w?.entries.map((e) => [e.exerciseId, e.supersetGroup])).toEqual([
      ['a', null],
      ['c', 1],
      ['a', 1],
    ]);
  });
});

describe('settingsRepo: strength', () => {
  it('returns the defaults until saved, then the saved settings', async () => {
    const repo = createSettingsRepo(freshDb());
    expect(await repo.getStrength()).toEqual(DEFAULT_STRENGTH_SETTINGS);
    await repo.saveStrength({ ...DEFAULT_STRENGTH_SETTINGS, effortInput: 'rpe', loadStepKg: 1.25 });
    expect((await repo.getStrength()).loadStepKg).toBe(1.25);
    await expect(repo.saveStrength({ ...DEFAULT_STRENGTH_SETTINGS, loadStepKg: 2 as 2.5 })).rejects.toThrow(ValidationError);
  });
});

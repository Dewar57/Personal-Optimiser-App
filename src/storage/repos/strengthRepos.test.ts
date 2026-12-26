import { describe, expect, it } from 'vitest';
import { freshDb } from '../../test/db.ts';
import { exportBackup, parseBackup } from '../backup.ts';
import type { Exercise, Routine, Workout, WorkoutDraft } from '../schema/strength.ts';
import { ValidationError } from '../validation.ts';
import { createDraftRepo } from './draftRepo.ts';
import { createExerciseRepo } from './exerciseRepo.ts';
import { createRoutineRepo } from './routineRepo.ts';
import { createWorkoutRepo } from './workoutRepo.ts';

const exercise = (id: string, name: string): Exercise => ({
  id,
  name,
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: ['triceps'] },
  archived: false,
  origin: 'user',
  schemaVersion: 1,
});

const workout = (id: string, date: string, exerciseId: string, startTime?: string): Workout => ({
  id,
  date,
  timeZone: 'Europe/Prague',
  ...(startTime === undefined ? {} : { startTime }),
  source: 'manual',
  entries: [{ exerciseId, sets: [{ type: 'working', loadKg: 80, reps: 8, effort: { kind: 'rir', value: 2 } }] }],
  schemaVersion: 1,
});

const routine = (id: string, exerciseId: string): Routine => ({
  id,
  name: `Routine ${id}`,
  archived: false,
  items: [{ exerciseId, sets: 3, repsMin: 8, repsMax: 12, targetRir: 2, restSec: null }],
  schemaVersion: 1,
});

const draftWith = (exerciseId: string): WorkoutDraft => ({
  id: 'active',
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  startTime: '17:00',
  source: 'manual',
  routineId: null,
  entries: [{ exerciseId, sets: [{ type: 'working', loadKg: 40, reps: 10, effort: null, done: false }] }],
  rest: null,
  schemaVersion: 1,
});

describe('exerciseRepo', () => {
  it('stores, replaces by id and lists by name', async () => {
    const repo = createExerciseRepo(freshDb());
    await repo.put(exercise('b', 'bench press'));
    await repo.put(exercise('a', 'Arnold press'));
    await repo.put({ ...exercise('b', 'Bench press'), archived: true });
    expect((await repo.all()).map((e) => [e.id, e.name, e.archived])).toEqual([
      ['a', 'Arnold press', false],
      ['b', 'Bench press', true],
    ]);
  });

  it('rejects a duplicate name, ignoring case and spaces', async () => {
    const repo = createExerciseRepo(freshDb());
    await repo.put(exercise('a', 'Bench press'));
    await expect(repo.put(exercise('b', ' bench PRESS'))).rejects.toThrow(/already exists/);
    expect((await repo.all()).length).toBe(1);
  });

  it('rejects an invalid exercise', async () => {
    const repo = createExerciseRepo(freshDb());
    await expect(repo.put({ ...exercise('a', 'Dip'), muscles: { direct: ['chest'], indirect: ['chest'] } })).rejects.toThrow(
      ValidationError,
    );
  });

  it('archives and unarchives; unknown ids fail', async () => {
    const repo = createExerciseRepo(freshDb());
    await repo.put(exercise('a', 'Dip'));
    await repo.setArchived('a', true);
    expect((await repo.get('a'))?.archived).toBe(true);
    await repo.setArchived('a', false);
    expect((await repo.get('a'))?.archived).toBe(false);
    await expect(repo.setArchived('zz', true)).rejects.toThrow(/no exercise zz/);
  });

  it('deletes an unused exercise but refuses one a workout uses', async () => {
    const db = freshDb();
    const repo = createExerciseRepo(db);
    await repo.put(exercise('a', 'Dip'));
    await repo.put(exercise('b', 'Fly'));
    await createWorkoutRepo(db).put(workout('w1', '2026-12-14', 'a'));
    await expect(repo.delete('a')).rejects.toThrow(/used by 1 workout; archive it instead/);
    await repo.delete('b');
    expect((await repo.all()).map((e) => e.id)).toEqual(['a']);
  });

  it('refuses to delete an exercise a routine or the workout in progress uses', async () => {
    const db = freshDb();
    const repo = createExerciseRepo(db);
    await repo.put(exercise('a', 'Dip'));
    await repo.put(exercise('b', 'Fly'));
    await repo.put(exercise('c', 'Row'));
    await createRoutineRepo(db).put(routine('r1', 'a'));
    await createRoutineRepo(db).put(routine('r2', 'a'));
    await createDraftRepo(db).save(draftWith('b'));
    await expect(repo.delete('a')).rejects.toThrow(/used by 2 routines; archive it instead/);
    await expect(repo.delete('b')).rejects.toThrow(/used by the workout in progress; archive it instead/);
    await createWorkoutRepo(db).put(workout('w1', '2026-12-14', 'a'));
    await createDraftRepo(db).save(draftWith('a'));
    await expect(repo.delete('a')).rejects.toThrow(
      /used by 1 workout, 2 routines and the workout in progress; archive it instead/,
    );
    await repo.delete('c');
    await repo.delete('b'); // the draft now uses a only
    expect((await repo.all()).map((e) => e.id)).toEqual(['a']);
    // The backup stays importable: every routine still names an exercise that exists.
    expect(parseBackup(await exportBackup(db, new Date('2026-12-20T12:00:00Z'))).tables.routines).toHaveLength(2);
  });
});

describe('workoutRepo', () => {
  async function setup() {
    const db = freshDb();
    await createExerciseRepo(db).put(exercise('a', 'Dip'));
    return createWorkoutRepo(db);
  }

  it('stores, replaces by id and lists by date then start time', async () => {
    const repo = await setup();
    await repo.put(workout('w3', '2026-12-15', 'a'));
    await repo.put(workout('w2', '2026-12-14', 'a', '18:00'));
    await repo.put(workout('w1', '2026-12-14', 'a', '07:00'));
    await repo.put({ ...workout('w3', '2026-12-16', 'a') });
    expect((await repo.all()).map((w) => w.id)).toEqual(['w1', 'w2', 'w3']);
    expect((await repo.range('2026-12-14', '2026-12-15')).map((w) => w.id)).toEqual(['w1', 'w2']);
  });

  it('rejects a workout with an unknown exercise or an invalid set, and writes nothing', async () => {
    const repo = await setup();
    await expect(repo.put(workout('w1', '2026-12-14', 'nope'))).rejects.toThrow(/unknown exercise nope/);
    const bad = workout('w2', '2026-12-14', 'a');
    bad.entries[0]?.sets.push({ type: 'working', loadKg: 80, reps: -1, effort: null });
    await expect(repo.put(bad)).rejects.toThrow(/entries\.0\.sets\.1\.reps/);
    expect(await repo.all()).toEqual([]);
  });

  it('lists the days with a workout once each, ascending', async () => {
    const repo = await setup();
    expect(await repo.dates()).toEqual([]);
    await repo.put(workout('w1', '2026-12-15', 'a'));
    await repo.put(workout('w2', '2026-12-14', 'a', '18:00'));
    await repo.put(workout('w3', '2026-12-14', 'a', '07:00'));
    expect(await repo.dates()).toEqual(['2026-12-14', '2026-12-15']);
  });

  it('deletes by id', async () => {
    const repo = await setup();
    await repo.put(workout('w1', '2026-12-14', 'a'));
    await repo.delete('w1');
    expect(await repo.get('w1')).toBeUndefined();
  });
});

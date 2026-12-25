// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createExerciseRepo } from '../../storage/repos/exerciseRepo.ts';
import { createWorkoutRepo } from '../../storage/repos/workoutRepo.ts';
import type { Workout } from '../../storage/schema/strength.ts';
import { freshDb } from '../../test/db.ts';
import { buildEditedWorkout, toForm } from './historyForm.ts';
import { TrainScreen } from './TrainScreen.tsx';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

const workout: Workout = {
  id: 'w1',
  date: '2026-12-10',
  timeZone: 'Europe/Prague',
  startTime: '18:00',
  endTime: '19:05',
  source: 'hevy-csv',
  entries: [
    {
      exerciseId: 'pull',
      sets: [
        { type: 'warmup', loadKg: 40, reps: 5, effort: null },
        { type: 'working', loadKg: 25, reps: 8, effort: { kind: 'rpe', value: 8.5 } },
      ],
    },
  ],
  schemaVersion: 1,
};

async function setup(path: string) {
  const db = freshDb();
  await createExerciseRepo(db).put({
    id: 'pull',
    name: 'Pull-up (assisted)',
    loadType: 'assisted',
    muscles: { direct: ['lats'], indirect: [] },
    archived: false,
    origin: 'user',
    schemaVersion: 1,
  });
  await createWorkoutRepo(db).put(workout);
  const user = userEvent.setup();
  render(<TrainScreen db={db} subPath={path} />);
  return { db, user, repo: createWorkoutRepo(db) };
}

describe('History', () => {
  it('lists workouts newest first with the source', async () => {
    await setup('history');
    expect((await screen.findByRole('link', { name: '10.12.2026 18:00' })).getAttribute('href')).toBe('#/train/history/w1');
    expect(screen.getByText(/1 set · imported from Hevy/)).toBeTruthy();
  });

  it('shows a workout with load by type and effort as typed', async () => {
    await setup('history/w1');
    expect(await screen.findByRole('heading', { name: '10.12.2026 18:00–19:05' })).toBeTruthy();
    expect(screen.getByText('assist − 25 kg')).toBeTruthy();
    expect(screen.getByText('RPE 8.5')).toBeTruthy();
    expect(screen.getByText('Warm-up')).toBeTruthy();
  });

  it('edits a set and saves', async () => {
    const { user, repo } = await setup('history/w1');
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    const reps = screen.getByLabelText('Reps, set 2, Pull-up (assisted)');
    await user.clear(reps);
    await user.type(reps, '10');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Workout saved.');
    expect((await repo.get('w1'))?.entries[0]?.sets[1]?.reps).toBe(10);
  });

  it('deletes after confirming', async () => {
    const { user, repo } = await setup('history/w1');
    await user.click(await screen.findByRole('button', { name: 'Delete workout' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await waitFor(async () => {
      expect(await repo.all()).toEqual([]);
    });
  });
});

describe('buildEditedWorkout', () => {
  const forms = workout.entries.map((e) => e.sets.map(toForm));
  const first = forms[0] ?? [];
  const second = first[1];
  if (second === undefined) throw new Error('fixture');

  it('round-trips an unchanged workout', () => {
    expect(buildEditedWorkout(workout, workout.date, forms)).toEqual({ ok: true, workout });
  });

  it('rejects text that is not a number, and impossible values', () => {
    const bad = [[{ ...second, reps: 'ten' }]];
    expect(buildEditedWorkout(workout, workout.date, bad)).toEqual({ ok: false, errors: ['exercise 1, set 1 reps: not a number'] });
    const huge = [[{ ...second, effort: '11' }]];
    expect(buildEditedWorkout(workout, workout.date, huge).ok).toBe(false);
  });

  it('drops exercises with no sets left', () => {
    const r = buildEditedWorkout({ ...workout, entries: [...workout.entries, { exerciseId: 'pull', sets: [] }] }, workout.date, [first, []]);
    expect(r.ok && r.workout.entries.length).toBe(1);
  });
});

// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createExerciseRepo } from '../../storage/repos/exerciseRepo.ts';
import { createWorkoutRepo } from '../../storage/repos/workoutRepo.ts';
import { freshDb } from '../../test/db.ts';
import { TrainScreen } from './TrainScreen.tsx';

afterEach(cleanup);

async function setup() {
  const db = freshDb();
  const user = userEvent.setup();
  render(<TrainScreen db={db} subPath="library" />);
  await screen.findByRole('link', { name: 'Barbell bench press' });
  return { db, user, repo: createExerciseRepo(db) };
}

describe('Exercise library', () => {
  it('seeds the library on first visit and filters by search', async () => {
    const { user } = await setup();
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'bench');
    expect(screen.getByRole('link', { name: 'Barbell bench press' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Barbell back squat' })).toBeNull();
  });

  it('adds an exercise with load type and muscles', async () => {
    const { user, repo } = await setup();
    await user.click(screen.getByRole('button', { name: 'Add exercise' }));
    const form = screen.getByRole('form', { name: 'New exercise' });
    await user.type(within(form).getByLabelText('Name'), 'Assisted pull-up machine');
    await user.selectOptions(within(form).getByLabelText('Load'), 'assisted');
    await user.click(within(form).getByLabelText('Lats direct'));
    await user.click(within(form).getByLabelText('Biceps indirect'));
    await user.type(within(form).getByLabelText(/Rest after a set/), '150');
    await user.click(within(form).getByRole('button', { name: 'Save exercise' }));
    await screen.findByText(/Saved Assisted pull-up machine/);
    const saved = (await repo.all()).find((e) => e.name === 'Assisted pull-up machine');
    expect(saved).toMatchObject({
      loadType: 'assisted',
      origin: 'user',
      restSec: 150,
      muscles: { direct: ['lats'], indirect: ['biceps'] },
    });
  });

  it('rejects a duplicate name', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: 'Add exercise' }));
    const form = screen.getByRole('form', { name: 'New exercise' });
    await user.type(within(form).getByLabelText('Name'), 'barbell BENCH press');
    await user.click(within(form).getByRole('button', { name: 'Save exercise' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/already exists/);
  });

  it('a muscle is direct or indirect, not both', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: 'Add exercise' }));
    const form = screen.getByRole('form', { name: 'New exercise' });
    await user.click(within(form).getByLabelText('Chest direct'));
    await user.click(within(form).getByLabelText('Chest indirect'));
    expect(within(form).getByLabelText<HTMLInputElement>('Chest direct').checked).toBe(false);
  });

  it('an exercise in use can only be archived', async () => {
    const { user, db, repo } = await setup();
    await createWorkoutRepo(db).put({
      id: 'w1',
      date: '2026-12-01',
      timeZone: 'Europe/Prague',
      source: 'manual',
      entries: [{ exerciseId: 'seed-barbell-bench-press', sets: [{ type: 'working', loadKg: 80, reps: 8, effort: null }] }],
      schemaVersion: 1,
    });
    await user.click(screen.getByRole('button', { name: 'Delete Barbell bench press' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete Barbell bench press' }));
    expect((await screen.findByRole('status')).textContent).toMatch(/archive it instead/);
    await user.click(screen.getByRole('button', { name: 'Archive Barbell bench press' }));
    await waitFor(async () => {
      expect((await repo.get('seed-barbell-bench-press'))?.archived).toBe(true);
    });
    await waitFor(() => {
      expect(screen.queryByRole('link', { name: 'Barbell bench press' })).toBeNull();
    });
  });
});

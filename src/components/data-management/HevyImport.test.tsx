// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { SAMPLE } from '../../adapters/hevy-csv/fixture.test-data.ts';
import { readHevyNames } from '../../storage/hevyImport.ts';
import { createExerciseRepo } from '../../storage/repos/exerciseRepo.ts';
import { createWorkoutRepo } from '../../storage/repos/workoutRepo.ts';
import { freshDb } from '../../test/db.ts';
import { HevyImport } from './HevyImport.tsx';

afterEach(cleanup);

const file = (text: string) => new File([text], 'workout_data.csv', { type: 'text/csv' });

async function setup() {
  const db = freshDb();
  const user = userEvent.setup();
  let n = 0;
  render(<HevyImport db={db} timeZone="Europe/Prague" newId={() => `new-${String(++n)}`} />);
  await user.upload(screen.getByLabelText('Hevy CSV file'), file(SAMPLE));
  await screen.findByRole('heading', { name: 'Preview: workout_data.csv' });
  return { db, user };
}

describe('HevyImport', () => {
  it('previews, lets names be mapped, and imports all or nothing', async () => {
    const { db, user } = await setup();
    expect(screen.getByText(/2 new workouts, 8 sets \(2026-12-05 to 2026-12-08\)/)).toBeTruthy();
    expect(screen.getByText(/read as Europe\/Prague \(assumed\)/)).toBeTruthy();
    expect(screen.getByText(/Plank: timed set \(60 s\) not stored/)).toBeTruthy();
    await user.selectOptions(screen.getByLabelText('Import Triceps Rope Pushdown as'), 'seed-cable-triceps-pushdown');
    await user.click(screen.getByRole('button', { name: 'Import 2 workouts' }));
    await screen.findByText(/Imported 2 workouts and 8 sets; added 1 exercises/);
    expect((await createWorkoutRepo(db).all()).map((w) => w.source)).toEqual(['hevy-csv', 'hevy-csv']);
    expect((await createExerciseRepo(db).all()).filter((e) => e.origin === 'user').map((e) => e.name)).toEqual(['Plank']);
    expect((await readHevyNames(db))['Triceps Rope Pushdown']).toBe('seed-cable-triceps-pushdown');
  });

  it('a second import of the same file adds nothing', async () => {
    const { db, user } = await setup();
    await user.click(screen.getByRole('button', { name: 'Import 2 workouts' }));
    await screen.findByText(/Imported 2 workouts/);
    await user.upload(screen.getByLabelText('Hevy CSV file'), file(SAMPLE));
    expect(await screen.findByText(/0 new workouts, 0 sets .*; 2 already imported, kept as they are/)).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Import 0 workouts' }).disabled).toBe(true);
    expect(await createWorkoutRepo(db).all()).toHaveLength(2);
  });

  it('cancel writes nothing; a file that is not a Hevy export is refused', async () => {
    const { db, user } = await setup();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Import cancelled. Nothing was written.')).toBeTruthy();
    expect(await createWorkoutRepo(db).all()).toEqual([]);
    await user.upload(screen.getByLabelText('Hevy CSV file'), file('Date,Weight,Calories\n2026-01-01,80,2500\n'));
    expect((await screen.findByRole('status')).textContent).toMatch(/Not a Hevy workout export/);
  });
});

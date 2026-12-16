// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createRoutineRepo } from '../../storage/repos/routineRepo.ts';
import { createSettingsRepo } from '../../storage/repos/settingsRepo.ts';
import { DEFAULT_STRENGTH_SETTINGS } from '../../storage/schema/settings.ts';
import { freshDb } from '../../test/db.ts';
import { buildRoutine, formFromRoutine, itemsSupersetWithNext, newItem } from './routineForm.ts';
import { TrainScreen } from './TrainScreen.tsx';

afterEach(cleanup);

describe('routine form', () => {
  const form = { id: 'r1', name: 'Pull', archived: false, items: [newItem('a'), newItem('b')] };

  it('builds a routine; RPE targets are stored as RIR (10 − RPE)', () => {
    const items = [{ ...newItem('a'), target: '8', restSec: '90' }, newItem('b')];
    const r = buildRoutine({ ...form, items }, 'rpe');
    expect(r.ok && r.routine.items.map((i) => [i.targetRir, i.restSec])).toEqual([
      [2, 90],
      [null, null],
    ]);
    if (r.ok) expect(formFromRoutine(r.routine, 'rpe').items[0]?.target).toBe('8');
  });

  it('reports field errors by item', () => {
    const r = buildRoutine({ ...form, items: [{ ...newItem('a'), repsMin: '12', repsMax: '8' }, { ...newItem('b'), sets: 'x' }] }, 'rir');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toEqual(['items.1.sets']);
    const r2 = buildRoutine({ ...form, items: [{ ...newItem('a'), repsMin: '12', repsMax: '8' }] }, 'rir');
    expect(!r2.ok && r2.errors['items.0.repsMax']).toMatch(/ascending/);
  });

  it('supersets items', () => {
    expect(itemsSupersetWithNext(form.items, 0).map((i) => i.supersetGroup)).toEqual([0, 0]);
  });
});

describe('Routines screen', () => {
  it('creates a routine with a superset and a per-item rest', async () => {
    const db = freshDb();
    await createSettingsRepo(db).saveStrength(DEFAULT_STRENGTH_SETTINGS);
    const user = userEvent.setup();
    let n = 0;
    render(<TrainScreen db={db} subPath="routines" newId={() => `routine-${String(++n)}`} />);
    await user.click(await screen.findByRole('button', { name: 'New routine' }));
    await user.type(screen.getByLabelText('Routine name'), 'Arms');
    const add = screen.getByRole('searchbox', { name: 'Add exercise' });
    await user.type(add, 'barbell curl');
    await user.click(await screen.findByRole('button', { name: /^Add Barbell curl/ }));
    await user.type(add, 'pushdown');
    await user.click(await screen.findByRole('button', { name: /^Add .*pushdown/i }));
    await user.click(screen.getByRole('button', { name: /^Superset Barbell curl with next/ }));
    await user.clear(screen.getByLabelText('Rest seconds, Barbell curl'));
    await user.type(screen.getByLabelText('Rest seconds, Barbell curl'), '75');
    await user.click(screen.getByRole('button', { name: 'Save routine' }));
    await screen.findByText(/Saved Arms/);
    const [routine] = await createRoutineRepo(db).all();
    expect(routine?.items.map((i) => [i.supersetGroup, i.restSec, i.sets, i.repsMin, i.repsMax])).toEqual([
      [0, 75, 3, 8, 12],
      [0, null, 3, 8, 12],
    ]);
  });

  it('archives and deletes after confirming', async () => {
    const db = freshDb();
    const repo = createRoutineRepo(db);
    await repo.put({ id: 'r1', name: 'Legs', archived: false, items: [], schemaVersion: 1 });
    const user = userEvent.setup();
    render(<TrainScreen db={db} subPath="routines" />);
    await user.click(await screen.findByRole('button', { name: 'Archive Legs' }));
    await waitFor(async () => {
      expect((await repo.get('r1'))?.archived).toBe(true);
    });
    await user.click(screen.getByRole('button', { name: 'Delete Legs' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete Legs' }));
    await waitFor(async () => {
      expect(await repo.all()).toEqual([]);
    });
  });
});

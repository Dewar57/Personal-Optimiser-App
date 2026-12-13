// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import { freshDb } from '../../test/db.ts';
import { LogScreen } from './LogScreen.tsx';

afterEach(cleanup);

const NOW = new Date('2026-12-13T07:15:00Z');
const TZ = 'Europe/Prague';

async function setup() {
  const db = freshDb();
  const user = userEvent.setup();
  render(<LogScreen db={db} now={NOW} timeZone={TZ} />);
  await screen.findByLabelText(/Weight/);
  return { db, user, repo: createDayLogRepo(db) };
}

describe('LogScreen', () => {
  it('logs today with a decimal comma and an empty intake', async () => {
    const { user, repo } = await setup();
    await user.type(screen.getByLabelText(/Weight/), '80,4');
    await user.click(screen.getByRole('button', { name: 'Training' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText(/Saved 2026-12-13/);
    expect(await repo.get('2026-12-13')).toEqual({
      date: '2026-12-13',
      timeZone: TZ,
      weightKg: { value: 80.4, quality: 'measured', source: 'manual' },
      intakeKcal: { value: null, source: 'missing' },
      isTrainingDay: true,
      schemaVersion: 1,
    });
  });

  it('submits with Enter', async () => {
    const { user, repo } = await setup();
    await user.type(screen.getByLabelText(/Weight/), '79.9{Enter}');
    await waitFor(async () => {
      expect((await repo.get('2026-12-13'))?.weightKg.value).toBe(79.9);
    });
  });

  it('shows the schema message and saves nothing for an impossible weight', async () => {
    const { user, repo } = await setup();
    await user.type(screen.getByLabelText(/Weight/), '800');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/at most 300 kg/);
    expect(await repo.count()).toBe(0);
  });

  it('edits a past day without dropping imported fields', async () => {
    const { user, repo } = await setup();
    await repo.put({
      date: '2026-12-12',
      timeZone: TZ,
      weightKg: { value: 80.1, quality: 'measured', source: 'csv-import' },
      waistCm: { value: 85, quality: 'measured', source: 'csv-import' },
      intakeKcal: { value: 2500, quality: 'estimated', source: 'csv-import' },
      isTrainingDay: false,
      schemaVersion: 1,
    });
    await user.click(screen.getByRole('button', { name: 'Previous day' }));
    const intake = await screen.findByDisplayValue('2500');
    await user.clear(intake);
    await user.type(intake, '2300');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText(/Saved 2026-12-12/);
    const saved = await repo.get('2026-12-12');
    expect(saved?.waistCm).toEqual({ value: 85, quality: 'measured', source: 'csv-import' });
    expect(saved?.weightKg.source).toBe('csv-import');
    expect(saved?.intakeKcal).toEqual({ value: 2300, quality: 'estimated', source: 'manual' });
  });

  it('deletes a day only after confirmation', async () => {
    const { user, repo } = await setup();
    await user.type(screen.getByLabelText(/Weight/), '80{Enter}');
    await screen.findByRole('button', { name: 'Delete day' });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await user.click(screen.getByRole('button', { name: 'Delete day' }));
    expect(await repo.count()).toBe(1);
    await user.click(screen.getByRole('button', { name: 'Delete day' }));
    await waitFor(async () => {
      expect(await repo.count()).toBe(0);
    });
    expect(confirm).toHaveBeenCalledTimes(2);
  });
});

describe('LogScreen optional sections', () => {
  it('logs a caffeine preset and a training session', async () => {
    const { user, repo } = await setup();
    await user.click(screen.getByText(/More: training/));
    await user.type(screen.getByLabelText(/Weight/), '80');
    await user.click(screen.getByRole('button', { name: /Coffee/ }));
    await user.click(screen.getByRole('button', { name: '+ Session' }));
    await user.type(screen.getByLabelText(/Minutes/), '55');
    await user.type(screen.getByLabelText(/RPE/), '7');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText(/Saved 2026-12-13/);
    const saved = await repo.get('2026-12-13');
    expect(saved?.caffeine).toEqual([{ time: '08:15', mg: 95 }]);
    expect(saved?.training).toEqual([{ durationMin: 55, type: 'strength', rpe: 7 }]);
  });
});

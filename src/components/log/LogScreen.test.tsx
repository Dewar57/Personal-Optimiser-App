// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { freshDb } from '../../test/db.ts';
import { pickDay, startAt } from '../../test/weekStrip.ts';
import { WeekStrip } from '../WeekStrip.tsx';
import { LogScreen } from './LogScreen.tsx';

beforeEach(() => {
  startAt('#/today?day=today');
});
afterEach(cleanup);

const NOW = new Date('2026-12-13T07:15:00Z');
const TZ = 'Europe/Prague';

async function setup() {
  const db = freshDb();
  const user = userEvent.setup();
  render(
    <>
      <WeekStrip db={db} today="2026-12-13" />
      <LogScreen db={db} now={NOW} timeZone={TZ} />
    </>,
  );
  await screen.findByLabelText(/Weight/);
  return { db, user, repo: createDayLogRepo(db) };
}

describe('LogScreen', () => {
  it('logs today with a decimal comma; intake stays missing', async () => {
    const { user, repo } = await setup();
    await user.type(screen.getByLabelText(/Weight/), '80,4');
    await user.click(screen.getByRole('button', { name: 'Training' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText(/Saved 13.12.2026/);
    expect(await repo.get('2026-12-13')).toEqual({
      date: '2026-12-13',
      timeZone: TZ,
      weightKg: { value: 80.4, quality: 'measured', source: 'manual' },
      intakeKcal: { value: null, source: 'missing' },
      isTrainingDay: true,
      schemaVersion: 1,
    });
  });

  it('makes no training mark from the same weekday a week earlier', async () => {
    const db = freshDb();
    const repo = createDayLogRepo(db);
    const weekEarlier: DayLog = {
      date: '2026-12-06',
      timeZone: TZ,
      weightKg: { value: 80, quality: 'measured', source: 'manual' },
      intakeKcal: { value: null, source: 'missing' },
      isTrainingDay: true,
      schemaVersion: 1,
    };
    await repo.put(weekEarlier);
    render(<LogScreen db={db} now={NOW} timeZone={TZ} />);
    await userEvent.type(await screen.findByLabelText(/Weight/), '80.2{Enter}');
    await screen.findByText(/Saved 13.12.2026/);
    expect((await repo.get('2026-12-13'))?.isTrainingDay).toBeNull();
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

  it('edits a past day and keeps the intake, sleep, sessions and caffeine it no longer shows', async () => {
    const { user, repo } = await setup();
    const stored: DayLog = {
      date: '2026-12-12',
      timeZone: TZ,
      weightKg: { value: 80.1, quality: 'measured', source: 'csv-import' },
      waistCm: { value: 85, quality: 'measured', source: 'csv-import' },
      intakeKcal: { value: 2500, quality: 'estimated', source: 'csv-import' },
      isTrainingDay: false,
      sleep: { onset: '23:00', wake: '07:00' },
      training: [{ durationMin: 55, type: 'strength', rpe: 7 }],
      caffeine: [{ time: '08:15', mg: 95 }],
      schemaVersion: 1,
    };
    await repo.put(stored);
    await pickDay(user, '2026-12-12');
    const weight = await screen.findByDisplayValue('80.1');
    await user.clear(weight);
    await user.type(weight, '80.3');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText(/Saved 12.12.2026/);
    expect(await repo.get('2026-12-12')).toEqual({
      ...stored,
      weightKg: { value: 80.3, quality: 'measured', source: 'manual' },
    });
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

describe('LogScreen fields (D33)', () => {
  it('asks only for weight, waist, the training day and flags', async () => {
    const { user, repo } = await setup();
    for (const gone of [/Intake/, /Onset/, /Minutes/, /mg/]) expect(screen.queryByLabelText(gone)).toBeNull();
    expect(screen.queryByText(/caffeine|sleep|session/i)).toBeNull();
    await user.type(screen.getByLabelText(/Weight/), '80');
    await user.click(screen.getByLabelText('Travel'));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText(/Saved 13.12.2026/);
    expect((await repo.get('2026-12-13'))?.flags).toEqual({ travel: true });
  });
});

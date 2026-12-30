// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import { freshDb } from '../../test/db.ts';
import { exportBackup } from '../../storage/backup.ts';
import { initialSyncState } from '../../storage/sync/capture.ts';
import { makeDemoYear } from '../../test/demoYear.ts';
import { quickAdd } from '../../test/foodFixtures.ts';
import { MISSING } from '../../types/quality.ts';
import * as download from '../download.ts';
import { Backup } from './Backup.tsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Backup: Download CSV', () => {
  it('exports the food log and the training days up to the local day before, days without a weight included', async () => {
    const save = vi.spyOn(download, 'downloadText').mockImplementation(() => undefined);
    const db = freshDb();
    await createDayLogRepo(db).put({
      date: '2026-12-21',
      timeZone: 'Europe/Prague',
      weightKg: { value: 80, quality: 'measured', source: 'manual' },
      intakeKcal: MISSING,
      isTrainingDay: null,
      schemaVersion: 1,
    });
    const nutrients = { ...quickAdd.nutrients, kcal: 2000 };
    await db.foodEntries.bulkAdd([
      { ...quickAdd, id: 'a', date: '2026-12-21', nutrients },
      { ...quickAdd, id: 'b', date: '2026-12-20', nutrients },
    ]);

    await db.workouts.add({
      id: 'w1',
      date: '2026-12-20',
      timeZone: 'Europe/Prague',
      source: 'manual',
      entries: [],
      schemaVersion: 1,
    });

    // 00:30 on the 22nd in Prague, still the 21st in UTC: the 21st is over.
    render(<Backup db={db} now={() => new Date('2026-12-21T23:30:00Z')} timeZone="Europe/Prague" onChanged={() => undefined} />);
    await userEvent.click(screen.getByRole('button', { name: 'Download CSV' }));

    expect((await screen.findByRole('status')).textContent).toBe('CSV saved.');
    expect(save).toHaveBeenCalledWith(
      'optimiser-2026-12-22.csv',
      'Date,Weight,Calories,Waist,Training\n2026-12-20,,2000,,Yes\n2026-12-21,80,2000,,No\n',
      'text/csv',
    );
  });
});

describe('Backup: Restore', () => {
  const NOW = new Date('2026-12-30T10:00:00Z');
  const demoFile = new File([JSON.stringify(makeDemoYear(1, '2026-12-30'))], 'backup-demo.json', { type: 'application/json' });
  const syncedState = { ...initialSyncState('dev-a'), serverUrl: 'https://pi.example.ts.net', userId: 'user1', email: 'kuba@example.com', token: 't' };
  const show = (db: ReturnType<typeof freshDb>) => {
    render(<Backup db={db} now={() => NOW} timeZone="Europe/Prague" onChanged={() => undefined} />);
    return screen.getByLabelText('JSON backup file');
  };

  it('refuses made-up data where sync is set up, says why, and offers no restore', async () => {
    const db = freshDb();
    await db.syncState.put(syncedState);
    await userEvent.upload(show(db), demoFile);
    expect((await screen.findByRole('status')).textContent).toMatch(/made-up data, and sync is set up on this device: .* Nothing was changed\.$/);
    expect(screen.queryByRole('button', { name: 'Replace all data with this backup' })).toBeNull();
    expect(await db.dayLogs.count()).toBe(0);
  });

  it('refuses it too when sync was set up after the file was picked', async () => {
    const db = freshDb();
    await userEvent.upload(show(db), demoFile);
    const replace = await screen.findByRole('button', { name: 'Replace all data with this backup' });
    expect(screen.getByText('This file holds made-up data.')).toBeTruthy();
    await db.syncState.put(syncedState);
    await userEvent.click(replace);
    expect((await screen.findByRole('status')).textContent).toMatch(/Nothing was changed\.$/);
    expect(await db.dayLogs.count()).toBe(0);
  });

  it('still restores a real backup with sync on', async () => {
    const text = await exportBackup(freshDb(), NOW);
    const db = freshDb();
    await db.syncState.put(syncedState);
    await userEvent.upload(show(db), new File([text], 'backup-real.json', { type: 'application/json' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Replace all data with this backup' }));
    expect((await screen.findByRole('status')).textContent).toBe('Restored 0 days and 0 workouts from backup-real.json.');
    expect(screen.queryByText(/made-up/)).toBeNull();
  });
});

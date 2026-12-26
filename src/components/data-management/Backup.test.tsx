// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import { freshDb } from '../../test/db.ts';
import { quickAdd } from '../../test/foodFixtures.ts';
import { MISSING } from '../../types/quality.ts';
import * as download from '../download.ts';
import { Backup } from './Backup.tsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Backup: Download CSV', () => {
  it('exports the food log of the local day before, and says which days are left out', async () => {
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

    // 00:30 on the 22nd in Prague, still the 21st in UTC: the 21st is over.
    render(<Backup db={db} now={() => new Date('2026-12-21T23:30:00Z')} timeZone="Europe/Prague" onChanged={() => undefined} />);
    await userEvent.click(screen.getByRole('button', { name: 'Download CSV' }));

    expect((await screen.findByRole('status')).textContent).toBe('CSV saved; 1 day without weight left out.');
    expect(save).toHaveBeenCalledWith(
      'optimiser-2026-12-22.csv',
      'Date,Weight,Calories,Waist,Training\n2026-12-21,80,2000,,\n',
      'text/csv',
    );
  });
});

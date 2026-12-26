// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { applyRemote } from '../../storage/sync/apply.ts';
import { freshDb } from '../../test/db.ts';
import { ConflictList } from './ConflictList.tsx';

afterEach(cleanup);

const day = (patch: Partial<DayLog>): DayLog => ({
  date: '2026-12-19',
  timeZone: 'Europe/Prague',
  weightKg: { value: null, source: 'missing' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: false,
  schemaVersion: 1,
  ...patch,
});

async function setup() {
  const db = freshDb();
  await createDayLogRepo(db).put(day({ weightKg: { value: 80, quality: 'measured', source: 'manual' } }));
  const remote = day({ caffeine: [{ time: '08:30', mg: 120 }] });
  await applyRemote(
    db,
    [{ table: 'dayLogs', key: '2026-12-19', data: remote, updatedAt: Date.now() + 60_000, deviceId: 'dev-desktop', deleted: false, base: null }],
    { newId: () => 'c1' },
  );
  await db.syncConflicts.put({
    id: 'c2',
    table: 'exercises',
    key: 'b-fly',
    local: { id: 'a-fly', name: 'Svend press' },
    remote: { id: 'b-fly', name: 'Svend press' },
    kept: 'local',
    reason: 'nameClash',
    detectedAt: 0,
    resolvedAt: null,
  });
  render(<ConflictList db={db} />);
  await screen.findByRole('heading', { name: 'Conflicts' });
  return { db, user: userEvent.setup() };
}

describe('ConflictList', () => {
  it('shows both versions; keeping this device\'s one writes it back and closes the conflict', async () => {
    const { db, user } = await setup();
    const table = screen.getByRole('table', { name: 'Day 19.12.2026: the two versions' });
    const rows = within(table).getAllByRole('row').map((r) => r.textContent);
    expect(rows).toEqual(['FieldThis deviceOther device (in use)', 'weightKg80—', 'caffeine—[{"time":"08:30","mg":120}]']);
    await user.click(screen.getByRole('button', { name: "Keep this device's version" }));
    await waitFor(() => {
      expect(screen.queryByText(/Day 19.12.2026/)).toBeNull();
    });
    expect(screen.getByText(/Exercise "Svend press"/)).toBeTruthy();
    expect((await db.dayLogs.get('2026-12-19'))?.weightKg.value).toBe(80);
    expect(await db.outbox.count()).toBe(1);
  });

  it('a name clash is only acknowledged; the list goes when nothing is open', async () => {
    const { db, user } = await setup();
    await user.click(screen.getByRole('button', { name: 'Keep the other device\'s version' }));
    await user.click(await screen.findByRole('button', { name: 'OK' }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Conflicts' })).toBeNull();
    });
    expect(await db.syncConflicts.filter((c) => c.resolvedAt === null).count()).toBe(0);
    expect((await db.dayLogs.get('2026-12-19'))?.caffeine).toHaveLength(1);
  });
});

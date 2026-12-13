// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { PoeDb } from '../storage/db.ts';
import { createDayLogRepo } from '../storage/repos/dayLogRepo.ts';
import { createSettingsRepo } from '../storage/repos/settingsRepo.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../storage/schema/settings.ts';
import { freshDb } from '../test/db.ts';
import { useDayLogs, useEnergySettings } from './useStore.ts';

afterEach(cleanup);

function Probe({ db }: { db: PoeDb }) {
  const logs = useDayLogs(db);
  const settings = useEnergySettings(db);
  return (
    <p data-testid="out">
      {logs.status === 'ready' ? logs.value.map((l) => l.date).join(',') : logs.status}|
      {settings.status === 'ready' ? settings.value.goalOffsetKcal : settings.status}
    </p>
  );
}

describe('live store hooks', () => {
  it('render stored data and follow writes', async () => {
    const db = freshDb();
    render(<Probe db={db} />);
    await waitFor(() => {
      expect(screen.getByTestId('out').textContent).toBe('|-550');
    });
    await createDayLogRepo(db).put({
      date: '2026-01-05',
      timeZone: 'Europe/Prague',
      weightKg: { value: 80, quality: 'measured', source: 'manual' },
      intakeKcal: { value: null, source: 'missing' },
      isTrainingDay: null,
      schemaVersion: 1,
    });
    await createSettingsRepo(db).saveEnergy({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: 0 });
    await waitFor(() => {
      expect(screen.getByTestId('out').textContent).toBe('2026-01-05|0');
    });
  });
});

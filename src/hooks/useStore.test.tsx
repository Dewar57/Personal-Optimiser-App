// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { PoeDb } from '../storage/db.ts';
import { createDayLogRepo } from '../storage/repos/dayLogRepo.ts';
import { createSettingsRepo } from '../storage/repos/settingsRepo.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../storage/schema/settings.ts';
import { freshDb } from '../test/db.ts';
import { incompleteDay, milkEntry, quickAdd } from '../test/foodFixtures.ts';
import { useDayLogs, useEnergySettings, useFoodLog, useWorkoutDates } from './useStore.ts';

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

function FoodProbe({ db }: { db: PoeDb }) {
  const food = useFoodLog(db);
  if (food.status !== 'ready') return <p data-testid="food">{food.status}</p>;
  const { entries, days } = food.value;
  return (
    <p data-testid="food">
      {entries.map((e) => e.date).join(',')}|{days.map((d) => `${d.date} ${d.status}`).join(',')}
    </p>
  );
}

function WorkoutProbe({ db }: { db: PoeDb }) {
  const dates = useWorkoutDates(db);
  return <p data-testid="workouts">{dates.status === 'ready' ? `[${dates.value.join(',')}]` : dates.status}</p>;
}

describe('live store hooks', () => {
  it('follow the days with a workout: added, moved and deleted', async () => {
    const db = freshDb();
    const workout = {
      id: 'w1',
      date: '2026-12-18',
      timeZone: 'Europe/Prague',
      source: 'manual',
      entries: [],
      schemaVersion: 1,
    } as const;
    render(<WorkoutProbe db={db} />);
    const shows = (text: string) =>
      waitFor(() => {
        expect(screen.getByTestId('workouts').textContent).toBe(text);
      });
    await shows('[]');
    await db.workouts.put({ ...workout, entries: [] });
    await shows('[2026-12-18]');
    await db.workouts.put({ ...workout, entries: [], date: '2026-12-19' });
    await shows('[2026-12-19]');
    await db.workouts.delete('w1');
    await shows('[]');
  });

  it('follow the food log, entries and marked days', async () => {
    const db = freshDb();
    render(<FoodProbe db={db} />);
    await waitFor(() => {
      expect(screen.getByTestId('food').textContent).toBe('|');
    });
    await db.foodEntries.bulkPut([milkEntry, { ...quickAdd, date: '2026-12-18' }]);
    await db.foodDays.put(incompleteDay);
    await waitFor(() => {
      expect(screen.getByTestId('food').textContent).toBe('2026-12-18,2026-12-20|2026-12-19 incomplete');
    });
  });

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

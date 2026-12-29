// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import { freshDb } from '../../test/db.ts';
import { quickAdd } from '../../test/foodFixtures.ts';
import { MISSING } from '../../types/quality.ts';
import { EnergyScreen } from './EnergyScreen.tsx';

afterEach(cleanup);

describe('EnergyScreen', () => {
  it('says what a TDEE needs before the first weigh-in, and shows no numbers', async () => {
    render(<EnergyScreen db={freshDb()} now={new Date('2026-12-20T12:00:00Z')} timeZone="Europe/Prague" />);
    expect(await screen.findByText(/^Not enough data\. .* needs 10 weigh-ins, you have 0; 10 days with food, you have 0;/)).toBeTruthy();
    expect(screen.getByText(/^At the earliest in 13 days \(02\.01\.2027\), if you weigh in and log food every day\./)).toBeTruthy();
    expect(screen.getByText(/^No targets without a TDEE\./)).toBeTruthy();
    expect(screen.queryByText(/confidence/)).toBeNull();
  });

  it('counts the food log as intake, without today and without an incomplete day', async () => {
    const db = freshDb();
    const dates = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];
    await createDayLogRepo(db).putMany(
      dates.map((date) => ({
        date,
        timeZone: 'Europe/Prague',
        weightKg: { value: 80, quality: 'measured', source: 'manual' },
        intakeKcal: MISSING,
        isTrainingDay: null,
        schemaVersion: 1,
      })),
    );
    await db.foodEntries.bulkPut(dates.map((date) => ({ ...quickAdd, id: `e-${date}`, date, nutrients: { ...quickAdd.nutrients, kcal: 2000 } })));
    await db.foodDays.put({ date: '2026-12-18', status: 'incomplete', schemaVersion: 1 });

    render(<EnergyScreen db={db} now={new Date('2026-12-20T12:00:00Z')} timeZone="Europe/Prague" />);
    expect(await screen.findByText(/Intake logged on 2 of 42 days \(2 assumed\)/)).toBeTruthy();
  });
});

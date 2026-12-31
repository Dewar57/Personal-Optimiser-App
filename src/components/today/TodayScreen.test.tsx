// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearUndoLine } from '../../app/undo.ts';
import { UndoLine } from '../../app/UndoLine.tsx';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import type { Workout } from '../../storage/schema/strength.ts';
import { freshDb } from '../../test/db.ts';
import { mateEntry, milkEntry } from '../../test/foodFixtures.ts';
import { pickDay, startAt } from '../../test/weekStrip.ts';
import { WeekStrip } from '../WeekStrip.tsx';
import { TodayScreen } from './TodayScreen.tsx';

const NOW = new Date('2026-12-13T07:15:00Z');
const TODAY = '2026-12-13';
const TZ = 'Europe/Prague';
const manual = (value: number) => ({ value, quality: 'measured', source: 'manual' }) as const;

beforeEach(() => {
  startAt('#/today?day=today');
});
afterEach(() => {
  cleanup();
  act(clearUndoLine);
});

const past: DayLog = {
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

async function setup(...stored: DayLog[]) {
  const db = freshDb();
  await db.dayLogs.bulkPut(stored);
  const user = userEvent.setup();
  render(
    <>
      <WeekStrip db={db} today={TODAY} />
      <TodayScreen db={db} now={NOW} timeZone={TZ} />
      <UndoLine />
    </>,
  );
  await screen.findByRole('heading', { name: 'Body' });
  const repo = createDayLogRepo(db);
  /** The stored day, once it is what is expected. */
  const holds = (date: string, expected: object | undefined) =>
    waitFor(async () => {
      expect(await repo.get(date)).toEqual(expected);
    });
  return { db, user, repo, holds };
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const weight = () => screen.getByLabelText<HTMLInputElement>('Weight');
const sheet = (name: RegExp) => within(screen.getByRole('dialog', { name }));

const fresh: DayLog = {
  date: TODAY,
  timeZone: TZ,
  weightKg: { value: null, source: 'missing' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: null,
  schemaVersion: 1,
};

describe('the row To log', () => {
  it('logs today with a decimal comma; intake stays missing', async () => {
    const { user, holds } = await setup();
    await user.type(weight(), '80,4');
    await user.click(button('Training'));
    await user.click(button('Save weight'));
    await holds(TODAY, { ...fresh, weightKg: manual(80.4), isTrainingDay: true });
    // The row goes, and the weight stands on the card Body.
    await screen.findByRole('button', { name: 'Weigh-in 80.4 kg' });
    expect(screen.queryByRole('heading', { name: 'To log' })).toBeNull();
  });

  it('makes no training mark from the same weekday a week earlier', async () => {
    const { user, repo } = await setup({ ...past, date: '2026-12-06', isTrainingDay: true });
    expect(button('Training').getAttribute('aria-pressed')).toBe('false');
    expect(button('Automatic').getAttribute('aria-pressed')).toBe('true');
    await user.type(weight(), '80.2{Enter}');
    await screen.findByRole('button', { name: /^Weigh-in/ });
    expect((await repo.get(TODAY))?.isTrainingDay).toBeNull();
  });

  it('submits with Enter', async () => {
    const { user, holds } = await setup();
    await user.type(weight(), '79.9{Enter}');
    await holds(TODAY, { ...fresh, weightKg: manual(79.9) });
  });

  it('shows the schema message and saves nothing for an impossible weight', async () => {
    const { user, repo } = await setup();
    await user.type(weight(), '800');
    await user.click(button('Save weight'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/at most 300 kg/);
    expect(await repo.count()).toBe(0);
  });

  it('shows the last weigh-in only as a hint: it is never saved', async () => {
    const { user, repo } = await setup(past);
    expect(weight().value).toBe('');
    expect(weight().placeholder).toBe('80.1');
    await user.click(button('Save weight'));
    expect((await screen.findByRole('alert')).textContent).toBe('Enter a number, e.g. 80.4');
    expect(await repo.get(TODAY)).toBeUndefined();
  });

  it('keeps a typed weight when Travel is tapped, and then saves both', async () => {
    const { db, user, holds } = await setup();
    await user.type(weight(), '80,4');
    await user.click(button('Travel'));
    await holds(TODAY, { ...fresh, flags: { travel: true } });
    await waitFor(() => {
      expect(button('Travel').getAttribute('aria-pressed')).toBe('true');
    });
    expect(weight().value).toBe('80,4');
    await user.click(button('Save weight'));
    await holds(TODAY, { ...fresh, weightKg: manual(80.4), flags: { travel: true } });
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('stays while a weight is typed, also when one arrives from another device, and then asks', async () => {
    const { db, user, holds } = await setup();
    await user.type(weight(), '80,4');
    const other = { ...fresh, weightKg: manual(81) };
    await act(() => db.dayLogs.put(other));
    await screen.findByRole('button', { name: 'Weigh-in 81 kg' });
    expect(weight().value).toBe('80,4');
    await user.click(button('Save weight'));
    await screen.findByRole('dialog', { name: 'Changed while you were editing: the day 13.12.2026' });
    await user.click(button('Take the other one'));
    await waitFor(() => {
      expect(screen.queryByLabelText('Weight')).toBeNull();
    });
    expect(screen.getByRole('status').textContent).toBe('Nothing saved. The other version of 13.12.2026 stays.');
    await holds(TODAY, other);
  });
});

describe('the values of a day', () => {
  it('edits a past day and keeps the intake, sleep, sessions and caffeine it no longer shows', async () => {
    const { user, holds } = await setup(past);
    await pickDay(user, past.date);
    await user.click(await screen.findByRole('button', { name: 'Weigh-in 80.1 kg' }));
    const field = sheet(/^Weight, 12.12.2026$/).getByLabelText('Weight');
    await user.clear(field);
    await user.type(field, '80.3{Enter}');
    await holds(past.date, { ...past, weightKg: manual(80.3) });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('deletes a weight at once, and Undo brings only it back', async () => {
    const { user, holds } = await setup(past);
    await pickDay(user, past.date);
    await user.click(await screen.findByRole('button', { name: 'Weigh-in 80.1 kg' }));
    await user.click(button('Delete'));
    await holds(past.date, { ...past, weightKg: fresh.weightKg });
    // The field is back, and another value of the day changes meanwhile.
    expect(await screen.findByLabelText('Weight')).toBeDefined();
    await user.click(button('Sick'));
    await holds(past.date, { ...past, weightKg: fresh.weightKg, flags: { sick: true } });
    await user.click(button('Undo'));
    await holds(past.date, { ...past, flags: { sick: true } });
  });

  it('leaves no empty day behind when its only value is deleted', async () => {
    const { user, repo } = await setup();
    await user.type(weight(), '80{Enter}');
    await user.click(await screen.findByRole('button', { name: 'Weigh-in 80 kg' }));
    await user.click(button('Delete'));
    await waitFor(async () => {
      expect(await repo.count()).toBe(0);
    });
  });

  it('does not save an emptied weight', async () => {
    const { user, holds } = await setup(past);
    await pickDay(user, past.date);
    await user.click(await screen.findByRole('button', { name: 'Weigh-in 80.1 kg' }));
    await user.clear(sheet(/^Weight/).getByLabelText('Weight'));
    await user.click(button('Save'));
    expect((await screen.findByRole('alert')).textContent).toBe('Enter a number, e.g. 80.4');
    await holds(past.date, past);
  });

  it('has no field for alcohol units any more, and every save keeps old ones', async () => {
    const drank: DayLog = { ...past, flags: { alcoholUnits: 2 } };
    const { user, holds } = await setup(drank);
    await pickDay(user, past.date);
    expect(screen.queryByText(/alcohol/i)).toBeNull();
    await user.click(button('Travel'));
    await holds(past.date, { ...drank, flags: { travel: true, alcoholUnits: 2 } });
    await waitFor(() => {
      expect(button('Travel').getAttribute('aria-pressed')).toBe('true');
    });
    await user.click(button('Travel'));
    await holds(past.date, drank);
    await user.click(await screen.findByRole('button', { name: 'Weigh-in 80.1 kg' }));
    await user.click(button('Delete'));
    await holds(past.date, { ...drank, weightKg: { value: null, source: 'missing' } });
  });

  it('reports a wrong value in the sheet and saves nothing', async () => {
    const { user, holds } = await setup(past);
    await pickDay(user, past.date);
    await user.click(await screen.findByRole('button', { name: 'Weigh-in 80.1 kg' }));
    await user.clear(screen.getByLabelText('Weight'));
    await user.type(screen.getByLabelText('Weight'), '800{Enter}');
    expect((await screen.findByRole('alert')).textContent).toMatch(/at most 300/);
    await holds(past.date, past);
  });

  it('marks the day by a tap, and a second tap takes the mark away', async () => {
    const { user, repo, holds } = await setup();
    await user.click(button('Rest'));
    await holds(TODAY, { ...fresh, isTrainingDay: false });
    await screen.findByText('Rest: marked by hand');
    await user.click(button('Training'));
    await holds(TODAY, { ...fresh, isTrainingDay: true });
    await waitFor(() => {
      expect(button('Training').getAttribute('aria-pressed')).toBe('true');
    });
    await user.click(button('Training'));
    await waitFor(async () => {
      expect(await repo.count()).toBe(0);
    });
  });

  it('asks only for weight, the training day and flags (D33); the waist is on Body', async () => {
    const { user, holds } = await setup();
    for (const gone of [/Intake/, /Onset/, /Minutes/, /mg/, /Waist/]) expect(screen.queryByLabelText(gone)).toBeNull();
    expect(screen.queryByText(/caffeine|sleep|session/i)).toBeNull();
    await user.type(weight(), '80');
    await user.click(button('Travel'));
    await user.click(button('Save weight'));
    await holds(TODAY, { ...fresh, weightKg: manual(80), flags: { travel: true } });
  });
});

describe('the training day on the card Train', () => {
  const workout: Workout = { id: 'w1', date: '2026-12-10', timeZone: TZ, startTime: '18:00', endTime: '19:00', source: 'manual', entries: [], schemaVersion: 1 };
  const card = () => within(screen.getByRole('region', { name: 'Train' }));
  const pressed = () =>
    card()
      .queryAllByRole('button')
      .filter((b) => b.getAttribute('aria-pressed') === 'true')
      .map((b) => b.textContent);

  it('marks a planned session in one tap (L3), and Automatic takes the mark away', async () => {
    const { db, user, holds } = await setup();
    await act(() => db.workouts.put(workout));
    expect(card().getByText('Not known yet')).toBeDefined();
    expect(pressed()).toEqual(['Automatic']);
    let taps = 0;
    const tap = async (name: string) => {
      taps += 1;
      await user.click(button(name));
    };
    await tap('Training');
    await holds(TODAY, { ...fresh, isTrainingDay: true });
    expect(taps).toBe(1);
    await card().findByText('Marked as training, no workout logged');
    expect(pressed()).toEqual(['Training']);
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    await tap('Automatic');
    await holds(TODAY, undefined);
    await card().findByText('Not known yet');
  });

  it('writes nothing when Automatic is tapped on a day without a mark', async () => {
    const { user, repo } = await setup();
    await user.click(button('Automatic'));
    expect(await repo.count()).toBe(0);
    expect(pressed()).toEqual(['Automatic']);
  });

  it('says for a past day that rest is assumed, and before the first workout that it is not known', async () => {
    const { db, user } = await setup();
    await act(() => db.workouts.put(workout));
    await pickDay(user, '2026-12-11');
    await card().findByText('Rest: nothing logged (assumed)');
    expect(pressed()).toEqual(['Automatic']);
    await pickDay(user, '2026-12-09');
    await card().findByText('Not known');
  });

  it('shows only the reason on a day with a workout, and keeps an old mark', async () => {
    const { db, user, holds } = await setup({ ...past, date: workout.date });
    await act(() => db.workouts.put(workout));
    await pickDay(user, workout.date);
    await card().findByText('Training: workout logged');
    expect(card().queryByRole('group', { name: 'Training day' })).toBeNull();
    expect(card().queryByRole('button', { name: 'Rest' })).toBeNull();
    // Another value of the day leaves the mark as it is.
    await user.click(button('Sick'));
    await holds(workout.date, { ...past, date: workout.date, flags: { sick: true } });
  });
});

describe('the cards', () => {
  it('show an empty app without numbers that are not there', async () => {
    await setup();
    expect(screen.getByText(/^No targets without a TDEE\. .* needs 10 weigh-ins, you have 0; 10 days with food, you have 0;/)).toBeDefined();
    expect(screen.getByText('No workout logged yet')).toBeDefined();
    expect(screen.getByText('The trend appears with the first weigh-in.')).toBeDefined();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('show the food of the day, and the kcal of an old day log as what they are', async () => {
    const { db, user } = await setup(past);
    await act(() => db.foodEntries.put({ ...milkEntry, date: TODAY }));
    const kcal = String(Math.round(milkEntry.nutrients.kcal));
    const food = () => screen.getByRole('heading', { name: 'Food' }).closest('section')?.textContent;
    await waitFor(() => {
      expect(food()).toContain(`${kcal} kcal eaten`);
    });
    await pickDay(user, past.date);
    await waitFor(() => {
      expect(food()).toContain('2,500 kcal eatenFrom the day log; no food is logged.');
    });
    // A drink or a breakfast does not take its place (food-intake-v3).
    await act(() => db.foodEntries.bulkPut([mateEntry, milkEntry].map((e) => ({ ...e, id: `${e.id}-past`, date: past.date }))));
    await waitFor(() => {
      expect(food()).toContain('2,500 kcal eatenFrom the day log; the food logged is under 500 kcal.');
    });
    // A day that does not count for the TDEE has ≥, as on Food (Q15 of design step 2).
    await act(() => db.foodDays.put({ date: past.date, status: 'incomplete', schemaVersion: 1 }));
    await waitFor(() => {
      expect(food()).toContain(`≥ ${kcal} kcal eaten`);
    });
  });

  it('explain on the ⓘ of Food what a TDEE is, without the parts that only Food shows (d-34)', async () => {
    const { user } = await setup();
    await user.click(button('About Food'));
    const text = screen.getByRole('dialog', { name: 'Food' }).textContent;
    expect(text).toContain('It needs at least 10 weigh-ins and 10 days with food in these 42 days');
    expect(text).not.toMatch(/The week above|Line and band/);
  });

  it('show the trend with its confidence and evidence, and the day it is from', async () => {
    await setup(past);
    const body = screen.getByRole('region', { name: 'Body' });
    expect(body.textContent).toContain('80.1 kg trend, 12.12.2026');
    expect(body.textContent).toMatch(/confidence \w+ · evidence/);
    fireEvent.click(within(body).getByRole('button', { name: 'Evidence unknown' }));
    expect(screen.getByText(/The smoothing of the trend is a convention/)).toBeDefined();
  });
});

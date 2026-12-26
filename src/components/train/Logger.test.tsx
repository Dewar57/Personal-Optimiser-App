// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createDraftRepo } from '../../storage/repos/draftRepo.ts';
import { createExerciseRepo } from '../../storage/repos/exerciseRepo.ts';
import { createRoutineRepo } from '../../storage/repos/routineRepo.ts';
import { createWorkoutRepo } from '../../storage/repos/workoutRepo.ts';
import type { PoeDb } from '../../storage/db.ts';
import { freshDb } from '../../test/db.ts';
import { TrainScreen } from './TrainScreen.tsx';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

const TZ = 'Europe/Prague';
const clock = { ms: Date.parse('2026-12-16T16:00:00Z') };
const now = () => new Date(clock.ms);
let ids = 0;
const newId = () => `id-${String(++ids)}`;

const BENCH = 'seed-barbell-bench-press';

async function seed(db: PoeDb) {
  await createExerciseRepo(db).put({
    id: BENCH,
    name: 'Barbell bench press',
    loadType: 'external',
    muscles: { direct: ['chest'], indirect: ['triceps'] },
    archived: false,
    origin: 'seed',
    schemaVersion: 1,
  });
  await createExerciseRepo(db).put({
    id: 'pull-up',
    name: 'Pull-up (assisted)',
    loadType: 'assisted',
    muscles: { direct: ['lats'], indirect: ['biceps'] },
    archived: false,
    origin: 'user',
    schemaVersion: 1,
  });
  await createExerciseRepo(db).put({
    id: 'push-up',
    name: 'Push-up',
    loadType: 'bodyweight',
    muscles: { direct: ['chest'], indirect: [] },
    archived: false,
    origin: 'user',
    schemaVersion: 1,
  });
  await createWorkoutRepo(db).put({
    id: 'last',
    date: '2026-12-12',
    timeZone: TZ,
    startTime: '18:00',
    source: 'manual',
    entries: [
      {
        exerciseId: BENCH,
        sets: [
          { type: 'working', loadKg: 80, reps: 8, effort: { kind: 'rir', value: 2 } },
          { type: 'working', loadKg: 80, reps: 8, effort: { kind: 'rir', value: 1 } },
        ],
      },
    ],
    schemaVersion: 1,
  });
  await createRoutineRepo(db).put({
    id: 'routine-1',
    name: 'Upper',
    archived: false,
    items: [
      { exerciseId: BENCH, sets: 2, repsMin: 6, repsMax: 10, targetRir: 2, restSec: 180, supersetGroup: null },
      { exerciseId: 'pull-up', sets: 2, repsMin: 6, repsMax: 10, targetRir: null, restSec: null, supersetGroup: 0 },
      { exerciseId: 'push-up', sets: 2, repsMin: 10, repsMax: 20, targetRir: null, restSec: null, supersetGroup: 0 },
    ],
    schemaVersion: 1,
  });
}

/** Renders the Train tab following the URL, as the app does. */
async function setup() {
  const db = freshDb();
  await seed(db);
  const user = userEvent.setup();
  window.location.hash = '#/train';
  const utils = render(<TrainScreen db={db} now={now} timeZone={TZ} newId={newId} />);
  await screen.findByRole('button', { name: 'Start Upper' });
  return { db, user, utils };
}

async function startUpper(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Start Upper' }));
  await screen.findByRole('heading', { name: /Workout · started 17:00 · Upper/ });
}

/** Counts clicks through a wrapper so the tap budget is measured, not assumed. */
function counter(user: ReturnType<typeof userEvent.setup>) {
  let taps = 0;
  return {
    click: async (el: Element) => {
      taps += 1;
      await user.click(el);
    },
    get taps() {
      return taps;
    },
  };
}

const done = async (db: PoeDb) => (await createDraftRepo(db).get())?.entries.flatMap((e) => e.sets.filter((s) => s.done)) ?? [];

describe('Logger: tap budget (≤ 3 edits plus ✓)', () => {
  it('logs a prefilled set with one tap', async () => {
    const { user, db } = await setup();
    await startUpper(user);
    const t = counter(user);
    await t.click(screen.getByRole('button', { name: 'Log set 1, Barbell bench press' }));
    expect(t.taps).toBe(1);
    await waitFor(async () => {
      expect(await done(db)).toEqual([{ type: 'working', loadKg: 80, reps: 8, effort: null, done: true }]);
    });
  });

  it('changes reps in two taps, and reps, load and effort in three plus ✓', async () => {
    const { user, db } = await setup();
    await startUpper(user);
    const t = counter(user);
    await t.click(screen.getByRole('button', { name: 'Reps up, set 1, Barbell bench press' }));
    await t.click(screen.getByRole('button', { name: 'Log set 1, Barbell bench press' }));
    expect(t.taps).toBe(2);
    await t.click(screen.getByRole('button', { name: 'Reps down, set 2, Barbell bench press' }));
    await t.click(screen.getByRole('button', { name: 'Load up, set 2, Barbell bench press' }));
    await t.click(screen.getByRole('button', { name: 'RIR 0, set 2, Barbell bench press' }));
    await t.click(screen.getByRole('button', { name: 'Log set 2, Barbell bench press' }));
    expect(t.taps).toBe(6);
    await waitFor(async () => {
      expect((await done(db)).map((s) => [s.loadKg, s.reps, s.effort?.value])).toEqual([
        [80, 9, undefined],
        [82.5, 7, 0],
      ]);
    });
  });

  it('types any load with the keypad: tap, type, OK', async () => {
    const { user, db } = await setup();
    await startUpper(user);
    await user.click(screen.getByRole('button', { name: /^Load 80 kg, set 1, Barbell bench press/ }));
    const input = screen.getByRole('textbox', { name: 'Load in kg, set 1, Barbell bench press' });
    await user.clear(input);
    await user.type(input, '92,5{Enter}');
    await user.click(screen.getByRole('button', { name: 'Log set 1, Barbell bench press' }));
    await waitFor(async () => {
      expect((await done(db))[0]?.loadKg).toBe(92.5);
    });
  });

  it('types reps with the keypad too, and ignores what is not a whole number', async () => {
    const { user, db } = await setup();
    await startUpper(user);
    await user.click(screen.getByRole('button', { name: /^Reps 8, set 1, Barbell bench press; tap to type/ }));
    const input = screen.getByRole('textbox', { name: 'Reps, set 1, Barbell bench press' });
    await user.clear(input);
    await user.type(input, '12{Enter}');
    await user.click(screen.getByRole('button', { name: /^Reps 8, set 2, Barbell bench press; tap to type/ }));
    const second = screen.getByRole('textbox', { name: 'Reps, set 2, Barbell bench press' });
    await user.clear(second);
    await user.type(second, '7.5{Enter}');
    await user.click(screen.getByRole('button', { name: 'Log set 1, Barbell bench press' }));
    await user.click(screen.getByRole('button', { name: 'Log set 2, Barbell bench press' }));
    await waitFor(async () => {
      expect((await done(db)).map((s) => s.reps)).toEqual([12, 8]);
    });
  });
});

describe('Logger: effort is never copied (e-34)', () => {
  it('shows last time in grey with no chip pressed; unknown until tapped', async () => {
    const { user, db } = await setup();
    await startUpper(user);
    const row = within(screen.getByRole('group', { name: 'Set 1, Barbell bench press' }));
    expect(row.getByText('last RIR 2').className).toBe('muted');
    expect(row.queryByRole('button', { pressed: true })).toBeNull();
    await user.click(row.getByRole('button', { name: /^Log set 1/ }));
    expect(row.getByText('80 kg × 8 @ RIR ?')).toBeTruthy();
    // Tapped during the rest, after the tick.
    await user.click(row.getByRole('button', { name: /^RIR 3/ }));
    expect(row.getByText('80 kg × 8 @ RIR 3')).toBeTruthy();
    await waitFor(async () => {
      expect((await done(db))[0]?.effort).toEqual({ kind: 'rir', value: 3 });
    });
    const push = within(screen.getByRole('group', { name: 'Set 1, Push-up' }));
    expect(push.queryByText(/^last/)).toBeNull();
  });
});

describe('Logger: load types and set types', () => {
  it('assisted shows assistance, bodyweight has no load field', async () => {
    const { user } = await setup();
    await startUpper(user);
    const pull = screen.getByRole('group', { name: 'Set 1, Pull-up (assisted)' });
    expect(within(pull).getByRole('button', { name: /^Load assist − 0 kg/ })).toBeTruthy();
    await user.click(within(pull).getByRole('button', { name: 'Load up, set 1, Pull-up (assisted)' }));
    expect(within(pull).getByRole('button', { name: /^Load assist − 2.5 kg/ })).toBeTruthy();
    const push = screen.getByRole('group', { name: 'Set 1, Push-up' });
    expect(within(push).queryByRole('button', { name: /^Load/ })).toBeNull();
  });

  it('tapping the set number cycles warm-up and drop set', async () => {
    const { user, db } = await setup();
    await startUpper(user);
    const button = () => screen.getByRole('button', { name: /^Set type of set 1, Barbell bench press/ });
    await user.click(button());
    expect(button().textContent).toBe('W');
    await user.click(button());
    expect(button().textContent).toBe('D');
    await waitFor(async () => {
      expect((await createDraftRepo(db).get())?.entries[0]?.sets[0]?.type).toBe('drop');
    });
  });
});

describe('Logger: supersets', () => {
  it('✓ in a superset moves to the partner; rest starts after the round', async () => {
    const { user, db } = await setup();
    await startUpper(user);
    await user.click(screen.getByRole('button', { name: 'Log set 1, Pull-up (assisted)' }));
    await waitFor(async () => {
      expect((await createDraftRepo(db).get())?.entries[1]?.sets[0]?.done).toBe(true);
    });
    expect((await createDraftRepo(db).get())?.rest).toBeNull();
    expect(screen.getByRole('group', { name: 'Set 1, Push-up' }).style.outline).toMatch(/solid/);
    await user.click(screen.getByRole('button', { name: 'Log set 1, Push-up' }));
    await waitFor(async () => {
      expect((await createDraftRepo(db).get())?.rest).toEqual({ startedAtMs: clock.ms, durationSec: 120 });
    });
    expect(screen.getByRole('timer', { name: 'Rest timer' }).textContent).toMatch(/Rest 2:00/);
  });

  it('uses the routine item rest, and the timer survives a remount', async () => {
    const { user, utils, db } = await setup();
    await startUpper(user);
    await user.click(screen.getByRole('button', { name: 'Log set 1, Barbell bench press' }));
    expect((await screen.findByRole('timer')).textContent).toMatch(/Rest 3:00/);
    await waitFor(async () => {
      expect((await createDraftRepo(db).get())?.rest).not.toBeNull();
    });
    utils.unmount();
    clock.ms += 60_000;
    render(<TrainScreen db={db} now={now} timeZone={TZ} newId={newId} />);
    expect((await screen.findByRole('timer')).textContent).toMatch(/Rest 2:00/);
    clock.ms -= 60_000;
  });

  it('groups two exercises with "Superset with next"', async () => {
    const { user, db } = await setup();
    await startUpper(user);
    await user.click(screen.getByRole('button', { name: 'Superset Barbell bench press with next' }));
    await waitFor(async () => {
      expect((await createDraftRepo(db).get())?.entries.map((e) => e.supersetGroup)).toEqual([0, 0, 0]);
    });
  });
});

describe('Logger: draft and finish', () => {
  it('the draft survives an unmount and remount', async () => {
    const { user, db, utils } = await setup();
    await startUpper(user);
    await user.click(screen.getByRole('button', { name: 'Reps up, set 1, Barbell bench press' }));
    await user.click(screen.getByRole('button', { name: 'Log set 1, Barbell bench press' }));
    await waitFor(async () => {
      expect(await done(db)).toHaveLength(1);
    });
    utils.unmount();
    render(<TrainScreen db={db} now={now} timeZone={TZ} newId={newId} />);
    const log2 = await screen.findByRole('button', { name: 'Log set 2, Barbell bench press' });
    expect(screen.getByRole('button', { name: 'Undo set 1, Barbell bench press' })).toBeTruthy();
    expect(log2).toBeTruthy();
  });

  it('finishing writes one workout with the done sets, shows records, and clears the draft', async () => {
    const { user, db } = await setup();
    await startUpper(user);
    await user.click(screen.getByRole('button', { name: 'Reps up, set 1, Barbell bench press' }));
    await user.click(screen.getByRole('button', { name: 'Log set 1, Barbell bench press' }));
    expect(await screen.findByLabelText('Record, set 1, Barbell bench press')).toBeTruthy();
    act(() => {
      clock.ms += 45 * 60_000;
    });
    await user.click(screen.getByRole('button', { name: 'Finish workout' }));
    expect((await screen.findByRole('region', { name: 'Workout finished' })).textContent).toMatch(
      /45 min · 1 exercise · 1 set · 1 record beaten/,
    );
    const workouts = await createWorkoutRepo(db).all();
    expect(workouts).toHaveLength(2);
    expect(workouts[1]).toMatchObject({ date: '2026-12-16', startTime: '17:00', endTime: '17:45', source: 'manual' });
    expect(workouts[1]?.entries).toEqual([
      { exerciseId: BENCH, supersetGroup: null, sets: [{ type: 'working', loadKg: 80, reps: 9, effort: null }] },
    ]);
    expect(await createDraftRepo(db).get()).toBeUndefined();
    clock.ms -= 45 * 60_000;
  });

  it('adds an exercise by search, and discards after confirming', async () => {
    const { user, db } = await setup();
    await user.click(screen.getByRole('button', { name: 'Empty workout' }));
    await screen.findByRole('heading', { name: /Workout · started/ });
    await user.type(screen.getByRole('searchbox', { name: 'Find exercise' }), 'bench');
    await user.click(screen.getByRole('button', { name: 'Add Barbell bench press' }));
    expect(await screen.findByRole('button', { name: 'Log set 2, Barbell bench press' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    await user.click(screen.getByRole('button', { name: 'Confirm discard' }));
    await waitFor(async () => {
      expect(await createDraftRepo(db).get()).toBeUndefined();
    });
    expect(await createWorkoutRepo(db).all()).toHaveLength(1);
  });
});

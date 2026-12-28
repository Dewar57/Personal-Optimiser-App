// @vitest-environment jsdom
// Every form that can stay open while another device changes its record
// (roadmap `y-1`): it must not overwrite that version without asking.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import type { PoeDb } from '../storage/db.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { Food } from '../storage/schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS, DEFAULT_STRENGTH_SETTINGS } from '../storage/schema/settings.ts';
import type { Exercise, Routine, Workout } from '../storage/schema/strength.ts';
import { freshDb } from '../test/db.ts';
import { fdcOats, labelMilk, milkEntry, noSeed, porridge, quickAdd } from '../test/foodFixtures.ts';
import { maintain, tapeDay } from '../test/logRefitFixtures.ts';
import { FoodScreen } from './food/FoodScreen.tsx';
import { GoalPage } from './settings/GoalPage.tsx';
import { SettingsScreen } from './settings/SettingsScreen.tsx';
import { MeasurePage } from './body/MeasurePage.tsx';
import { TodayScreen } from './today/TodayScreen.tsx';
import { TrainScreen } from './train/TrainScreen.tsx';

const NOW = new Date('2026-12-20T11:30:00Z');
const TZ = 'Europe/Prague';
type User = ReturnType<typeof userEvent.setup>;

const push: Exercise = {
  id: 'push',
  name: 'Push-up',
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: [] },
  archived: false,
  origin: 'user',
  schemaVersion: 1,
};
const routine: Routine = { id: 'r1', name: 'Push', archived: false, items: [], schemaVersion: 1 };
const workout: Workout = {
  id: 'w1',
  date: '2026-12-10',
  timeZone: TZ,
  source: 'manual',
  entries: [{ exerciseId: 'push', sets: [{ type: 'working', loadKg: 5, reps: 8, effort: null }] }],
  schemaVersion: 1,
};
const day: DayLog = {
  date: '2026-12-20',
  timeZone: TZ,
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: null,
  schemaVersion: 1,
};

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const field = (name: string | RegExp) => screen.findByLabelText<HTMLInputElement>(name);
async function retype(user: User, name: string | RegExp, value: string) {
  const input = await field(name);
  await user.clear(input);
  await user.type(input, value);
}
const today = (db: PoeDb) => <TodayScreen db={db} now={NOW} timeZone={TZ} />;
const openWeight = async (user: User) => user.click(await screen.findByRole('button', { name: /^Weigh-in/ }));
const food = (db: PoeDb) => <FoodScreen seed={noSeed} db={db} now={NOW} timeZone={TZ} />;

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

interface Form {
  name: string;
  table: string;
  opened: object;
  /** As another device leaves it while the form is open. */
  other: object;
  hash?: string;
  screen: (db: PoeDb) => ReactNode;
  /** Opens the form. */
  open: (user: User) => Promise<unknown>;
  /** Changes one field, without saving. */
  edit: (user: User) => Promise<void>;
  save: string;
  /** What the stored record then holds of the edit. */
  mine: object;
}

const forms: Form[] = [
  {
    name: 'the weight of a day',
    table: 'dayLogs',
    opened: day,
    other: { ...day, weightKg: { value: 79, quality: 'measured', source: 'manual' }, flags: { sick: true } },
    screen: today,
    open: openWeight,
    edit: (user) => retype(user, 'Weight', '81'),
    save: 'Save',
    // Only the weight is written over; the rest is the other version's.
    mine: { weightKg: { value: 81 } },
  },
  {
    name: 'the alcohol units of a day',
    table: 'dayLogs',
    opened: { ...day, flags: { alcoholUnits: 1 } },
    other: { ...day, flags: { alcoholUnits: 3 } },
    screen: today,
    open: async (user) => user.click(await screen.findByRole('button', { name: /^Alcohol units/ })),
    edit: (user) => retype(user, 'Alcohol', '2'),
    save: 'Save',
    mine: { flags: { alcoholUnits: 2 } },
  },
  {
    name: 'the measurements of a day',
    table: 'bodyMeasurements',
    opened: tapeDay,
    other: { ...tapeDay, sites: { waist: { readingsCm: [86], quality: 'measured', source: 'manual' } } },
    screen: (db) => <MeasurePage db={db} now={NOW} timeZone={TZ} />,
    open: () => field('Waist, first reading, cm'),
    edit: (user) => retype(user, 'Waist, first reading, cm', '85'),
    save: 'Save',
    mine: { sites: { ...tapeDay.sites, waist: { readingsCm: [85, 84.9], quality: 'measured', source: 'manual' } } },
  },
  {
    name: 'the energy settings',
    table: 'settings',
    opened: DEFAULT_ENERGY_SETTINGS,
    other: { ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { alpha: 0.2 } },
    screen: (db) => <SettingsScreen path="advanced" db={db} />,
    open: () => screen.findByRole('button', { name: 'Save advanced settings' }),
    edit: (user) => retype(user, /Calorie target app floor/, '1600'),
    save: 'Save advanced settings',
    mine: { legacyConfig: { calFloor: 1600 } },
  },
  {
    name: 'the goal from today',
    table: 'energyGoals',
    opened: maintain,
    other: { ...maintain, goalOffsetKcal: -275 },
    screen: (db) => <GoalPage db={db} now={NOW} timeZone={TZ} />,
    open: () => screen.findByRole('button', { name: 'Save goal' }),
    edit: async (user) => {
      await user.selectOptions(screen.getByRole('combobox', { name: /Daily target/ }), '275');
    },
    save: 'Save goal',
    mine: { ...maintain, goalOffsetKcal: 275 },
  },
  {
    name: 'the strength settings',
    table: 'settings',
    opened: DEFAULT_STRENGTH_SETTINGS,
    other: { ...DEFAULT_STRENGTH_SETTINGS, effortInput: 'rpe' },
    screen: (db) => <SettingsScreen path="training" db={db} />,
    open: () => screen.findByRole('button', { name: 'Save strength settings' }),
    edit: (user) => retype(user, /Default rest/, '150'),
    save: 'Save strength settings',
    mine: { effortInput: 'rir', defaultRestSec: 150 },
  },
  {
    name: 'a routine',
    table: 'routines',
    opened: routine,
    other: { ...routine, name: 'Push A' },
    screen: (db) => <TrainScreen db={db} subPath="routines" />,
    open: async (user) => user.click(await screen.findByRole('button', { name: 'Edit Push' })),
    edit: (user) => retype(user, 'Routine name', 'Push B'),
    save: 'Save routine',
    mine: { name: 'Push B' },
  },
  {
    name: 'an exercise',
    table: 'exercises',
    opened: push,
    other: { ...push, restSec: 60 },
    screen: (db) => <TrainScreen db={db} subPath="library" />,
    open: async (user) => user.click(await screen.findByRole('button', { name: 'Edit Push-up' })),
    edit: (user) => retype(user, 'Name', 'Press-up'),
    save: 'Save exercise',
    mine: { name: 'Press-up' },
  },
  {
    name: 'a finished workout',
    table: 'workouts',
    opened: workout,
    other: { ...workout, entries: [...workout.entries, { exerciseId: 'push', sets: [{ type: 'working', loadKg: 10, reps: 3, effort: null }] }] },
    screen: (db) => <TrainScreen db={db} subPath="history/w1" />,
    open: async (user) => user.click(await screen.findByRole('button', { name: 'Edit' })),
    edit: (user) => retype(user, 'Reps, set 1, Push-up', '9'),
    save: 'Save changes',
    mine: { entries: [{ exerciseId: 'push', sets: [{ type: 'working', loadKg: 5, reps: 9, effort: null }] }] },
  },
  {
    name: 'a logged food',
    table: 'foodEntries',
    opened: milkEntry,
    other: { ...milkEntry, time: '06:00' },
    hash: `#/food/entry/${milkEntry.id}`,
    screen: food,
    open: () => field(/^Amount/),
    edit: (user) => retype(user, /^Amount/, '300'),
    save: 'Save',
    mine: { amount: 300, time: milkEntry.time },
  },
  {
    name: 'a quick add',
    table: 'foodEntries',
    opened: quickAdd,
    other: { ...quickAdd, name: 'Oběd' },
    hash: `#/food/entry/${quickAdd.id}`,
    screen: food,
    open: () => field('Name (optional)'),
    edit: (user) => retype(user, 'Name (optional)', 'Večeře'),
    save: 'Save',
    mine: { name: 'Večeře' },
  },
  {
    name: 'a food',
    table: 'foods',
    opened: labelMilk,
    other: { ...labelMilk, brand: 'Jiná', revision: 3 } satisfies Food,
    hash: `#/food/edit/${labelMilk.id}`,
    screen: food,
    open: () => field('Name (Czech)'),
    edit: (user) => retype(user, 'Name (Czech)', 'Mléko'),
    save: 'Save',
    mine: { name: 'Mléko', revision: 4 },
  },
  {
    name: 'a recipe',
    table: 'foods',
    opened: porridge,
    other: { ...porridge, note: 'jinak', revision: 2 } satisfies Food,
    hash: `#/food/recipe/${porridge.id}`,
    screen: food,
    open: () => field('Name (Czech)'),
    edit: (user) => retype(user, 'Name (Czech)', 'Kaše'),
    save: 'Save',
    mine: { name: 'Kaše', revision: 3 },
  },
];

const keyOf = (record: object): string => ('id' in record ? String(record.id) : (record as { date: string }).date);

describe.each(forms)('$name open while another device changes it', ({ table, opened, other, hash = '', screen: ui, open, edit, save, mine }) => {
  const key = keyOf(opened);
  async function setup() {
    const db = freshDb();
    const store = db.table<object, string>(table);
    await db.exercises.put(push);
    await db.foods.bulkPut([fdcOats, labelMilk]);
    await store.put(opened);
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    const user = userEvent.setup();
    render(ui(db));
    await open(user);
    /** A change that arrives now, and that the screen has seen. */
    const arrive = async (record: object | null) => {
      await act(async () => {
        if (record === null) await store.delete(key);
        else await store.put(record);
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
    };
    /** A saved food form goes to another address after the write; if a test ends before that, the next one is moved there. */
    const left = () =>
      waitFor(() => {
        if (hash !== '') expect(window.location.hash).not.toBe(hash);
      });
    return { db, user, arrive, left, stored: () => store.get(key) };
  }

  it('asks at Save, and "Save mine" keeps the other version in the conflict list', async () => {
    const { db, user, arrive, left, stored } = await setup();
    await edit(user);
    await arrive(other);
    await user.click(button(save));
    await screen.findByRole('dialog', { name: /^Changed while you were editing: / });
    expect(await stored()).toEqual(other);
    await user.click(button('Save mine'));
    await waitFor(async () => {
      expect(await stored()).toMatchObject(mine);
    });
    // The dialog closes after the write, so the record can be stored first.
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    await left();
    expect(await db.syncConflicts.toArray()).toMatchObject([{ table, key, local: mine, remote: other, kept: 'local' }]);
  });

  it('"Take the other one" writes nothing', async () => {
    const { db, user, arrive, stored } = await setup();
    await edit(user);
    await arrive(other);
    await user.click(button(save));
    await user.click(await screen.findByRole('button', { name: 'Take the other one' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(await stored()).toEqual(other);
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('saves without a question when nothing changed', async () => {
    const { db, user, left, stored } = await setup();
    await edit(user);
    await user.click(button(save));
    await waitFor(async () => {
      // The revision in `mine` counts the other version too.
      const edited = Object.entries(mine).filter(([field]) => field !== 'revision');
      expect(await stored()).toMatchObject(Object.fromEntries(edited));
    });
    await left();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it.skipIf(table === 'settings')('does not bring back a record deleted elsewhere without asking', async () => {
    const { db, user, arrive, stored } = await setup();
    await edit(user);
    await arrive(null);
    await user.click(button(save));
    await screen.findByRole('dialog', { name: /^Deleted while you were editing: / });
    await user.click(button('Leave it deleted'));
    expect(await stored()).toBeUndefined();
    expect(await db.syncConflicts.count()).toBe(0);
  });
});

describe('a goal from the same day on two devices', () => {
  it('asks when the other device was first, and keeps its goal in the conflict list', async () => {
    const db = freshDb();
    render(<GoalPage db={db} now={NOW} timeZone={TZ} />);
    const user = userEvent.setup();
    await user.selectOptions(await screen.findByRole('combobox', { name: /Daily target/ }), '275');
    await act(() => db.energyGoals.put(maintain));
    await user.click(button('Save goal'));
    await screen.findByRole('dialog', { name: 'Changed while you were editing: the goal from 20.12.2026' });
    await user.click(button('Save mine'));
    await screen.findByText('Goal saved, valid from 20.12.2026.');
    expect(await db.energyGoals.toArray()).toEqual([{ ...maintain, goalOffsetKcal: 275 }]);
    expect(await db.syncConflicts.toArray()).toMatchObject([{ table: 'energyGoals', key: maintain.date, remote: maintain }]);
  });
});

describe('forms that stay open', () => {
  const setup = async () => {
    const db = freshDb();
    await db.dayLogs.put(day);
    render(today(db));
    const user = userEvent.setup();
    await openWeight(user);
    return { db, user };
  };
  const sick = { ...day, flags: { sick: true } };
  const heavier: DayLog = { ...sick, weightKg: { value: 82, quality: 'measured', source: 'manual' } };
  const seen = (name: string) =>
    waitFor(() => {
      expect(screen.getByRole('button', { name, hidden: true })).toBeDefined();
    });

  it('the sheet of a weight keeps typed text when the day changes', async () => {
    const { db, user } = await setup();
    await retype(user, 'Weight', '81,5');
    await act(() => db.dayLogs.put(heavier));
    await seen('Weigh-in 82 kg');
    expect((await field('Weight')).value).toBe('81,5');
  });

  it('an untouched sheet shows the change at once, and then saves without a question', async () => {
    const { db, user } = await setup();
    await act(() => db.dayLogs.put(heavier));
    await waitFor(async () => {
      expect((await field('Weight')).value).toBe('82');
    });
    await retype(user, 'Weight', '81');
    await user.click(button('Save'));
    await seen('Weigh-in 81 kg');
    expect(await db.dayLogs.toArray()).toMatchObject([{ weightKg: { value: 81 }, flags: { sick: true } }]);
    // And once more: the next edit is based on what was just saved.
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    await openWeight(user);
    await retype(user, 'Weight', '83');
    await user.click(button('Save'));
    await seen('Weigh-in 83 kg');
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('another value of the same day may change meanwhile: both stay, without a question', async () => {
    const { db, user } = await setup();
    await retype(user, 'Weight', '81');
    await act(() => db.dayLogs.put(sick));
    await user.click(button('Save'));
    await seen('Weigh-in 81 kg');
    expect(screen.queryByRole('dialog', { name: /while you were editing/ })).toBeNull();
    expect(await db.dayLogs.toArray()).toMatchObject([{ weightKg: { value: 81 }, flags: { sick: true } }]);
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('taking the other version closes the sheet and shows it', async () => {
    const { db, user } = await setup();
    await retype(user, 'Weight', '81');
    await db.dayLogs.put(heavier);
    await user.click(button('Save'));
    await user.click(await screen.findByRole('button', { name: 'Take the other one' }));
    await seen('Weigh-in 82 kg');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Nothing saved. The other version of 20.12.2026 stays.');
  });

  it('a workout is edited as it is when Edit is tapped, not when the page was opened', async () => {
    const db = freshDb();
    await db.exercises.put(push);
    await db.workouts.put(workout);
    const user = userEvent.setup();
    render(<TrainScreen db={db} subPath="history/w1" />);
    await screen.findByRole('button', { name: 'Edit' });
    const longer: Workout = { ...workout, entries: [...workout.entries, { exerciseId: 'push', sets: [{ type: 'working', loadKg: 10, reps: 3, effort: null }] }] };
    await act(() => db.workouts.put(longer));
    await screen.findByText('10 kg');
    await user.click(button('Edit'));
    await user.click(button('Save changes'));
    await screen.findByText('Workout saved.');
    expect(await db.workouts.get('w1')).toEqual(longer);
  });

  it('Escape goes back to the form with the typed text', async () => {
    const { db, user } = await setup();
    await retype(user, 'Weight', '81');
    await db.dayLogs.put(heavier);
    await user.click(button('Save'));
    fireEvent(await screen.findByRole('dialog', { name: /^Changed while/ }), new Event('close'));
    expect(screen.queryByRole('dialog', { name: /^Changed while/ })).toBeNull();
    // The sheet under the question is still open.
    expect(screen.getByRole('dialog', { name: /^Weight/ })).toBeDefined();
    expect((await field('Weight')).value).toBe('81');
    expect(await db.dayLogs.get(day.date)).toEqual(heavier);
  });
});

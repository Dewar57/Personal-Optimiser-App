// @vitest-environment jsdom
// Every delete happens at once and can be taken back (design step 1, §6): each
// row of the plan's table, through its screen.
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { clearUndoLine } from '../app/undo.ts';
import { UndoLine } from '../app/UndoLine.tsx';
import type { PoeDb } from '../storage/db.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { Exercise, Routine, Workout } from '../storage/schema/strength.ts';
import { freshDb } from '../test/db.ts';
import { fdcOats, labelMilk, milkEntry, noSeed, porridge, quickAdd } from '../test/foodFixtures.ts';
import { maintain } from '../test/logRefitFixtures.ts';
import { startAt } from '../test/weekStrip.ts';
import { MeasurePage } from './body/MeasurePage.tsx';
import { FoodScreen } from './food/FoodScreen.tsx';
import { GoalPage } from './settings/GoalPage.tsx';
import { TodayScreen } from './today/TodayScreen.tsx';
import { TrainScreen } from './train/TrainScreen.tsx';

const NOW = new Date('2026-12-20T11:30:00Z');
const TZ = 'Europe/Prague';

const press: Exercise = {
  id: 'press',
  name: 'Push-up',
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: [] },
  archived: false,
  origin: 'user',
  schemaVersion: 1,
};
const spare: Exercise = { ...press, id: 'spare', name: 'Dip' };
const routine: Routine = { id: 'r1', name: 'Push', archived: false, items: [], schemaVersion: 1 };
const workout: Workout = {
  id: 'w1',
  date: '2026-12-10',
  timeZone: TZ,
  source: 'manual',
  entries: [{ exerciseId: 'press', sets: [{ type: 'working', loadKg: 5, reps: 8, effort: null }] }],
  schemaVersion: 1,
};
const day: DayLog = {
  date: '2026-12-20',
  timeZone: TZ,
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  waistCm: { value: 85, quality: 'measured', source: 'manual' },
  intakeKcal: { value: 2500, quality: 'estimated', source: 'csv-import' },
  isTrainingDay: null,
  schemaVersion: 1,
};

interface Row {
  name: string;
  table: string;
  record: { id: string } | { date: string };
  /** The same record as another tab writes it before the Undo. */
  other: object;
  hash?: string;
  screen: (db: PoeDb) => ReactNode;
  /** The button that deletes it. */
  button: string;
  /** What the line calls it. */
  what: string;
}

const food = (db: PoeDb) => <FoodScreen seed={noSeed} db={db} now={NOW} timeZone={TZ} />;

const rows: Row[] = [
  { name: 'food entry', table: 'foodEntries', record: milkEntry, other: { ...milkEntry, amount: 100 }, hash: `#/food/entry/${milkEntry.id}`, screen: food, button: 'Delete', what: milkEntry.name },
  { name: 'quick add', table: 'foodEntries', record: quickAdd, other: { ...quickAdd, name: 'Oběd' }, hash: `#/food/entry/${quickAdd.id}`, screen: food, button: 'Delete', what: quickAdd.name },
  { name: 'food', table: 'foods', record: labelMilk, other: { ...labelMilk, brand: 'Jiná' }, hash: `#/food/edit/${labelMilk.id}`, screen: food, button: 'Delete', what: labelMilk.name },
  { name: 'exercise', table: 'exercises', record: spare, other: { ...spare, restSec: 60 }, screen: (db) => <TrainScreen db={db} subPath="library" />, button: 'Delete Dip', what: 'Dip' },
  { name: 'routine', table: 'routines', record: routine, other: { ...routine, archived: true }, screen: (db) => <TrainScreen db={db} subPath="routines" />, button: 'Delete Push', what: 'Push' },
  { name: 'workout', table: 'workouts', record: workout, other: { ...workout, entries: [] }, screen: (db) => <TrainScreen db={db} subPath="history/w1" />, button: 'Delete workout', what: 'the workout of 10.12.2026' },
  { name: 'goal change', table: 'energyGoals', record: maintain, other: { ...maintain, goalOffsetKcal: -275 }, screen: (db) => <GoalPage db={db} now={NOW} timeZone={TZ} />, button: 'Delete the goal from 20.12.2026', what: 'the goal from 20.12.2026' },
];

const line = () => document.querySelector('.undo-line')?.textContent;

afterEach(() => {
  cleanup();
  act(clearUndoLine);
  startAt('');
});

describe.each(rows)('deleting a $name', ({ table, record, other, hash = '', screen: ui, button, what }) => {
  const key = 'id' in record ? record.id : record.date;
  async function deleteIt() {
    const db = freshDb();
    const store = db.table<object, string>(table);
    await db.exercises.put(press);
    await store.put(record);
    startAt(hash);
    const user = userEvent.setup();
    render(
      <>
        {ui(db)}
        <UndoLine />
      </>,
    );
    await user.click(await screen.findByRole('button', { name: button }));
    await waitFor(() => {
      expect(line()).toBe(`Deleted: ${what}Undo`);
    });
    expect(await store.get(key)).toBeUndefined();
    return { store, user };
  }

  it('happens at once, and Undo writes the same record back', async () => {
    const { store, user } = await deleteIt();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => {
      expect(line()).toBe(`Back again: ${what}`);
    });
    expect(await store.get(key)).toEqual(record);
  });

  it('cannot be undone over a record that exists again, and the line says so', async () => {
    const { store, user } = await deleteIt();
    await act(() => store.put(other));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => {
      expect(line()).toBe(`It exists again, so nothing was changed: ${what}`);
    });
    expect(await store.get(key)).toEqual(other);
  });
});

describe('deleting a recipe and a food in use', () => {
  async function open(hash: string) {
    const db = freshDb();
    await db.foods.bulkPut([fdcOats, labelMilk, porridge]);
    startAt(hash);
    const user = userEvent.setup();
    render(
      <>
        {food(db)}
        <UndoLine />
      </>,
    );
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    return { db, user };
  }

  it('brings a recipe back', async () => {
    const { db, user } = await open(`#/food/recipe/${porridge.id}`);
    await waitFor(() => {
      expect(line()).toBe(`Deleted: ${porridge.name}Undo`);
    });
    expect(await db.foods.count()).toBe(2);
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => {
      expect(line()).toBe(`Back again: ${porridge.name}`);
    });
    expect((await db.foods.get(porridge.id))?.recipe?.ingredients).toEqual(porridge.recipe?.ingredients);
  });

  it('says that a food in use was archived, and takes it out of the archive', async () => {
    const { db, user } = await open(`#/food/edit/${labelMilk.id}`);
    await waitFor(() => {
      expect(line()).toBe(`Archived, still in use: ${labelMilk.name}Undo`);
    });
    expect((await db.foods.get(labelMilk.id))?.archived).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => {
      expect(line()).toBe(`Back again: ${labelMilk.name}`);
    });
    expect((await db.foods.get(labelMilk.id))?.archived).toBe(false);
  });
});

describe('deleting one value of a day', () => {
  const measured = (value: number) => ({ value, quality: 'measured', source: 'manual' }) as const;
  const MISSING = { value: null, source: 'missing' } as const;
  const withoutWaist: DayLog = { ...day };
  delete withoutWaist.waistCm;
  const today = (db: PoeDb) => <TodayScreen db={db} now={NOW} timeZone={TZ} />;
  const drank: DayLog = { ...day, flags: { sick: true, alcoholUnits: 2 } };

  /** `page`: where it is deleted. `gone`: the day after it. `again`: what another tab writes there before the Undo. */
  const values = [
    {
      name: 'weight',
      page: today,
      remove: async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(await screen.findByRole('button', { name: 'Weigh-in 80 kg' }));
        await user.click(screen.getByRole('button', { name: 'Delete' }));
      },
      what: 'weight 80 kg, 20.12.2026',
      gone: { ...drank, weightKg: MISSING },
      again: { ...drank, weightKg: measured(81) },
    },
    {
      name: 'old waist',
      page: (db: PoeDb) => <MeasurePage db={db} now={NOW} timeZone={TZ} />,
      remove: async (user: ReturnType<typeof userEvent.setup>) => user.click(await screen.findByRole('button', { name: 'Delete the old waist' })),
      what: 'waist 85 cm, 20.12.2026',
      gone: { ...withoutWaist, flags: drank.flags },
      again: { ...drank, waistCm: measured(84) },
    },
    {
      name: 'units',
      page: today,
      remove: async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(await screen.findByRole('button', { name: /^Alcohol units/ }));
        await user.clear(screen.getByLabelText('Alcohol'));
        await user.click(screen.getByRole('button', { name: 'Save' }));
      },
      what: '2 units of alcohol, 20.12.2026',
      gone: { ...day, flags: { sick: true } },
      again: { ...drank, flags: { sick: true, alcoholUnits: 0 } },
    },
  ];

  describe.each(values)('$name', ({ page, remove, what, gone, again }) => {
    async function deleteIt() {
      const db = freshDb();
      await db.dayLogs.put(drank);
      startAt('#/today?day=today');
      const user = userEvent.setup();
      render(
        <>
          {page(db)}
          <UndoLine />
        </>,
      );
      await remove(user);
      await waitFor(() => {
        expect(line()).toBe(`Deleted: ${what}Undo`);
      });
      expect(await db.dayLogs.get(day.date)).toEqual(gone);
      return { db, user };
    }

    it('happens at once, and Undo puts back only this value', async () => {
      const { db, user } = await deleteIt();
      // The rest of the day has changed since.
      await act(() => db.dayLogs.put({ ...gone, isTrainingDay: true }));
      await user.click(screen.getByRole('button', { name: 'Undo' }));
      await waitFor(() => {
        expect(line()).toBe(`Back again: ${what}`);
      });
      expect(await db.dayLogs.get(day.date)).toEqual({ ...drank, isTrainingDay: true });
    });

    it('cannot be undone over a value that exists again, and the line says so', async () => {
      const { db, user } = await deleteIt();
      await act(() => db.dayLogs.put(again as DayLog));
      await user.click(screen.getByRole('button', { name: 'Undo' }));
      await waitFor(() => {
        expect(line()).toBe(`It exists again, so nothing was changed: ${what}`);
      });
      expect(await db.dayLogs.get(day.date)).toEqual(again);
    });
  });
});

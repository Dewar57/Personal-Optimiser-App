import { describe, expect, it } from 'vitest';
import { freshDb } from '../test/db.ts';
import { FakePocketBase } from '../test/fakePocketBase.ts';
import { fdcOats, labelMilk, milkEntry, porridge } from '../test/foodFixtures.ts';
import { focusPill, focusTaken, maintain, tapeDay } from '../test/logRefitFixtures.ts';
import { ChangedMeanwhileError } from './changedMeanwhile.ts';
import { createBodyMeasurementRepo } from './repos/bodyMeasurementRepo.ts';
import { createDayLogRepo } from './repos/dayLogRepo.ts';
import { createEnergyGoalRepo } from './repos/energyGoalRepo.ts';
import { createExerciseRepo } from './repos/exerciseRepo.ts';
import { createFoodEntryRepo } from './repos/foodEntryRepo.ts';
import { createFoodRepo, type FoodContent } from './repos/foodRepo.ts';
import { createRoutineRepo } from './repos/routineRepo.ts';
import { createSettingsRepo } from './repos/settingsRepo.ts';
import { createSupplementEntryRepo } from './repos/supplementEntryRepo.ts';
import { createWorkoutRepo } from './repos/workoutRepo.ts';
import type { DayLog } from './schema/dayLog.ts';
import type { Food } from './schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS, DEFAULT_STRENGTH_SETTINGS } from './schema/settings.ts';
import type { Exercise, Routine, Workout } from './schema/strength.ts';
import { signIn, syncNow } from './sync/engine.ts';
import { keepVersion } from './sync/resolve.ts';

const day: DayLog = {
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: null,
  schemaVersion: 1,
};
const weighed = (value: number): DayLog => ({ ...day, weightKg: { value, quality: 'measured', source: 'manual' } });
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
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  source: 'manual',
  entries: [{ exerciseId: 'push', sets: [{ type: 'working', loadKg: 0, reps: 10, effort: null }] }],
  schemaVersion: 1,
};

type Put = (db: ReturnType<typeof freshDb>, mine: object, edit?: object) => Promise<void>;

/** Every record a form edits: as opened, as another device left it, and as typed here. */
const cases = [
  {
    table: 'dayLogs',
    versions: [day, weighed(81), weighed(82)],
    put: (db, mine, edit) => createDayLogRepo(db).put(mine as DayLog, edit as never),
  },
  {
    table: 'exercises',
    versions: [push, { ...push, restSec: 60 }, { ...push, restSec: 90 }],
    put: (db, mine, edit) => createExerciseRepo(db).put(mine as Exercise, edit as never),
  },
  {
    table: 'routines',
    versions: [routine, { ...routine, name: 'Push A' }, { ...routine, name: 'Push B' }],
    put: (db, mine, edit) => createRoutineRepo(db).put(mine as Routine, edit as never),
  },
  {
    table: 'workouts',
    versions: [workout, { ...workout, startTime: '18:00' }, { ...workout, startTime: '19:00' }],
    put: (db, mine, edit) => createWorkoutRepo(db).put(mine as Workout, edit as never),
  },
  {
    table: 'foodEntries',
    versions: [milkEntry, { ...milkEntry, time: '08:00' }, { ...milkEntry, time: '09:00' }],
    put: (db, mine, edit) => createFoodEntryRepo(db).put(mine as typeof milkEntry, edit as never),
  },
  {
    table: 'energyGoals',
    versions: [maintain, { ...maintain, goalOffsetKcal: -275 }, { ...maintain, goalOffsetKcal: 275 }],
    put: (db, mine, edit) => createEnergyGoalRepo(db).put(mine as typeof maintain, edit as never),
  },
  {
    table: 'bodyMeasurements',
    versions: [tapeDay, { ...tapeDay, note: 'A' }, { ...tapeDay, note: 'B' }],
    put: (db, mine, edit) => createBodyMeasurementRepo(db).put(mine as typeof tapeDay, edit as never),
  },
  {
    table: 'supplementEntries',
    versions: [focusTaken, { ...focusTaken, time: '08:00' }, { ...focusTaken, time: '09:00' }],
    put: (db, mine, edit) => createSupplementEntryRepo(db).put(mine as typeof focusTaken, edit as never),
  },
  {
    table: 'settings',
    versions: [
      DEFAULT_ENERGY_SETTINGS,
      { ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -275 },
      { ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: 275 },
    ],
    put: (db, mine, edit) => createSettingsRepo(db).saveEnergy(mine as typeof DEFAULT_ENERGY_SETTINGS, edit as never),
  },
  {
    table: 'settings',
    versions: [
      DEFAULT_STRENGTH_SETTINGS,
      { ...DEFAULT_STRENGTH_SETTINGS, defaultRestSec: 90 },
      { ...DEFAULT_STRENGTH_SETTINGS, defaultRestSec: 180 },
    ],
    put: (db, mine, edit) => createSettingsRepo(db).saveStrength(mine as typeof DEFAULT_STRENGTH_SETTINGS, edit as never),
  },
] satisfies {
  table: string;
  versions: [opened: object, other: object, mine: object];
  put: Put;
}[];

const keyOf = (record: object): string => ('id' in record ? String(record.id) : (record as DayLog).date);

describe.each(cases.map((c) => ({ ...c, name: `${c.table}/${keyOf(c.versions[0])}` })))('an edit of $name', ({ table, versions, put: write }) => {
  const put: Put = write;
  const [opened, other, mine] = versions;
  const key = keyOf(opened);
  const setup = async (stored: object | null) => {
    const db = freshDb();
    if (table !== 'exercises') await db.exercises.put(push);
    await db.foods.put(labelMilk);
    await db.supplements.put(focusPill);
    if (stored !== null) await db.table<object, string>(table).put(stored);
    return { db, stored: () => db.table<object, string>(table).get(key) };
  };

  it('is saved when nothing changed meanwhile', async () => {
    const { db, stored } = await setup(opened);
    await put(db, mine, { basedOn: opened });
    expect(await stored()).toEqual(mine);
    // A double tap on Save.
    await put(db, mine, { basedOn: opened });
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('is refused, writing nothing, when another version is stored now', async () => {
    const { db, stored } = await setup(other);
    const error = await put(db, mine, { basedOn: opened }).then(
      () => null,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ChangedMeanwhileError);
    expect(error).toMatchObject({ mine, other });
    expect(await stored()).toEqual(other);
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('"Save mine" writes it, and the other version can be brought back from the conflict list', async () => {
    const { db, stored } = await setup(other);
    await put(db, mine, { basedOn: other, keepOther: true });
    expect(await stored()).toEqual(mine);
    const conflicts = await db.syncConflicts.toArray();
    expect(conflicts).toMatchObject([{ table, key, local: mine, remote: other, kept: 'local', reason: 'concurrentEdit', resolvedAt: null }]);
    expect(await keepVersion(db, conflicts[0]?.id ?? '', 'remote')).toEqual({ ok: true });
    expect(await stored()).toEqual(other);
  });

  it('asks again when the other version changed once more while the question was open', async () => {
    const { db } = await setup(opened);
    await expect(put(db, mine, { basedOn: other, keepOther: true })).rejects.toBeInstanceOf(ChangedMeanwhileError);
    expect(await db.syncConflicts.count()).toBe(0);
  });

  // Settings that are not stored are the defaults, so they are never "deleted".
  it.skipIf(table === 'settings')('does not bring back a deleted record without asking', async () => {
    const { db, stored } = await setup(null);
    await expect(put(db, mine, { basedOn: opened })).rejects.toMatchObject({ other: null });
    expect(await stored()).toBeUndefined();
    await put(db, mine, { basedOn: null, keepOther: true });
    expect(await stored()).toEqual(mine);
    expect(await db.syncConflicts.toArray()).toMatchObject([{ local: mine, remote: null }]);
  });

  it('without a form behind it is written as before', async () => {
    const { db, stored } = await setup(other);
    await put(db, mine);
    expect(await stored()).toEqual(mine);
    expect(await db.syncConflicts.count()).toBe(0);
  });
});

describe('an edit of a food or recipe', () => {
  const { id, kind, basis, nutrients, servings, source, quality, densityGPerMl, densityQuality } = labelMilk;
  const content: FoodContent = { id, kind, name: 'Mléko moje', basis, nutrients, servings, source, quality, densityGPerMl, densityQuality };
  const theirs: Food = { ...labelMilk, name: 'Mléko jejich', revision: 3 };

  it('"Save mine" keeps the other food in the conflict list', async () => {
    const db = freshDb();
    await db.foods.put(theirs);
    const repo = createFoodRepo(db);
    const refused = repo.save(content, { basedOn: 2, updateEntries: false });
    await expect(refused).rejects.toMatchObject({ mine: { name: 'Mléko moje', revision: 3 }, other: theirs });
    const saved = await repo.save(content, { basedOn: 3, keepOther: true, updateEntries: false });
    expect(saved).toMatchObject({ name: 'Mléko moje', revision: 4 });
    const [conflict] = await db.syncConflicts.toArray();
    expect(conflict).toMatchObject({ table: 'foods', key: labelMilk.id, local: saved, remote: theirs, kept: 'local' });
    expect(await keepVersion(db, conflict?.id ?? '', 'remote')).toEqual({ ok: true });
    expect((await db.foods.get(labelMilk.id))?.name).toBe('Mléko jejich');
  });

  it('"Save mine" keeps the other recipe in the conflict list, once', async () => {
    const db = freshDb();
    const other: Food = { ...porridge, name: 'Jiná kaše', revision: 2 };
    await db.foods.bulkPut([fdcOats, labelMilk, other]);
    const recipe = { ingredients: porridge.recipe?.ingredients ?? [], rawTotalG: null, cookedYieldG: 400 };
    const mine = { id: porridge.id, name: 'Moje kaše', servings: porridge.servings, recipe };
    const repo = createFoodRepo(db);
    const options = { updateEntries: false, densities: new Map() };
    await expect(repo.saveRecipe(mine, { ...options, basedOn: porridge })).rejects.toMatchObject({ mine: { name: 'Moje kaše' }, other });
    expect(await repo.saveRecipe(mine, { ...options, basedOn: other, keepOther: true })).toMatchObject({ name: 'Moje kaše', revision: 3 });
    expect(await db.syncConflicts.toArray()).toMatchObject([{ key: porridge.id, remote: other, kept: 'local' }]);
  });
});

describe('with sync', () => {
  it('"Save mine" reaches the other device as an ordinary change: no second conflict', async () => {
    const pb = new FakePocketBase();
    pb.addUser('kuba@example.com', 'correct horse');
    const deps = { fetchFn: pb.fetch, sleep: () => Promise.resolve() };
    const [here, there] = [freshDb(), freshDb()];
    const syncBoth = async () => {
      for (const db of [here, there, here, there]) expect(await syncNow(db, deps)).toMatchObject({ status: 'ok', problems: [] });
    };
    await createRoutineRepo(here).put(routine);
    for (const db of [here, there]) await signIn(db, deps, { serverUrl: pb.baseUrl, email: 'kuba@example.com', password: 'correct horse' });
    await syncBoth();

    // The form is open here while the other device changes the routine and both sync.
    const other = { ...routine, name: 'Push A' };
    await createRoutineRepo(there).put(other);
    await syncBoth();
    const mine = { ...routine, name: 'Push B' };
    await expect(createRoutineRepo(here).put(mine, { basedOn: routine })).rejects.toBeInstanceOf(ChangedMeanwhileError);
    await createRoutineRepo(here).put(mine, { basedOn: other, keepOther: true });
    await syncBoth();

    for (const db of [here, there]) expect(await db.routines.toArray()).toEqual([mine]);
    expect(await here.syncConflicts.count()).toBe(1);
    expect(await there.syncConflicts.count()).toBe(0);
  });
});

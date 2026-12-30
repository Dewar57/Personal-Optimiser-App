import { dayMarks, type DayMarks } from '../adapters/day-marks.ts';
import { buildFoodWeek, firstDayFor, type FoodWeekDay } from '../adapters/food/week-view.ts';
import { addDays } from '../engines/calendar.ts';
import { getDb, type PoeDb } from '../storage/db.ts';
import { createBodyMeasurementRepo } from '../storage/repos/bodyMeasurementRepo.ts';
import { createDayLogRepo } from '../storage/repos/dayLogRepo.ts';
import { createDraftRepo } from '../storage/repos/draftRepo.ts';
import { createEnergyGoalRepo } from '../storage/repos/energyGoalRepo.ts';
import { createExerciseRepo } from '../storage/repos/exerciseRepo.ts';
import { createFoodDayRepo } from '../storage/repos/foodDayRepo.ts';
import { createFoodEntryRepo } from '../storage/repos/foodEntryRepo.ts';
import { createFoodRepo } from '../storage/repos/foodRepo.ts';
import { createRoutineRepo } from '../storage/repos/routineRepo.ts';
import { createSettingsRepo } from '../storage/repos/settingsRepo.ts';
import { createSupplementEntryRepo } from '../storage/repos/supplementEntryRepo.ts';
import { createSupplementRepo } from '../storage/repos/supplementRepo.ts';
import { createWorkoutRepo } from '../storage/repos/workoutRepo.ts';
import type { BodyMeasurement } from '../storage/schema/body.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { EnergyGoal } from '../storage/schema/energyGoal.ts';
import type { Food, FoodDay, FoodEntry, FoodSettings } from '../storage/schema/food.ts';
import type { EnergySettings, StrengthSettings } from '../storage/schema/settings.ts';
import type { Exercise, Routine, Workout, WorkoutDraft } from '../storage/schema/strength.ts';
import type { Supplement, SupplementEntry } from '../storage/schema/supplement.ts';
import { useLiveQuery, type LiveResult } from './useLiveQuery.ts';

/** All day logs, ascending by date, kept live. */
export function useDayLogs(db: PoeDb = getDb()): LiveResult<DayLog[]> {
  return useLiveQuery(() => createDayLogRepo(db).all(), `dayLogs:${db.name}`);
}

/** All measuring days, ascending by date, kept live. */
export function useBodyMeasurements(db: PoeDb = getDb()): LiveResult<BodyMeasurement[]> {
  return useLiveQuery(() => createBodyMeasurementRepo(db).all(), `bodyMeasurements:${db.name}`);
}

/** The measurements of one day, and its day log, which can hold an old waist; kept live. */
export function useMeasuringDay(date: string, db: PoeDb = getDb()): LiveResult<{ measurement: BodyMeasurement | null; log: DayLog | null }> {
  return useLiveQuery(async () => {
    const [measurement, log] = await Promise.all([createBodyMeasurementRepo(db).get(date), createDayLogRepo(db).get(date)]);
    return { measurement: measurement ?? null, log: log ?? null };
  }, `measuringDay:${db.name}:${date}`);
}

/** All food entries and marked days, kept live. */
export function useFoodLog(db: PoeDb = getDb()): LiveResult<{ entries: FoodEntry[]; days: FoodDay[] }> {
  return useLiveQuery(async () => {
    const [entries, days] = await Promise.all([createFoodEntryRepo(db).all(), createFoodDayRepo(db).all()]);
    return { entries, days };
  }, `foodLog:${db.name}`);
}

/** All foods and recipes, archived included, kept live. Not remembered: the editors fill their form from it once. */
export function useFoods(db: PoeDb = getDb()): LiveResult<Food[]> {
  return useLiveQuery(() => createFoodRepo(db).all(), `foods:${db.name}`, { remember: false });
}

/** One food or recipe, or null when it is not in the library. Not remembered, for the same reason. */
export function useFood(id: string, db: PoeDb = getDb()): LiveResult<Food | null> {
  return useLiveQuery(async () => (await createFoodRepo(db).get(id)) ?? null, `food:${db.name}:${id}`, { remember: false });
}

/** The supplement library, archived included, by name, kept live. */
export function useSupplements(db: PoeDb = getDb()): LiveResult<Supplement[]> {
  return useLiveQuery(() => createSupplementRepo(db).all(), `supplements:${db.name}`);
}

/** All entries of the supplement log, ascending by date, kept live. */
export function useSupplementEntries(db: PoeDb = getDb()): LiveResult<SupplementEntry[]> {
  return useLiveQuery(() => createSupplementEntryRepo(db).all(), `supplementEntries:${db.name}`);
}

/** One supplement, or null when it is not in the library, and whether the log has entries of it. Not remembered: the editor fills its form from it once. */
export function useSupplement(id: string, db: PoeDb = getDb()): LiveResult<{ supplement: Supplement | null; isUsed: boolean }> {
  return useLiveQuery(
    async () => {
      const [supplement, entries] = await Promise.all([
        createSupplementRepo(db).get(id),
        db.supplementEntries.where('supplementId').equals(id).count(),
      ]);
      return { supplement: supplement ?? null, isUsed: entries > 0 };
    },
    `supplement:${db.name}:${id}`,
    { remember: false },
  );
}

/** Stored food settings (or defaults), kept live. */
export function useFoodSettings(db: PoeDb = getDb()): LiveResult<FoodSettings> {
  return useLiveQuery(() => createSettingsRepo(db).getFood(), `foodSettings:${db.name}`);
}

/** Stored energy settings (or defaults), kept live. */
export function useEnergySettings(db: PoeDb = getDb()): LiveResult<EnergySettings> {
  return useLiveQuery(() => createSettingsRepo(db).getEnergy(), `settings:${db.name}`);
}

/** The goal changes, ascending by date, kept live. The goal before the first one is in the energy settings. */
export function useEnergyGoals(db: PoeDb = getDb()): LiveResult<EnergyGoal[]> {
  return useLiveQuery(() => createEnergyGoalRepo(db).all(), `energyGoals:${db.name}`);
}

/** Stored strength settings (or defaults), kept live. */
export function useStrengthSettings(db: PoeDb = getDb()): LiveResult<StrengthSettings> {
  return useLiveQuery(() => createSettingsRepo(db).getStrength(), `strengthSettings:${db.name}`);
}

/** All exercises, archived included, by name. */
export function useExercises(db: PoeDb = getDb()): LiveResult<Exercise[]> {
  return useLiveQuery(() => createExerciseRepo(db).all(), `exercises:${db.name}`);
}

/** All workouts, ascending by date then start time. */
export function useWorkouts(db: PoeDb = getDb()): LiveResult<Workout[]> {
  return useLiveQuery(() => createWorkoutRepo(db).all(), `workouts:${db.name}`);
}

/** The days with a logged workout, ascending, kept live. */
export function useWorkoutDates(db: PoeDb = getDb()): LiveResult<string[]> {
  return useLiveQuery(() => createWorkoutRepo(db).dates(), `workoutDates:${db.name}`);
}

/** The last workout of a day, with its exercises by name, kept live; null when there is none. Reads only that day. */
export function useWorkoutOn(date: string | null, db: PoeDb = getDb()): LiveResult<{ workout: Workout; exercises: string[] } | null> {
  return useLiveQuery(async () => {
    const workout = date === null ? undefined : (await createWorkoutRepo(db).range(date, date)).at(-1);
    if (workout === undefined) return null;
    const exercises = await db.exercises.bulkGet(workout.entries.map((e) => e.exerciseId));
    return { workout, exercises: exercises.map((e) => e?.name ?? '?') };
  }, `workoutOn:${db.name}:${date ?? ''}`);
}

/** What is logged on each day of the week that starts on `week`, kept live. Reads only that week. */
export function useWeekMarks(week: string, db: PoeDb = getDb()): LiveResult<ReadonlyMap<string, DayMarks>> {
  return useLiveQuery(async () => {
    const dates = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(week, i));
    const range = [week, addDays(week, 6)] as const;
    const [logs, foodDates, workoutDates, measuredDates] = await Promise.all([
      createDayLogRepo(db).range(...range),
      createFoodEntryRepo(db).dates(...range),
      createWorkoutRepo(db).dates(...range),
      createBodyMeasurementRepo(db).dates(...range),
    ]);
    return dayMarks({ dates, logs, foodDates, workoutDates, measuredDates });
  }, `weekMarks:${db.name}:${week}`);
}

/** What was eaten on each day of the week that starts on `week`, with its target, kept live. Reads only the days that its targets look at. */
export function useFoodWeek(week: string, today: string, db: PoeDb = getDb()): LiveResult<ReadonlyMap<string, FoodWeekDay>> {
  return useLiveQuery(async () => {
    const range = [firstDayFor(week), addDays(week, 6)] as const;
    const [logs, entries, days, energySettings, goals] = await Promise.all([
      createDayLogRepo(db).range(...range),
      createFoodEntryRepo(db).range(...range),
      createFoodDayRepo(db).all(),
      createSettingsRepo(db).getEnergy(),
      createEnergyGoalRepo(db).all(),
    ]);
    return buildFoodWeek({ week, today, logs, food: { entries, days }, energySettings, goals });
  }, `foodWeek:${db.name}:${week}:${today}`);
}

/** All routines, by name. */
export function useRoutines(db: PoeDb = getDb()): LiveResult<Routine[]> {
  return useLiveQuery(() => createRoutineRepo(db).all(), `routines:${db.name}`);
}

/** The workout in progress, or null. */
export function useDraft(db: PoeDb = getDb()): LiveResult<WorkoutDraft | null> {
  return useLiveQuery(async () => (await createDraftRepo(db).get()) ?? null, `draft:${db.name}`);
}

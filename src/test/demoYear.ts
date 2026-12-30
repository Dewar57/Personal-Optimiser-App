// A made-up year of logs, as a backup marked as made-up (roadmap `x-19`), to
// try charts, weekly tables and speed. Written to a file by
// tools/make-demo-year.ts. Every number here is invented, none is Kuba's, and
// nothing here is advice: it only has to look like a log.
import { addDays, utcDays } from '../engines/calendar.ts';
import { nutrientsForAmount } from '../engines/nutrition/foodMath.ts';
import { DB_SCHEMA_VERSION } from '../storage/migrations.ts';
import { BACKUP_FORMAT, BACKUP_VERSION, type Backup } from '../storage/schema/backup.ts';
import type { BodyMeasurement } from '../storage/schema/body.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import type { EnergyGoal } from '../storage/schema/energyGoal.ts';
import { DEFAULT_FOOD_SETTINGS, PORTION_QUALITY_CAP, type Food, type FoodDay, type FoodEntry, type Portion } from '../storage/schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS, DEFAULT_STRENGTH_SETTINGS } from '../storage/schema/settings.ts';
import type { Routine, StrengthSet, Workout } from '../storage/schema/strength.ts';
import { dailyEntryId, type Supplement, type SupplementEntry } from '../storage/schema/supplement.ts';
import { DRINKS } from '../storage/seed/drinks.ts';
import { SEED_EXERCISES } from '../storage/seed/exercises.ts';
import { skippedEntry, takenEntry } from '../storage/supplementDose.ts';
import type { SiteKey } from '../types/body.ts';
import { BASIS_UNIT } from '../types/food.ts';
import { lowerQuality, MISSING } from '../types/quality.ts';
import { normalNumbers, randomNumbers, TRUE_KCAL_PER_KG } from './energyWorld.ts';

export const DEMO_DAYS = 365;
const TIME_ZONE = 'Europe/Prague';

/** Days of the year, both included; day 1 is the first. */
interface Span {
  from: number;
  to: number;
}
const within = (day: number, { from, to }: Span): boolean => day >= from && day <= to;

/** The year: maintenance, a cut, maintenance and a bulk. */
export const DEMO_GOALS = [
  { day: 1, offsetKcal: 0 },
  { day: 22, offsetKcal: -550 },
  { day: 134, offsetKcal: 0 },
  { day: 204, offsetKcal: 275 },
] as const;
export const HOLIDAY: Span = { from: 176, to: 189 };
export const ILLNESSES: readonly Span[] = [
  { from: 71, to: 76 },
  { from: 297, to: 300 },
];
/** Nothing at all was logged. */
export const FORGOTTEN: Span = { from: 243, to: 247 };

const START_WEIGHT_KG = 94;
const START_TDEE_KCAL = 3050;
/** How much the expenditure changes with a kg of body weight; invented like the rest. */
const TDEE_KCAL_PER_KG = 20;

type Random = () => number;
type Per100 = [kcal: number, proteinG: number, fatG: number, carbsG: number, fibreG: number | null];

const food = (stamp: string, id: string, name: string, nameEn: string, [kcal, proteinG, fatG, carbsG, fibreG]: Per100, extra: Partial<Food> = {}): Food => ({
  id: `demo-${id}`,
  kind: 'food',
  name,
  nameEn,
  basis: '100g',
  nutrients: { kcal, proteinG, fatG, carbsG, fibreG },
  servings: [],
  source: 'label',
  quality: 'measured',
  favourite: false,
  archived: false,
  revision: 1,
  createdAt: stamp,
  updatedAt: stamp,
  schemaVersion: 1,
  ...extra,
});

const demoFoods = (stamp: string): Food[] => [
  food(stamp, 'oats', 'Ovesné vločky', 'Oats', [370, 13, 7, 59, 10], { favourite: true }),
  food(stamp, 'milk', 'Mléko', 'Milk', [47, 3.4, 1.5, 4.9, null], { basis: '100ml', servings: [{ label: '1 hrnek', amount: 250, unit: 'ml' }] }),
  food(stamp, 'banana', 'Banán', 'Banana', [90, 1.1, 0.3, 20, 2.6], { source: 'own', quality: 'assumed', servings: [{ label: '1 kus', amount: 120, unit: 'g' }] }),
  food(stamp, 'quark', 'Tvaroh', 'Quark', [96, 12, 3.5, 4, null]),
  food(stamp, 'bread', 'Chléb', 'Bread', [245, 8, 1.5, 48, 4.5], { servings: [{ label: '1 krajíc', amount: 60, unit: 'g' }] }),
  food(stamp, 'cheese', 'Sýr', 'Cheese', [350, 26, 27, 0.5, 0]),
  food(stamp, 'eggs', 'Vejce', 'Eggs', [143, 12.5, 10, 0.7, 0], { source: 'own', quality: 'assumed', servings: [{ label: '1 kus', amount: 55, unit: 'g' }] }),
  food(stamp, 'chicken', 'Kuřecí prsa', 'Chicken breast', [110, 23, 1.8, 0, 0], { favourite: true }),
  food(stamp, 'beef', 'Hovězí maso', 'Beef', [180, 21, 10.5, 0, 0]),
  food(stamp, 'salmon', 'Losos', 'Salmon', [205, 20, 14, 0, 0]),
  food(stamp, 'rice', 'Rýže', 'Rice', [350, 7, 0.8, 78, 1.3]),
  food(stamp, 'potatoes', 'Brambory', 'Potatoes', [77, 2, 0.1, 16, 2.1], { source: 'own', quality: 'assumed' }),
  food(stamp, 'pasta', 'Těstoviny', 'Pasta', [355, 12.5, 1.5, 71, 3]),
  food(stamp, 'vegetables', 'Zeleninová směs', 'Mixed vegetables', [35, 2, 0.4, 5, 2.8]),
  food(stamp, 'oil', 'Olivový olej', 'Olive oil', [890, 0, 99, 0, 0]),
  food(stamp, 'yoghurt', 'Bílý jogurt', 'Plain yoghurt', [62, 4.5, 3, 4.5, null]),
  food(stamp, 'nuts', 'Směs ořechů', 'Mixed nuts', [610, 19, 53, 14, 7]),
  food(stamp, 'chocolate', 'Čokoláda', 'Chocolate', [540, 8, 34, 48, 9]),
];

type Item = [foodId: string, amount: number, portion: Portion];
/** Each list is one way to eat the meal. Amounts are scaled to the energy of the day. */
const MEALS: readonly { id: string; hour: number; share: number; options: readonly (readonly Item[])[] }[] = [
  {
    id: 'breakfast',
    hour: 7,
    share: 0.23,
    options: [
      [['demo-oats', 80, 'weighed'], ['demo-milk', 250, 'serving'], ['demo-banana', 120, 'serving']],
      [['demo-bread', 120, 'serving'], ['demo-cheese', 40, 'weighed'], ['demo-eggs', 110, 'serving']],
      [['demo-quark', 250, 'weighed'], ['demo-oats', 50, 'weighed'], ['demo-nuts', 20, 'weighed']],
    ],
  },
  {
    id: 'lunch',
    hour: 12,
    share: 0.32,
    options: [
      [['demo-chicken', 200, 'weighed'], ['demo-rice', 110, 'weighed'], ['demo-vegetables', 200, 'weighed'], ['demo-oil', 10, 'guess']],
      [['demo-beef', 180, 'weighed'], ['demo-potatoes', 400, 'weighed'], ['demo-vegetables', 150, 'weighed'], ['demo-oil', 10, 'guess']],
    ],
  },
  {
    id: 'dinner',
    hour: 18,
    share: 0.32,
    options: [
      [['demo-pasta', 120, 'weighed'], ['demo-chicken', 150, 'weighed'], ['demo-cheese', 30, 'weighed'], ['demo-vegetables', 150, 'weighed']],
      [['demo-salmon', 180, 'weighed'], ['demo-potatoes', 350, 'weighed'], ['demo-vegetables', 200, 'weighed']],
      [['demo-bread', 180, 'serving'], ['demo-eggs', 165, 'serving'], ['demo-cheese', 40, 'guess']],
    ],
  },
  {
    id: 'snacks',
    hour: 15,
    share: 0.13,
    options: [
      [['demo-yoghurt', 300, 'weighed'], ['demo-nuts', 25, 'weighed']],
      [['demo-banana', 120, 'serving'], ['demo-chocolate', 30, 'guess']],
    ],
  },
];

type Lift = [exerciseId: string, startKg: number, reps: number, sets: number];
const PROGRAM: readonly { id: string; name: string; weekday: number; lifts: readonly Lift[] }[] = [
  {
    id: 'demo-upper-a',
    name: 'Upper A',
    weekday: 0,
    lifts: [
      ['seed-barbell-bench-press', 77.5, 6, 4],
      ['seed-barbell-row', 70, 8, 4],
      ['seed-seated-dumbbell-shoulder-press', 22.5, 9, 3],
      ['seed-lat-pulldown', 60, 10, 3],
      ['seed-incline-dumbbell-curl', 12.5, 11, 3],
      ['seed-cable-triceps-pushdown', 25, 12, 3],
    ],
  },
  {
    id: 'demo-lower-a',
    name: 'Lower A',
    weekday: 1,
    lifts: [
      ['seed-barbell-back-squat', 100, 6, 4],
      ['seed-romanian-deadlift', 90, 8, 3],
      ['seed-leg-press', 160, 10, 3],
      ['seed-standing-calf-raise', 80, 12, 4],
      ['seed-hanging-leg-raise', 0, 12, 3],
    ],
  },
  {
    id: 'demo-upper-b',
    name: 'Upper B',
    weekday: 3,
    lifts: [
      ['seed-pull-up', 0, 7, 4],
      ['seed-incline-dumbbell-press', 27.5, 9, 4],
      ['seed-chest-supported-row', 55, 10, 3],
      ['seed-cable-lateral-raise', 7.5, 14, 4],
      ['seed-face-pull', 20, 15, 3],
    ],
  },
  {
    id: 'demo-lower-b',
    name: 'Lower B',
    weekday: 5,
    lifts: [
      ['seed-conventional-deadlift', 125, 5, 3],
      ['seed-bulgarian-split-squat', 20, 9, 3],
      ['seed-lying-leg-curl', 40, 11, 4],
      ['seed-leg-extension', 50, 12, 3],
    ],
  },
];
/** Every eighth week is lighter. */
const DELOAD_EVERY_WEEKS = 8;
const LOAD_STEP_KG = 2.5;

/** cm at the start, and cm per kg of body weight. */
const TAPE: readonly [site: SiteKey, cm: number, perKg: number][] = [
  ['waist', 96, 0.85],
  ['chest', 108, 0.5],
  ['shoulders', 124, 0.4],
  ['upperArmFlexedLeft', 37.4, 0.12],
  ['upperArmFlexedRight', 37.9, 0.12],
  ['thighLeft', 62.5, 0.35],
  ['thighRight', 62.9, 0.35],
  ['calfLeft', 39.6, 0.1],
  ['calfRight', 39.9, 0.1],
];
const TAPE_EVERY_DAYS = 14;

const demoSupplements = (stamp: string): Supplement[] => {
  const base = { doseQuality: 'measured', archived: false, createdAt: stamp, updatedAt: stamp, schemaVersion: 1 } as const;
  return [
    { ...base, id: 'demo-creatine', name: 'Kreatin', doseUnit: 'g', usualDose: 5, daily: true },
    { ...base, id: 'demo-vitamin-d', name: 'Vitamin D', doseUnit: 'IU', usualDose: 1000, daily: true },
    { ...base, id: 'demo-caffeine', name: 'Kofein', doseUnit: 'piece', usualDose: 1, caffeineMgPerUnit: 100, daily: false },
  ];
};

const round = (value: number, step: number): number => Number((Math.round(value / step) * step).toFixed(2));
const clock = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;
const isWeekend = (weekday: number): boolean => weekday >= 5;

/** The same seed and end date always give the same year, which ends on `endDate`. */
export function makeDemoYear(seed: number, endDate: string): Backup {
  // Each part has its own numbers, so a change of one leaves the others alone.
  const stream = (n: number) => seed * 16 + n;
  const [eating, meals, gaps, gym, pills] = [1, 2, 3, 4, 5].map((n) => randomNumbers(stream(n))) as [Random, Random, Random, Random, Random];
  const appetite = normalNumbers(stream(6));
  const water = normalNumbers(stream(7));
  const tapeError = normalNumbers(stream(8));

  const dateOf = (day: number): string => addDays(endDate, day - DEMO_DAYS);
  const stamp = `${dateOf(1)}T06:00:00.000Z`;
  const foods = [...demoFoods(stamp), ...DRINKS];
  const foodById = new Map(foods.map((f) => [f.id, f]));
  const supplements = demoSupplements(stamp);

  const dayLogs: DayLog[] = [];
  const foodEntries: FoodEntry[] = [];
  const foodDays: FoodDay[] = [];
  const workouts: Workout[] = [];
  const bodyMeasurements: BodyMeasurement[] = [];
  const supplementEntries: SupplementEntry[] = [];

  let weightKg = START_WEIGHT_KG;
  let waterKg = 0;
  let holidayWaterKg = 0;
  /** Added to every load, as a share of the first one. */
  let progress = 0;

  for (let day = 1; day <= DEMO_DAYS; day += 1) {
    const date = dateOf(day);
    // 1970-01-01 was a Thursday; Monday is 0.
    const weekday = (utcDays(date) + 3) % 7;
    const onDay = { date, timeZone: TIME_ZONE };
    const offsetKcal = DEMO_GOALS.findLast((g) => g.day <= day)?.offsetKcal ?? 0;
    const isHoliday = within(day, HOLIDAY);
    const isSick = ILLNESSES.some((span) => within(day, span));
    const isForgotten = within(day, FORGOTTEN);
    const isToday = day === DEMO_DAYS;

    // ---- Scale, in the morning ----
    waterKg = 0.6 * waterKg + 0.36 * water();
    holidayWaterKg = isHoliday ? 1.2 : holidayWaterKg * 0.8;
    const skipsScale = gaps() < (isWeekend(weekday) ? 0.2 : 0.07);
    const isWeighed = isToday || !(skipsScale || isHoliday || isForgotten);
    const shownKg = round(weightKg + waterKg + holidayWaterKg - (isSick ? 0.7 : 0), 0.1);
    if (isWeighed || isHoliday || isSick) {
      dayLogs.push({
        ...onDay,
        weightKg: isWeighed ? { value: shownKg, quality: 'measured', source: 'manual' } : MISSING,
        intakeKcal: MISSING,
        isTrainingDay: null,
        ...((isHoliday || isSick) && { flags: { ...(isSick && { sick: true }), ...(isHoliday && { travel: true }) } }),
        schemaVersion: 1,
      });
    }

    // ---- Food ----
    const tdeeKcal = START_TDEE_KCAL + TDEE_KCAL_PER_KG * (weightKg - START_WEIGHT_KG);
    const mood = (isWeekend(weekday) ? 180 : -70) + (isHoliday ? 450 : 0) - (isSick ? 700 : 0);
    const eatenKcal = Math.max(1100, tdeeKcal + offsetKcal + mood + 190 * appetite());
    weightKg += (eatenKcal - tdeeKcal) / TRUE_KCAL_PER_KG;

    const gap = gaps();
    const isUnlogged = !isToday && (isForgotten || gap < (isHoliday ? 0.7 : isWeekend(weekday) ? 0.06 : 0.02));
    const isIncomplete = !isToday && !isUnlogged && gap > (isWeekend(weekday) ? 0.86 : 0.95);
    let entryNo = 0;
    const entryBase = (meal: string, time: string) => {
      entryNo += 1;
      return { ...onDay, id: `demo-${date}-${String(entryNo)}`, meal, time, schemaVersion: 1 } as const;
    };
    const log = (meal: string, time: string, foodId: string, amount: number, portion: Portion): void => {
      const eaten = foodById.get(foodId);
      if (eaten === undefined) throw new Error(`Unknown food ${foodId}`);
      const unit = BASIS_UNIT[eaten.basis];
      const nutrients = nutrientsForAmount(eaten, amount, unit);
      if (nutrients === null) throw new Error(`No nutrients for ${foodId}`);
      foodEntries.push({
        ...entryBase(meal, time),
        foodId,
        name: eaten.name,
        amount,
        unit,
        portion,
        nutrients,
        quality: lowerQuality(eaten.quality, PORTION_QUALITY_CAP[portion]),
        source: eaten.source,
        foodRevision: eaten.revision,
      });
    };

    for (const { id, hour, share, options } of MEALS) {
      const option = options[Math.floor(meals() * options.length)] ?? [];
      const time = clock(hour * 60 + 90 * meals());
      const isOut = meals() < (isHoliday ? 0.6 : 0.07) && id !== 'breakfast';
      const isLogged = !isUnlogged && !(isIncomplete && id !== 'breakfast' && id !== 'lunch') && !(isToday && id !== 'breakfast');
      if (!isLogged) continue;
      const mealKcal = share * eatenKcal;
      if (isOut) {
        foodEntries.push({
          ...entryBase(id, time),
          foodId: null,
          name: 'Restaurace',
          amount: null,
          unit: null,
          portion: null,
          nutrients: { kcal: round(mealKcal, 50), proteinG: null, fatG: null, carbsG: null, fibreG: null },
          quality: 'assumed',
          source: 'quick-add',
        });
        continue;
      }
      const plannedKcal = option.reduce((sum, [foodId, amount]) => sum + ((foodById.get(foodId)?.nutrients.kcal ?? 0) * amount) / 100, 0);
      for (const [foodId, amount, portion] of option) {
        log(id, time, foodId, Math.max(5, round((amount * mealKcal) / plannedKcal, 5)), portion);
      }
    }
    const drinks = eating();
    if (!isUnlogged && !isSick) {
      log('breakfast', clock(7 * 60 + 60 * eating()), 'drink-espresso', 60, 'serving');
      if (!isToday && drinks < 0.6) log('snacks', clock(13 * 60 + 90 * eating()), 'drink-filter-coffee', 200, 'serving');
      const isPubNight = weekday === 4 || weekday === 5 || isHoliday;
      if (!isToday && !isIncomplete && isPubNight && drinks > 0.6) log('snacks', '20:30', 'drink-beer-12', drinks > 0.85 ? 1000 : 500, 'serving');
    }
    if (isIncomplete) foodDays.push({ date, status: 'incomplete', schemaVersion: 1 });

    // ---- Training ----
    const week = Math.floor((day - 1) / 7);
    const isDeload = week % DELOAD_EVERY_WEEKS === DELOAD_EVERY_WEEKS - 1;
    const session = PROGRAM.find((p) => p.weekday === weekday);
    const isSkipped = gym() < 0.1;
    if (session !== undefined && !isSkipped && !isSick && !isHoliday && !isForgotten && !isToday) {
      // About 1 % a month in the cut, 3 % in the bulk; a break costs some of it.
      progress += offsetKcal < 0 ? 0.0006 : offsetKcal > 0 ? 0.0018 : 0.0012;
      const start = 17 * 60 + Math.floor(60 * gym());
      workouts.push({
        ...onDay,
        id: `demo-workout-${date}`,
        startTime: clock(start),
        endTime: clock(start + 55 + Math.floor(25 * gym())),
        source: 'manual',
        entries: session.lifts.map(([exerciseId, startKg, reps, sets], n) => {
          const loadKg = round(startKg * (1 + progress) * (isDeload ? 0.85 : 1), LOAD_STEP_KG);
          const working = Array.from({ length: isDeload ? 2 : sets }, (_, i): StrengthSet => {
            const rir = Math.max(0, (isDeload ? 5 : 3) - i + (gym() < 0.3 ? 1 : 0));
            return {
              type: 'working',
              loadKg,
              reps: Math.max(1, reps + (gym() < 0.35 ? 1 : 0) - (i > 1 ? 1 : 0)),
              effort: gym() < 0.1 ? null : { kind: 'rir', value: rir },
            };
          });
          const warmup: StrengthSet[] = n === 0 && startKg > 0 ? [{ type: 'warmup', loadKg: round(loadKg / 2, LOAD_STEP_KG), reps: 8, effort: null }] : [];
          return { exerciseId, sets: [...warmup, ...working] };
        }),
        schemaVersion: 1,
      });
    }
    if (isSick || isHoliday) progress = Math.max(0, progress - 0.001);

    // ---- Tape ----
    if (day % TAPE_EVERY_DAYS === TAPE_EVERY_DAYS / 2 && !isHoliday && !isSick) {
      // The limbs only every second time.
      const sites = TAPE.slice(0, day % (2 * TAPE_EVERY_DAYS) === TAPE_EVERY_DAYS / 2 ? TAPE.length : 1);
      const reading = (cm: number, perKg: number) => round(cm + perKg * (weightKg - START_WEIGHT_KG) + 0.3 * tapeError(), 0.1);
      bodyMeasurements.push({
        ...onDay,
        sites: Object.fromEntries(
          sites.map(([site, cm, perKg]) => [site, { readingsCm: [reading(cm, perKg), reading(cm, perKg)], quality: 'measured', source: 'manual' }]),
        ),
        schemaVersion: 1,
      });
    }

    // ---- Supplements ----
    if (!isHoliday && !isForgotten) {
      for (const supplement of supplements) {
        const chance = pills();
        const id = dailyEntryId(date, supplement.id);
        const time = clock(7 * 60 + 45 * pills());
        if (supplement.daily ? chance < 0.9 : chance < 0.08) {
          supplementEntries.push(takenEntry(supplement, onDay, { id, dose: supplement.usualDose, time }));
        } else if (supplement.daily && chance > 0.97) {
          supplementEntries.push(skippedEntry(supplement, onDay));
        }
      }
    }
  }

  const proteinGPerKgRange = DEFAULT_ENERGY_SETTINGS.proteinGPerKgRange;
  return {
    format: BACKUP_FORMAT,
    backupVersion: BACKUP_VERSION,
    dbSchemaVersion: DB_SCHEMA_VERSION,
    exportedAt: `${endDate}T08:00:00.000Z`,
    madeUp: true,
    tables: {
      dayLogs,
      settings: [{ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: DEMO_GOALS[0].offsetKcal }, DEFAULT_STRENGTH_SETTINGS, DEFAULT_FOOD_SETTINGS],
      exercises: [...SEED_EXERCISES],
      workouts,
      routines: PROGRAM.map(
        ({ id, name, lifts }): Routine => ({
          id,
          name,
          archived: false,
          items: lifts.map(([exerciseId, , reps, sets]) => ({ exerciseId, sets, repsMin: Math.max(1, reps - 1), repsMax: reps + 2, targetRir: 2, restSec: null })),
          schemaVersion: 1,
        }),
      ),
      foods,
      foodEntries,
      foodDays,
      energyGoals: DEMO_GOALS.slice(1).map(({ day, offsetKcal }): EnergyGoal => ({ date: dateOf(day), goalOffsetKcal: offsetKcal, proteinGPerKgRange, schemaVersion: 1 })),
      bodyMeasurements,
      supplements,
      supplementEntries,
    },
    openConflicts: [],
  };
}

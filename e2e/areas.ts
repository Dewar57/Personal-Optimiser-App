import type { Page } from '@playwright/test';
import { creatine, focusPill, focusTaken, tapeDay } from '../src/test/logRefitFixtures.ts';
import { fdcOats, labelMilk, milkEntry, porridge, quickAdd } from '../src/test/foodFixtures.ts';

// Made-up records for the pages of Food, Train and Body.

export const TODAY = '2026-12-30';
const TZ = 'Europe/Prague';
const day = (back: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) - back * 86_400_000).toISOString().slice(0, 10);

const reading = (value: number, quality = 'measured') => ({ value, quality, source: 'manual' });
const dayLogs = Array.from({ length: 80 }, (_, back) => ({
  date: day(back),
  timeZone: TZ,
  weightKg: reading(Number((78 + back * 0.05 + Math.sin(back * 2) * 0.5).toFixed(1))),
  intakeKcal: reading(2150 + ((back * 137) % 400), 'estimated'),
  isTrainingDay: back % 3 === 0,
  schemaVersion: 1,
}));

const BENCH = 'seed-barbell-bench-press';
const ROW = 'seed-barbell-row';
const PULL_UP = 'seed-assisted-pull-up';
const sets = (loadKg: number, reps: number) =>
  [0, 1, 2].map((n) => ({ type: 'working', loadKg, reps, effort: n === 1 ? null : { kind: 'rir', value: 2 } }));
const workouts = Array.from({ length: 14 }, (_, n) => ({
  id: `made-up-${String(n)}`,
  date: day(1 + n * 4),
  timeZone: TZ,
  startTime: '18:00',
  endTime: '19:05',
  source: n % 5 === 4 ? 'hevy-csv' : 'manual',
  entries: [
    { exerciseId: BENCH, sets: sets(90 - n * 0.5, 8) },
    { exerciseId: ROW, supersetGroup: 1, sets: sets(70, 10) },
    { exerciseId: PULL_UP, supersetGroup: 1, sets: sets(15, 8) },
  ],
  schemaVersion: 1,
}));

const item = (exerciseId: string, supersetGroup: number | null) => ({
  exerciseId,
  sets: 3,
  repsMin: 6,
  repsMax: 10,
  targetRir: 2,
  restSec: null,
  supersetGroup,
});
const routines = ['Upper body', 'Upper body with a longer name than the others have'].map((name, n) => ({
  id: `made-up-${String(n)}`,
  name,
  archived: n === 1,
  items: [item(BENCH, null), item(ROW, 1), item(PULL_UP, 1)],
  schemaVersion: 1,
}));

const loggedPill = { ...focusTaken, id: `${TODAY}-${focusPill.id}`, date: TODAY };
const skippedCreatine = {
  id: `${TODAY}-${creatine.id}`,
  date: TODAY,
  timeZone: TZ,
  supplementId: creatine.id,
  name: creatine.name,
  source: 'manual',
  schemaVersion: 1,
  status: 'skipped',
};

export const MADE_UP: Readonly<Record<string, readonly unknown[]>> = {
  dayLogs,
  workouts,
  routines,
  foods: [{ ...fdcOats, id: 'made-up-oats' }, labelMilk, { ...porridge, recipe: { ...porridge.recipe, ingredients: [
    { foodId: 'made-up-oats', amount: 80, unit: 'g' },
    { foodId: labelMilk.id, amount: 250, unit: 'ml' },
  ] } }],
  bodyMeasurements: [
    { ...tapeDay, date: day(9) },
    { ...tapeDay, date: day(2), sites: { waist: { readingsCm: [84.1, 85.6], quality: 'measured', source: 'manual' } } },
  ],
  supplements: [focusPill, creatine, { ...focusPill, id: 'made-up-long', name: 'Kreatin monohydrát s velmi dlouhým názvem od výrobce', archived: true }],
  supplementEntries: [loggedPill, skippedCreatine],
  foodEntries: [
    { ...milkEntry, date: TODAY },
    { ...milkEntry, id: 'entry-lunch', date: TODAY, time: '12:30', meal: 'lunch', foodId: porridge.id, name: 'Kuřecí prsa s rýží basmati a restovanou zeleninou' },
    { ...quickAdd, date: TODAY },
  ],
};

/** Writes made-up records, by table, into the database of an open app. The page shows them after a reload. */
export async function putRecords(page: Page, records: Readonly<Record<string, readonly unknown[]>>) {
  await page.evaluate(async (all) => {
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('poe');
      open.onerror = () => {
        reject(new Error('Cannot open the database'));
      };
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction(Object.keys(all), 'readwrite');
        for (const [name, list] of Object.entries(all)) for (const record of list) tx.objectStore(name).put(record);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onabort = () => {
          reject(new Error('Cannot write the records'));
        };
      };
    });
  }, records);
}

/** Opens the app at noon of `TODAY` with the made-up records. */
export async function openWithRecords(page: Page) {
  await page.clock.setFixedTime(new Date(`${TODAY}T12:00:00`));
  // Food and Train add their starter records first.
  await page.goto('/#/train/library');
  await page.getByRole('link', { name: 'Barbell row', exact: true }).waitFor();
  await page.goto('/#/food/library');
  await page.getByRole('list', { name: 'Foods' }).getByRole('listitem').first().waitFor();
  await putRecords(page, MADE_UP);
  await page.reload();
}

/** Every page below another one, with what its ‹ says and where it leads. */
export const SUB_PAGES = [
  ['#/food/add', 'Back to the day', /#\/food\?day=today$/],
  ['#/food/quick', 'Back to the day', /#\/food\?day=today$/],
  ['#/food/copy', 'Back to the day', /#\/food\?day=today$/],
  ['#/food/library', 'Back to the day', /#\/food\?day=today$/],
  ['#/food/scan', 'Back to Add food', /#\/food\/add/],
  ['#/food/scan/dinner/8590000000015', 'Back to Add food', /#\/food\/add\/dinner/],
  [`#/food/amount/${labelMilk.id}`, 'Back to Add food', /#\/food\/add\?day=today$/],
  [`#/food/amount/${labelMilk.id}/dinner`, 'Back to Add food', /#\/food\/add\/dinner/],
  ['#/food/entry/entry-milk', 'Back to the day', /#\/food\?day=today$/],
  ['#/food/entry/entry-quick', 'Back to the day', /#\/food\?day=today$/],
  [`#/food/edit/${labelMilk.id}`, 'Back to Food library', /#\/food\/library/],
  [`#/food/recipe/${porridge.id}`, 'Back to Food library', /#\/food\/library/],
  ['#/food/supplements', 'Back to Food library', /#\/food\/library/],
  ['#/food/supplement/new', 'Back to the supplements', /#\/food\/supplements/],
  [`#/food/supplement/${focusPill.id}`, 'Back to the supplements', /#\/food\/supplements/],
  ['#/train/history/made-up-0', 'Back to history', /#\/train\/history$/],
  [`#/train/exercise/${BENCH}`, 'Back to exercises', /#\/train\/library$/],
  [`#/train/exercise/${BENCH}/workout`, 'Back to the workout', /#\/train\/workout$/],
  [`#/train/exercise/${BENCH}/history/made-up-0`, 'Back to the workout', /#\/train\/history\/made-up-0$/],
  ['#/body/goal', 'Back to Body', /#\/body$/],
  ['#/body/measure', 'Back to Body', /#\/body$/],
  [`#/body/measure?day=${day(9)}`, 'Back to Body', /#\/body$/],
  ['#/body/tape', 'Back to Body', /#\/body$/],
  ['#/body/cards', 'Back to Body', /#\/body$/],
  ['#/today/cards', 'Back to Today', /#\/today\?day=today$/],
  [`#/today/supplement/${focusPill.id}`, 'Back to Today', /#\/today\?day=today$/],
  [`#/today/supplement-entry/${loggedPill.id}`, 'Back to Today', /#\/today\?day=today$/],
  [`#/today/supplement-entry/${skippedCreatine.id}`, 'Back to Today', /#\/today\?day=today$/],
] as const;

export const MAIN_PAGES = ['#/today', '#/food', '#/train', '#/train/routines', '#/train/history', '#/train/volume', '#/train/library', '#/body'] as const;

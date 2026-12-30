import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { makeDemoYear } from '../src/test/demoYear.ts';
import { focusPill, focusTaken, maintain, tapeDay } from '../src/test/logRefitFixtures.ts';

// Habit 4 of docs/working-with-claude.md: what the JSON backup holds comes
// back into an empty browser. Synthetic data only. The browser starts empty in
// every test, so a new context is a wiped device.

test.use({ timezoneId: 'Europe/Prague' });

const TODAY = '2026-12-20';
const NOW = new Date(`${TODAY}T12:30:00+01:00`);

/** The tables of the backup, by name. */
const BACKUP_TABLES = [
  'bodyMeasurements',
  'dayLogs',
  'energyGoals',
  'exercises',
  'foodDays',
  'foodEntries',
  'foods',
  'routines',
  'settings',
  'supplementEntries',
  'supplements',
  'workouts',
];
/** New in backup version 5 (M3g commit 6). */
const NEW_TABLES = ['bodyMeasurements', 'energyGoals', 'supplementEntries', 'supplements'];
/** Not in the backup as tables: the workout in progress and the sync state. Of the conflicts it holds the open ones. */
const DEVICE_TABLES = ['drafts', 'outbox', 'syncConflicts', 'syncMeta', 'syncState'];

type Tables = Record<string, unknown[]>;

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Opens the app at a fixed time, and waits until it has made its database. */
async function openApp(page: Page) {
  await page.clock.setFixedTime(NOW);
  await page.goto('/#/today');
  await expect(page.getByRole('textbox', { name: 'Weight' })).toBeVisible();
}

/** Every table as stored, sorted by key; read without the app's own code. */
async function readTables(page: Page): Promise<Tables> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('poe');
      open.onsuccess = () => {
        resolve(open.result);
      };
      open.onerror = () => {
        reject(new Error('Cannot open the database'));
      };
    });
    const names = [...db.objectStoreNames];
    const tx = db.transaction(names);
    const tables = await Promise.all(
      names.map(
        (name) =>
          new Promise<[string, unknown[]]>((resolve, reject) => {
            const all = tx.objectStore(name).getAll();
            all.onsuccess = () => {
              resolve([name, all.result]);
            };
            all.onerror = () => {
              reject(new Error(`Cannot read ${name}`));
            };
          }),
      ),
    );
    db.close();
    return Object.fromEntries(tables);
  });
}

/** Writes records straight into the database, past the app; reload to show them. */
async function writeRecords(page: Page, records: Tables) {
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

const only = (tables: Tables, names: string[]): Tables => Object.fromEntries(names.map((name) => [name, tables[name] ?? []]));
const empty = (names: string[]): Tables => only({}, names);

/** One record in each table that came with backup version 5. */
const NEW_RECORDS: Tables = {
  energyGoals: [maintain],
  bodyMeasurements: [tapeDay],
  supplements: [focusPill],
  supplementEntries: [focusTaken],
};

async function restore(page: Page, file: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0], result: string) {
  await page.goto('/#/settings/backup');
  await page.getByLabel('JSON backup file').setInputFiles(file);
  await button(page, 'Replace all data with this backup').click();
  await expect(page.getByText(result)).toBeVisible();
}

/** The day, the goal, the workout and the food entry, each on its own screen. */
async function expectOnScreens(page: Page, shown: { weight: string; goalKcal: string; load: string; food: RegExp }) {
  await page.goto('/#/today');
  await expect(page.getByRole('button', { name: `Weigh-in ${shown.weight} kg` })).toBeVisible();
  await page.goto('/#/body/goal');
  await expect(page.getByLabel(/^Daily target/)).toHaveValue(shown.goalKcal);
  await page.goto('/#/train/history');
  await page.getByRole('link', { name: '20.12.2026' }).click();
  await expect(page.getByRole('region', { name: 'Barbell bench press' })).toContainText(shown.load);
  await page.goto('/#/food');
  await expect(page.getByRole('region', { name: 'Lunch' }).getByRole('link', { name: shown.food })).toHaveCount(1);
}

test('a JSON backup brings everything back into an empty browser', async ({ page, browser }, testInfo) => {
  await openApp(page);

  await test.step('log a day, a workout, a food and a goal', async () => {
    await page.getByRole('textbox', { name: 'Weight' }).fill('80.4');
    await button(page, 'Save weight').click();
    await expect(button(page, 'Weigh-in 80.4 kg')).toBeVisible();

    await page.goto('/#/train/routines');
    await button(page, 'New routine').click();
    await page.getByLabel('Routine name').fill('Push');
    await page.getByRole('searchbox', { name: 'Add exercise' }).fill('Barbell bench press');
    await button(page, 'Add Barbell bench press').click();
    await button(page, 'Save routine').click();
    await expect(page.getByText('Saved Push.')).toBeVisible();

    await page.goto('/#/train');
    await button(page, 'Empty workout').click();
    await page.getByRole('searchbox', { name: 'Find exercise' }).fill('Barbell bench press');
    await button(page, 'Add Barbell bench press').click();
    await page.getByRole('button', { name: /^Load 0 kg, set 1, Barbell bench press/ }).click();
    await page.getByRole('textbox', { name: 'Load in kg, set 1, Barbell bench press' }).fill('60');
    await button(page, 'OK').click();
    await button(page, 'Reps up, set 1, Barbell bench press').click();
    await button(page, 'Log set 1, Barbell bench press').click();
    await button(page, 'Finish workout').click();
    await expect(page.getByRole('region', { name: 'Workout finished' })).toBeVisible();

    await page.goto('/#/food');
    await page.getByRole('link', { name: 'Add to Lunch' }).click();
    await page.getByRole('searchbox', { name: 'Search foods' }).fill('ovesne vlocky');
    await page.getByRole('region', { name: 'Results' }).getByRole('link', { name: /ovesné/i }).first().click();
    await page.getByLabel(/^Amount/).fill('80');
    await button(page, 'Save').click();
    await button(page, 'Complete').click();
    await expect(button(page, 'Complete')).toHaveAttribute('aria-pressed', 'true');

    await page.goto('/#/body/goal');
    await page.getByLabel(/^Daily target/).selectOption('-275');
    await button(page, 'Save goal').click();
    await expect(page.getByText('Goal saved, valid from 20.12.2026.')).toBeVisible();
    // The goal is a record of its own; this one is the settings.
    await page.goto('/#/settings/training');
    await button(page, 'Save strength settings').click();
    await expect(page.getByText('Strength settings saved.')).toBeVisible();
  });

  await test.step('add what has no screen yet, and an open sync conflict', async () => {
    const [day] = (await readTables(page))['dayLogs'] as object[];
    const conflict = {
      id: 'conflict-open',
      table: 'dayLogs',
      key: TODAY,
      local: day,
      remote: { ...day, weightKg: { value: 81.7, quality: 'measured', source: 'manual' } },
      kept: 'local',
      reason: 'concurrentEdit',
      detectedAt: NOW.getTime(),
      resolvedAt: null,
    };
    const noScreen = only(NEW_RECORDS, ['bodyMeasurements', 'supplements', 'supplementEntries']);
    await writeRecords(page, { ...noScreen, syncConflicts: [conflict] });
  });

  const before = await readTables(page);
  // A new table must join the backup, or the list of those it leaves out.
  expect(Object.keys(before).sort()).toEqual([...BACKUP_TABLES, ...DEVICE_TABLES].sort());
  // An empty table would prove nothing below.
  for (const name of [...BACKUP_TABLES, 'syncConflicts']) expect(before[name], name).not.toEqual([]);

  const file = await test.step('download the backup', async () => {
    await page.goto('/#/settings/backup');
    const downloading = page.waitForEvent('download');
    await button(page, 'Download JSON backup').click();
    const download = await downloading;
    expect(download.suggestedFilename()).toBe(`backup-${TODAY}.json`);
    const path = testInfo.outputPath(download.suggestedFilename());
    await download.saveAs(path);
    const backup = JSON.parse(await readFile(path, 'utf8')) as { backupVersion: number; tables: Tables; openConflicts: unknown[] };
    expect(backup.backupVersion).toBe(5);
    expect(backup.tables).toEqual(only(before, BACKUP_TABLES));
    expect(backup.openConflicts).toEqual(before['syncConflicts']);
    return path;
  });

  const wiped = await browser.newContext();
  const other = await wiped.newPage();
  await test.step('start again with an empty browser', async () => {
    await openApp(other);
    await expect(other.getByRole('textbox', { name: 'Weight' })).toHaveValue('');
    const kept = [...BACKUP_TABLES, 'syncConflicts'];
    expect(only(await readTables(other), kept)).toEqual(empty(kept));
  });

  await test.step('restore, and compare every table', async () => {
    await restore(other, file, `Restored 1 days and 1 workouts from backup-${TODAY}.json.`);
    // Before a visit to Train or Food, which add their starter records.
    const after = await readTables(other);
    for (const name of [...BACKUP_TABLES, 'syncConflicts']) expect(after[name], name).toEqual(before[name]);
  });

  await test.step('see it on the screens', async () => {
    await other.goto('/#/settings/sync');
    await expect(other.getByRole('heading', { name: 'Conflicts' })).toBeVisible();
    const versions = other.getByRole('table', { name: `Day 20.12.2026: the two versions` });
    await expect(versions.getByRole('row', { name: 'weightKg 80.4 81.7' })).toBeVisible();
    expect(await other.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expectOnScreens(other, { weight: '80.4', goalKcal: '-275', load: '60 kg', food: /ovesné/i });
  });
  await wiped.close();
});

/**
 * A version 4 file as the app wrote it at Dexie schema 12. Written out by hand
 * and never built with today's code, so it stays what an old file is. It is
 * made in memory: `.gitignore` rightly keeps every `backup*.json` out.
 */
const V4_STAMP = '2026-12-20T08:00:00.000Z';
const V4_BACKUP = {
  format: 'poe-backup',
  backupVersion: 4,
  dbSchemaVersion: 12,
  exportedAt: V4_STAMP,
  tables: {
    dayLogs: [
      {
        date: TODAY,
        timeZone: 'Europe/Prague',
        weightKg: { value: 79.3, quality: 'measured', source: 'manual' },
        intakeKcal: { value: null, source: 'missing' },
        isTrainingDay: null,
        schemaVersion: 1,
      },
    ],
    settings: [{ id: 'energy', goalOffsetKcal: 275, proteinGPerKgRange: [1.6, 2], legacyConfig: {}, schemaVersion: 1 }],
    exercises: [
      {
        id: 'seed-barbell-bench-press',
        name: 'Barbell bench press',
        loadType: 'external',
        muscles: { direct: ['chest'], indirect: ['triceps', 'frontDelts'] },
        archived: false,
        origin: 'seed',
        schemaVersion: 1,
      },
    ],
    workouts: [
      {
        id: 'workout-v4',
        date: TODAY,
        timeZone: 'Europe/Prague',
        startTime: '10:00',
        endTime: '10:40',
        source: 'manual',
        entries: [
          { exerciseId: 'seed-barbell-bench-press', sets: [{ type: 'working', loadKg: 72.5, reps: 5, effort: { kind: 'rir', value: 2 } }] },
        ],
        schemaVersion: 1,
      },
    ],
    routines: [
      {
        id: 'routine-v4',
        name: 'Push',
        archived: false,
        items: [{ exerciseId: 'seed-barbell-bench-press', sets: 3, repsMin: 5, repsMax: 8, targetRir: 2, restSec: 180 }],
        schemaVersion: 1,
      },
    ],
    foods: [
      {
        id: 'food-v4',
        kind: 'food',
        name: 'Testovací tvaroh',
        basis: '100g',
        nutrients: { kcal: 100, proteinG: 12, fatG: 4, carbsG: 4, fibreG: null },
        servings: [],
        source: 'label',
        quality: 'measured',
        favourite: false,
        archived: false,
        revision: 1,
        createdAt: V4_STAMP,
        updatedAt: V4_STAMP,
        schemaVersion: 1,
      },
    ],
    foodEntries: [
      {
        id: 'entry-v4',
        date: TODAY,
        timeZone: 'Europe/Prague',
        time: '12:00',
        meal: 'lunch',
        foodId: 'food-v4',
        name: 'Testovací tvaroh',
        amount: 250,
        unit: 'g',
        portion: 'weighed',
        nutrients: { kcal: 250, proteinG: 30, fatG: 10, carbsG: 10, fibreG: null },
        quality: 'measured',
        source: 'label',
        foodRevision: 1,
        schemaVersion: 1,
      },
    ],
    foodDays: [{ date: TODAY, status: 'complete', schemaVersion: 1 }],
  },
  deletedStarterFoods: [],
};

test('a version 4 backup still restores, and leaves the tables it did not have empty', async ({ page }) => {
  await openApp(page);
  // Something for the restore to clear.
  await writeRecords(page, NEW_RECORDS);
  expect(only(await readTables(page), NEW_TABLES)).toEqual(NEW_RECORDS);

  const file = { name: 'backup-v4.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(V4_BACKUP)) };
  await restore(page, file, 'Restored 1 days and 1 workouts from backup-v4.json.');

  expect(only(await readTables(page), BACKUP_TABLES)).toEqual({ ...V4_BACKUP.tables, ...empty(NEW_TABLES) });
  await expectOnScreens(page, { weight: '79.3', goalKcal: '275', load: '72.5 kg', food: /Testovací tvaroh/ });
});

test('the demo year keeps sync off, and a real backup replaces all of it (x-19)', async ({ page }) => {
  await openApp(page);
  const demo = { name: 'backup-demo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(makeDemoYear(1, TODAY))) };
  await restore(page, demo, 'from backup-demo.json.');
  await expect(page.getByText('This browser holds made-up data.')).toBeVisible();
  await page.goto('/#/settings/sync');
  await expect(page.getByText(/^This browser holds made-up data, so sync cannot be set up here/)).toBeVisible();
  await expect(button(page, 'Sign in')).toHaveCount(0);

  // In a real browser: the made-up data goes in the same transaction in which the real data comes.
  const real = { name: 'backup-v4.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(V4_BACKUP)) };
  await restore(page, real, 'Restored 1 days and 1 workouts from backup-v4.json.');
  const after = await readTables(page);
  expect(only(after, BACKUP_TABLES)).toEqual({ ...V4_BACKUP.tables, ...empty(NEW_TABLES) });
  expect(after['syncMeta']?.filter((m) => (m as { deleted: boolean }).deleted)).toEqual([]);
  await page.goto('/#/settings/sync');
  await expect(button(page, 'Sign in')).toBeVisible();
});

import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

// Full backup round trip through the UI: log a day and a workout, download the
// JSON backup, wipe IndexedDB, restore the file, and check nothing was lost.
// Guards the backup path before M3s sync builds on it.

const DB_NAME = 'poe';

type Dump = Record<string, unknown[]>;

/** Every record of every object store in the app database, read with the raw IndexedDB API. */
async function dumpDb(page: Page): Promise<Dump> {
  return page.evaluate(async (name) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(request.error ?? new Error('open failed'));
      };
    });
    const out: Record<string, unknown[]> = {};
    for (const store of Array.from(db.objectStoreNames)) {
      out[store] = await new Promise<unknown[]>((resolve, reject) => {
        const request = db.transaction(store, 'readonly').objectStore(store).getAll();
        request.onsuccess = () => {
          resolve(request.result as unknown[]);
        };
        request.onerror = () => {
          reject(request.error ?? new Error('getAll failed'));
        };
      });
    }
    db.close();
    return out;
  }, DB_NAME);
}

/** Deletes the app database (Dexie closes its connection on versionchange), then reloads. */
async function wipeDb(page: Page) {
  await page.evaluate(
    (name) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.deleteDatabase(name);
        request.onsuccess = () => {
          resolve();
        };
        request.onerror = () => {
          reject(request.error ?? new Error('delete failed'));
        };
        request.onblocked = () => {
          reject(new Error('delete blocked by an open connection'));
        };
      }),
    DB_NAME,
  );
  await page.reload();
}

test('JSON backup restores a logged day and a workout with the same values', async ({ page }, testInfo) => {
  // Daily log: today's weight and intake.
  await page.goto('/#/log');
  await page.getByRole('textbox', { name: 'Weight (kg)' }).fill('82.4');
  await page.getByRole('textbox', { name: 'Intake (kcal)' }).fill('2450');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toContainText(/^Saved \d{4}-\d{2}-\d{2}\./);
  const date = await page.getByRole('textbox', { name: 'Date' }).inputValue();

  // One short workout: bench press, 60 kg × 5.
  await page.goto('/#/train');
  await page.getByRole('button', { name: 'Empty workout' }).click();
  await page.getByRole('searchbox', { name: 'Find exercise' }).fill('Barbell bench press');
  await page.getByRole('button', { name: 'Add Barbell bench press', exact: true }).click();
  await page.getByRole('button', { name: /^Load 0 kg, set 1, Barbell bench press/ }).click();
  await page.getByRole('textbox', { name: 'Load in kg, set 1, Barbell bench press' }).fill('60');
  await page.getByRole('button', { name: 'OK' }).click();
  for (let i = 0; i < 5; i += 1) await page.getByRole('button', { name: 'Reps up, set 1, Barbell bench press' }).click();
  await page.getByRole('button', { name: 'Log set 1, Barbell bench press', exact: true }).click();
  await page.getByRole('button', { name: 'Finish workout' }).click();
  await expect(page.getByRole('region', { name: 'Workout finished' })).toContainText('1 exercise · 1 set');

  const before = await dumpDb(page);
  expect(before['dayLogs']).toHaveLength(1);
  expect(before['workouts']).toHaveLength(1);
  expect(before['drafts'] ?? []).toHaveLength(0);

  // Download the backup through the UI.
  await page.goto('/#/data');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download JSON backup' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^backup-\d{4}-\d{2}-\d{2}\.json$/);
  const backupPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(backupPath);
  const backup = JSON.parse(await readFile(backupPath, 'utf8')) as { tables: Record<string, unknown[]> };
  expect(backup.tables['dayLogs']).toEqual(before['dayLogs']);
  expect(backup.tables['workouts']).toEqual(before['workouts']);

  // Clear everything; the app must come back empty.
  await wipeDb(page);
  await expect(page.getByText('0 day logs')).toBeVisible();
  const wiped = await dumpDb(page);
  expect(wiped['dayLogs'] ?? []).toHaveLength(0);
  expect(wiped['workouts'] ?? []).toHaveLength(0);

  // Restore the downloaded file.
  await page.getByLabel('JSON backup file').setInputFiles(backupPath);
  await page.getByRole('button', { name: 'Replace all data with this backup' }).click();
  await expect(page.getByRole('status')).toContainText('Restored 1 days and 1 workouts');

  // Every store holds exactly what it held before the backup.
  const after = await dumpDb(page);
  expect(after).toEqual(before);

  // And the UI shows the same values.
  await page.goto('/#/log');
  await expect(page.getByRole('textbox', { name: 'Date' })).toHaveValue(date);
  await expect(page.getByRole('textbox', { name: 'Weight (kg)' })).toHaveValue('82.4');
  await expect(page.getByRole('textbox', { name: 'Intake (kcal)' })).toHaveValue('2450');

  await page.goto('/#/train/history');
  await page.getByRole('link', { name: date }).click();
  const bench = page.getByRole('region', { name: 'Barbell bench press' });
  await expect(bench.getByRole('row')).toHaveCount(2);
  await expect(bench.getByRole('row').nth(1)).toContainText('60 kg');
  await expect(bench.getByRole('row').nth(1).getByRole('cell').nth(2)).toHaveText('5');
});

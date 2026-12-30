import { expect, test, type Page } from '@playwright/test';
import { creatine, focusPill } from '../src/test/logRefitFixtures.ts';

// M3g commits 11 and 11a: the supplement library behind the food library, and the log on Today.

test('adds a supplement on the phone, and another usual dose keeps its values per unit', async ({ page }) => {
  await page.goto('/#/food');
  await page.getByRole('button', { name: 'Library', exact: true }).tap();
  await page.getByRole('link', { name: 'Supplements', exact: true }).tap();
  await page.getByRole('button', { name: 'New supplement' }).tap();
  await page.getByLabel('Name', { exact: true }).fill('Kofein s L-theaninem');
  await page.getByLabel('Usual dose').fill('2');
  await page.getByRole('button', { name: 'piece', exact: true }).tap();
  await page.getByRole('button', { name: 'Weighed or counted' }).tap();
  await page.getByLabel(/^Caffeine/).fill('100');
  await expect(page.getByText('= 50 mg per piece')).toBeVisible();
  await page.getByRole('button', { name: 'Add ingredient' }).tap();
  await page.getByLabel('Ingredient 1 name').fill('L-theanin');
  await page.getByLabel('Ingredient 1 amount').fill('200');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'test-results/supplement-editor.png', fullPage: true });
  await page.getByRole('button', { name: 'Save', exact: true }).tap();

  // Saved, before the reload.
  await expect(page).toHaveURL(/#\/food\/supplements/);
  await page.reload();
  await expect(page.getByText('2 pieces, measured · caffeine 100 mg · L-theanin 200 mg')).toBeVisible();
  await page.getByRole('link', { name: 'Kofein s L-theaninem' }).tap();
  await page.getByLabel('Usual dose').fill('3');
  await expect(page.getByLabel(/^Caffeine/)).toHaveValue('150');
  await page.getByRole('button', { name: 'Save', exact: true }).tap();
  await expect(page.getByText('3 pieces, measured · caffeine 150 mg · L-theanin 300 mg')).toBeVisible();

  await page.getByText('Notes on creatine and L-theanine').tap();
  await expect(page.getByText(/^Body weight can rise after starting creatine/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'test-results/supplements.png', fullPage: true });
});

/** Puts made-up supplements in the library of an open app. */
async function addSupplements(page: Page, supplements: readonly object[]) {
  await page.evaluate(async (all) => {
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('poe');
      open.onerror = () => {
        reject(new Error('Cannot open the database'));
      };
      open.onsuccess = () => {
        const tx = open.result.transaction('supplements', 'readwrite');
        for (const s of all) tx.objectStore('supplements').put(s);
        tx.oncomplete = () => {
          open.result.close();
          resolve();
        };
      };
    });
  }, supplements);
  await page.reload();
}

const magnesium = { ...creatine, id: 'magnesium', name: 'Hořčík bisglycinát', doseUnit: 'mg', usualDose: 300, daily: false };
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const card = (page: Page) => page.getByRole('region', { name: 'Supplements' });

test('a weight and "Take daily" are kept without network, and Food counts the caffeine', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T07:30:00'));
  await page.goto('/#/today');
  await expect(page.getByRole('heading', { name: 'Body' })).toBeVisible();
  // Nothing about supplements while the library is empty.
  await expect(card(page)).toHaveCount(0);
  await addSupplements(page, [focusPill, creatine, magnesium]);
  await expect(card(page)).toContainText('Not logged');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);

  await page.getByRole('textbox', { name: 'Weight' }).fill('80,4');
  await button(page, 'Save weight').tap();
  await expect(button(page, 'Weigh-in 80.4 kg')).toBeVisible();
  await page.screenshot({ path: 'test-results/today-take-daily.png', fullPage: true });
  await button(page, 'Take daily (2)').tap();
  await expect(card(page)).toContainText('Taken 07:30 · 5 g, estimated');
  // Both are logged, so nothing is left to log.
  await expect(page.getByRole('heading', { name: 'To log' })).toHaveCount(0);

  await page.reload();
  await expect(button(page, 'Weigh-in 80.4 kg')).toBeVisible();
  await expect(card(page)).toContainText('Taken 07:30 · 2 pieces, measured · caffeine 200 mg · L-theanin 400 mg');
  await page.screenshot({ path: 'test-results/today-supplements.png', fullPage: true });
  await page.getByRole('navigation', { name: 'Tabs' }).getByRole('link', { name: 'Food' }).tap();
  await expect(page.getByText('≥ 200 mg · estimated · from Kofein s L-theaninem. Not known for 1 supplement: Kreatin')).toBeVisible();
});

test('skip, log another on a past day, change it, delete it and take that back', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T07:30:00'));
  await page.goto('/#/today');
  await expect(page.getByRole('heading', { name: 'Body' })).toBeVisible();
  await addSupplements(page, [focusPill, creatine, magnesium]);
  await page.goto('/#/today?day=2026-12-30');
  await button(page, 'Skip Kreatin').tap();
  await expect(card(page).getByRole('link', { name: 'Kreatin Skipped' })).toBeVisible();
  await expect(button(page, 'Take daily (1)')).toBeVisible();

  await button(page, 'Log another').tap();
  await page.getByRole('dialog', { name: 'Log another' }).getByRole('link', { name: /^Hořčík/ }).tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('30.12.2026')).toBeVisible();
  await expect(page.getByLabel('Time')).toHaveValue('');
  await page.screenshot({ path: 'test-results/supplement-dose.png', fullPage: true });
  await button(page, 'Save').tap();
  const entry = card(page).getByRole('link', { name: /^Hořčík/ });
  await expect(entry).toContainText('Taken without a time · 300 mg, estimated');
  await expect(page).toHaveURL(/day=2026-12-30/);

  await entry.tap();
  await page.getByRole('textbox', { name: /^Dose/ }).fill('150');
  await page.getByLabel('Time').fill('21:00');
  await button(page, 'Save').tap();
  await expect(entry).toContainText('Taken 21:00 · 150 mg, estimated');
  await entry.tap();
  await button(page, 'Delete').tap();
  await expect(card(page)).toBeVisible();
  await expect(entry).toHaveCount(0);
  await button(page, 'Undo').tap();
  await expect(entry).toContainText('Taken 21:00');
});

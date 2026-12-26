import { expect, test, type Page } from '@playwright/test';

// Design step 1: the frame of the app. Settings and its pages (commit 2).

const width = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test('Settings is one list with pages, and the old Data address leads there', async ({ page }) => {
  await page.goto('/#/log');
  await expect(page.getByLabel(/Weight/)).toBeVisible();

  await page.goto('/#/data');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/#\/settings$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/log$/);

  await page.getByRole('link', { name: 'Settings' }).click();
  for (const title of ['Training', 'Sync', 'Backup', 'Import', 'Advanced']) {
    await page.getByRole('link', { name: new RegExp(`^${title}`) }).click();
    await expect(page.getByRole('heading', { name: title, level: 2 })).toBeVisible();
    await expect(page.getByText('Loading…')).toHaveCount(0);
    expect(await width(page), title).toBeLessThanOrEqual(390);
    await page.getByRole('link', { name: 'Back to Settings' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: /^Version/ })).toBeVisible();
  }
});

test('the goal opens from Energy and its row shows what was saved', async ({ page }) => {
  await page.goto('/#/energy');
  await page.getByRole('link', { name: /^Goal Lose: −550 kcal\/day/ }).click();
  await page.getByLabel(/^Daily target/).selectOption('0');
  await page.getByRole('button', { name: 'Save goal' }).click();
  await expect(page.getByText(/^Goal saved, valid from/)).toBeVisible();
  expect(await width(page)).toBeLessThanOrEqual(390);
  await page.getByRole('link', { name: 'Back to Energy' }).click();
  await expect(page.getByRole('link', { name: /^Goal Maintain: 0 kcal\/day/ })).toBeVisible();
});

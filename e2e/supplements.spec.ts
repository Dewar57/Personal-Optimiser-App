import { expect, test } from '@playwright/test';

// M3g commit 11: the supplement library behind the food library.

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

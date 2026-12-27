import { expect, test } from '@playwright/test';

// Design step 1, commit 1: dark from the first paint, and the app follows the phone.
test('has the theme of the phone before the app runs, and follows it while open', async ({ page }) => {
  const html = page.locator('html');
  const BLACK = 'rgb(0, 0, 0)';
  const WHITE = 'rgb(241, 243, 245)';

  await page.emulateMedia({ colorScheme: 'dark' });
  // Without the app's own code only the script and the styles in the head are left.
  await page.route(/\/assets\/index-.*\.js$/, (route) => route.abort());
  await page.goto('/');
  await expect(html).toHaveCSS('background-color', BLACK);
  await expect(page.locator('#root')).toBeEmpty();

  await page.unroute(/\/assets\/index-.*\.js$/);
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Weight' })).toBeVisible();
  await expect(html).toHaveCSS('background-color', BLACK);

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).toHaveCSS('background-color', WHITE);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).toHaveCSS('background-color', BLACK);
});

import { expect, test } from '@playwright/test';
import { openWithRecords, TODAY } from './areas.ts';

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

// Design step 2, commit 4: the macros have the colours of the background, on Food and on Today; energy has the colour of Food.
test('the bars of the macros have their colours, and three shades in the red theme', async ({ page }) => {
  await openWithRecords(page);
  const fills = (list: string) => page.locator(`${list} [data-part="value"] rect`).evaluateAll((all) => all.map((bar) => getComputedStyle(bar).fill));
  const WHITE = ['rgb(235, 64, 52)', 'rgb(245, 196, 0)', 'rgb(31, 111, 201)'];
  const RED = ['rgb(245, 0, 0)', 'rgb(160, 0, 0)', 'rgb(72, 0, 0)'];
  const check = async ([protein, carbs, fat]: string[], energy: string, fibre: string) => {
    await page.goto('/#/food?day=today');
    await expect.poll(() => fills('.nutrients')).toEqual([energy, protein, carbs, fat, fibre]);
    // The same colours in the week above.
    const inWeek = page.locator(`[data-day="${TODAY}"] :is([data-part="protein"], [data-part="carbs"], [data-part="fat"])`);
    await expect.poll(() => inWeek.evaluateAll((all) => all.map((part) => getComputedStyle(part).fill))).toEqual([protein, carbs, fat]);
    await page.goto('/#/today?day=today');
    await expect.poll(() => fills('.macros')).toEqual([protein, carbs, fat]);
  };
  await page.emulateMedia({ colorScheme: 'light' });
  await check(WHITE, 'rgb(0, 127, 105)', 'rgb(17, 122, 31)');
  await page.getByRole('button', { name: 'Light, dark or red' }).tap();
  await page.getByRole('dialog').getByRole('button', { name: /^Red/ }).tap();
  await expect(page.locator('html')).toHaveAttribute('data-background', 'red');
  await check(RED, 'rgb(245, 0, 0)', 'rgb(245, 0, 0)');
});

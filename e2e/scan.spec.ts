import { expect, test } from '@playwright/test';
import { ean13Modules } from '../src/test/ean.ts';
import { offProduct, offSet, offSets } from '../src/test/openFoodFactsFixture.ts';

const CODE = '8590000000015';

// The headless browser has no camera, so this takes the photo path; the decoder is the same.
test('reads a barcode offline, with the wasm from the precache', async ({ page, context }) => {
  const outside: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('http://localhost:') && /^https?:/.test(request.url())) outside.push(request.url());
  });
  await page.goto('/#/food');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.getByRole('link', { name: 'Add to Lunch' })).toBeVisible();
  await context.setOffline(true);

  await page.getByRole('link', { name: 'Add to Lunch' }).click();
  await page.getByRole('button', { name: 'Scan' }).click();
  await expect(page.getByRole('alert')).toContainText('camera');
  const png = await page.evaluate((modules) => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 300;
    const context2d = canvas.getContext('2d');
    if (context2d === null) throw new Error('No canvas.');
    context2d.fillStyle = '#fff';
    context2d.fillRect(0, 0, 600, 300);
    context2d.fillStyle = '#000';
    modules.split('').forEach((bit, i) => {
      if (bit === '1') context2d.fillRect(150 + i * 3, 80, 3, 140);
    });
    return canvas.toDataURL('image/png').split(',')[1] ?? '';
  }, ean13Modules(CODE));
  await page.getByLabel('Photo of the barcode').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });

  await expect(page.getByLabel('Barcode', { exact: true })).toHaveValue(CODE);
  await expect(page.getByRole('status').first()).toContainText('Offline');
  expect(outside).toEqual([]);
});

test('a typed barcode is sent only after a tap, also after a reload, and fits on a narrow phone with a wide font', async ({ page }) => {
  let sent = 0;
  await page.route('https://world.openfoodfacts.org/**', (route) => {
    sent += 1;
    return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: offProduct() });
  });
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/#/food/add/dinner');
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  await page.getByLabel('Search foods').fill('8 590000 000015');
  const lookUp = page.getByRole('button', { name: `Look up ${CODE} on Open Food Facts` });
  await expect(lookUp).toBeVisible();
  expect((await lookUp.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(sent).toBe(0);
  await lookUp.tap();
  await expect(page.getByLabel('Name (Czech)')).toHaveValue('Testovací sušenky');
  await expect(page).toHaveURL(new RegExp(`#/food/scan/dinner/${CODE}`));
  expect(sent).toBe(1);

  await page.reload();
  await expect(page.getByText(`${CODE} is not in your library.`)).toBeVisible();
  expect(sent).toBe(1);
  await page.getByRole('button', { name: 'Look up on Open Food Facts' }).tap();
  await expect(page.getByLabel('Name (Czech)')).toHaveValue('Testovací sušenky');
  expect(sent).toBe(2);
});

test('asks what a drink in ml is called, and offers that name as its serving (d-33)', async ({ page }) => {
  await page.route('https://world.openfoodfacts.org/**', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: offProduct({ product_name_cs: 'Testovací pivo', product_quantity: 500, product_quantity_unit: 'ml' }),
    }),
  );
  await page.goto('/#/food/scan');
  await page.getByLabel('Or type the number under the barcode').fill(CODE);
  await page.getByRole('button', { name: 'Find' }).click();
  const words = page.getByRole('group', { name: 'Name of the package' });
  await expect(words.getByRole('button')).toHaveText(['plechovka', 'lahev', 'krabice', 'balení']);
  await expect(words.locator('[aria-pressed=true]')).toHaveCount(0);

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toContainText('Package: pick what it is called');
  await words.getByRole('button', { name: 'plechovka' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: /1 plechovka/ })).toBeVisible();
});

test('offers the portion of a product, and says when it has only values as prepared (d-19, d-20)', async ({ page }) => {
  await page.route('https://world.openfoodfacts.org/**', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: offProduct({
        ...offSets(offSet({ 'energy-kcal': [60, 'kcal'] }, { preparation: 'prepared' })),
        serving_quantity: 30,
        serving_quantity_unit: 'g',
      }),
    }),
  );
  await page.goto('/#/food/scan');
  await page.getByLabel('Or type the number under the barcode').fill(CODE);
  await page.getByRole('button', { name: 'Find' }).click();
  await expect(page.getByRole('status')).toContainText('only the values as prepared');
  await expect(page.getByRole('textbox', { name: 'Energy' })).toHaveValue('');
  await expect(page.getByLabel('Serving 2 name')).toHaveValue('1 porce');

  await page.getByLabel('Serving 2 name').fill('1 plátek');
  await page.getByRole('textbox', { name: 'Energy' }).fill('390');
  await page.getByRole('button', { name: 'Label', exact: true }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: /1 plátek/ })).toBeVisible();
});

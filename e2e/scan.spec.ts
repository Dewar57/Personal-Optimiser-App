import { expect, test } from '@playwright/test';
import { ean13Modules } from '../src/test/ean.ts';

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
  await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible();
  await context.setOffline(true);

  await page.getByRole('button', { name: 'Add', exact: true }).click();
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

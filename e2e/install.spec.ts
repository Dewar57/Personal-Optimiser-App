import { expect, test } from '@playwright/test';

// Design step 1, commit 10: what the phone keeps when the app is added to the
// Home Screen. Changing any of it means that the app has to be added again.

/** Width and height of a PNG, from its header. */
const pngSize = (png: Buffer) => [png.readUInt32BE(16), png.readUInt32BE(20)];

test('the app is added as "Baseline" with the pyramid', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Baseline');
  const content = (name: string) => page.locator(`meta[name="${name}"]`).getAttribute('content');
  expect(await content('apple-mobile-web-app-title')).toBe('Baseline');
  expect(await content('apple-mobile-web-app-status-bar-style')).toBe('black-translucent');
  expect(await content('theme-color')).toBe('#0C0C0C');

  const address = (selector: string) => page.locator(selector).evaluate((link: HTMLLinkElement) => link.href);
  const manifestUrl = await address('link[rel="manifest"]');
  const manifest = (await (await request.get(manifestUrl)).json()) as {
    icons: { src: string; sizes: string; type: string; purpose?: string }[];
  };
  // The address must stay, or the phone would count it as another app.
  expect(manifest).toMatchObject({
    name: 'Baseline',
    short_name: 'Baseline',
    start_url: '/',
    scope: '/',
    background_color: '#0C0C0C',
    theme_color: '#0C0C0C',
  });

  expect(manifest.icons.filter((icon) => icon.purpose === 'maskable')).toHaveLength(1);
  for (const icon of manifest.icons) {
    const file = await request.get(new URL(icon.src, manifestUrl).href);
    expect(file.headers()['content-type'], icon.src).toContain(icon.type);
    if (icon.type === 'image/png') expect(pngSize(await file.body()).join('x'), icon.src).toBe(icon.sizes);
  }

  const apple = await request.get(await address('link[rel="apple-touch-icon"]'));
  expect(pngSize(await apple.body())).toEqual([180, 180]);
  expect((await request.get(await address('link[rel="icon"]'))).headers()['content-type']).toContain('image/svg+xml');
});

test('the steps of the maskable icon stay inside its safe zone', async ({ page }) => {
  await page.goto('/');
  const farthest = await page.evaluate(async () => {
    const image = new Image();
    image.src = 'icons/pyramid-maskable-512.png';
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('no canvas');
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, 512, 512);
    let far = 0;
    for (let i = 0; i < data.length; i += 4) {
      if ((data[i] ?? 0) < 40) continue;
      const pixel = i / 4;
      far = Math.max(far, Math.hypot((pixel % 512) - 255.5, Math.floor(pixel / 512) - 255.5));
    }
    return far;
  });
  // A circle of 80 % of the width; more than 0 says that there are steps at all.
  expect(farthest).toBeGreaterThan(100);
  expect(farthest).toBeLessThan(0.4 * 512);
});

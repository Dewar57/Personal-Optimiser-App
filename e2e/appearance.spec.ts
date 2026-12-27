import { expect, test, type Page } from '@playwright/test';
import { MAIN_PAGES, openWithRecords } from './areas.ts';

// Design step 1, commit 8: the half circle, Appearance, own colours and the red hours.

const html = (page: Page) => page.locator('html');
const shows = (page: Page, background: string) => expect(html(page)).toHaveAttribute('data-background', background);
const halfCircle = (page: Page) => page.getByRole('button', { name: 'Light, dark or red' });
const WIDE_FONT = 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }';

/** Fields and buttons of the page or the open sheet that are lower than 44 px, have small text, or leave the screen. */
const bad = (page: Page) =>
  page.evaluate(() =>
    [...(document.querySelector('dialog[open]') ?? document).querySelectorAll('button, a, .check-row, input:not([type=checkbox])')]
      .filter((e) => e.closest('.week-strip, .tab-bar, .sync-line, .day-title') === null)
      .filter((e) => {
        const box = e.getBoundingClientRect();
        return box.height < 44 || parseFloat(getComputedStyle(e).fontSize) < 16 || box.left < 0 || box.right > innerWidth;
      })
      .map((e) => e.getAttribute('aria-label') ?? e.textContent),
  );
const width = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test.describe('without the service worker', () => {
  // It would serve the app's own code although the test holds it back.
  test.use({ serviceWorkers: 'block' });

  test('the mode changes with two taps and is there before the app after a reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/#/today');
    await page.addStyleTag({ content: WIDE_FONT });
    await shows(page, 'white');
    await halfCircle(page).tap();
    expect(await bad(page)).toEqual([]);
    await page.getByRole('button', { name: /^Red/ }).tap();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await shows(page, 'red');

    // Only the script and the styles in the head are left, so this is the first paint.
    await page.route(/\/assets\/index-.*\.js$/, (route) => route.abort());
    await page.reload();
    await expect(page.locator('#root')).toBeEmpty();
    await shows(page, 'red');
    await expect(html(page)).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    await page.unroute(/\/assets\/index-.*\.js$/);
    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Weight' })).toBeVisible();
    await shows(page, 'red');

    // By hand it stays, whatever the phone does.
    await page.emulateMedia({ colorScheme: 'dark' });
    await shows(page, 'red');
    await halfCircle(page).tap();
    await page.getByRole('dialog').getByRole('button', { name: /^Automatic/ }).tap();
    await shows(page, 'black');

    await halfCircle(page).tap();
    await page.getByRole('link', { name: 'Appearance' }).tap();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('link', { name: 'Back to Settings' }).tap();
    await expect(page.getByRole('link', { name: /^Appearance Automatic, Standard/ })).toBeVisible();
  });
});

test('the red hours come and go while the app is open, only in Automatic', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.clock.install({ time: new Date('2026-12-30T21:28:30') });
  await page.goto('/#/settings/appearance');
  await page.getByRole('checkbox', { name: 'Turn red at these hours' }).check();
  await page.clock.runFor(60_000);
  await shows(page, 'white');
  await page.clock.runFor(31_000);
  await shows(page, 'red');
  await expect(page.getByText(/^Every colour is red now/)).toBeVisible();

  // The phone slept until the morning: right again as soon as the app is back.
  await page.clock.setSystemTime(new Date('2026-12-31T07:00:10'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await shows(page, 'white');

  await page.goto('/#/today');
  await halfCircle(page).tap();
  await expect(page.getByRole('dialog').getByRole('button', { name: /^Automatic/ })).toContainText('red 21:30–07:00');
  await page.getByRole('button', { name: /^Light (White|Beige)/ }).tap();
  await page.clock.setSystemTime(new Date('2026-12-31T23:00:00'));
  await page.clock.runFor(61_000);
  await shows(page, 'white');
});

test('own colours are there after a reload and in another tab', async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#/settings/appearance');
  const other = await context.newPage();
  await other.emulateMedia({ colorScheme: 'dark' });
  await other.goto('/#/today');
  await page.getByRole('group', { name: 'Food' }).getByRole('button', { name: 'Orange' }).tap();
  const icon = (tab: Page) => tab.locator('.icon-tile.area').first();
  const ORANGE = 'rgb(236, 116, 54)';
  await expect(icon(page)).toHaveCSS('color', ORANGE);
  await expect(icon(other)).toHaveCSS('color', ORANGE);
  await expect(page.getByRole('group', { name: 'Train' }).getByRole('button', { pressed: true })).toHaveAccessibleName('Teal');
  await page.reload();
  await expect(icon(page)).toHaveCSS('color', ORANGE);
});

test('Appearance is large enough for a finger, also on a narrow phone with a wide font', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  for (const size of [390, 360]) {
    await page.setViewportSize({ width: size, height: 844 });
    await page.goto('/#/settings/appearance');
    await page.reload();
    await page.addStyleTag({ content: WIDE_FONT });
    await expect(page.getByRole('group', { name: 'Buttons' })).toBeVisible();
    expect(await bad(page), String(size)).toEqual([]);
    expect(await width(page)).toBeLessThanOrEqual(size);
    const swatch = await page.getByRole('group', { name: 'Food' }).getByRole('button').first().boundingBox();
    expect(swatch?.width).toBeGreaterThanOrEqual(44);
  }
});

test('coloured text stands on cards only, in every background and set', async ({ page }) => {
  await openWithRecords(page);
  for (const address of ['#/today', '#/today/cards', ...MAIN_PAGES]) {
    await page.goto(`/${address}`);
    await expect(page.locator('main .card').first(), address).toBeVisible();
    await expect(page.getByText('Loading…')).toHaveCount(0);
    const found = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('i'));
      const seen: string[] = [];
      for (const background of ['white', 'beige', 'grey', 'black'])
        for (const set of ['standard', 'neon', 'warm', 'cool']) {
          Object.assign(document.documentElement.dataset, { background, set });
          const coloured = ['food', 'train', 'sleep', 'body', 'accent'].map((name) => {
            probe.style.color = `var(--${name})`;
            return getComputedStyle(probe).color;
          });
          for (const e of document.querySelectorAll('main *')) {
            const hasText = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim() !== '');
            if (hasText && e.closest('.card, .sheet') === null && coloured.includes(getComputedStyle(e).color))
              seen.push(`${background} ${set}: ${e.textContent}`);
          }
        }
      probe.remove();
      return seen;
    });
    expect(found, address).toEqual([]);
  }
});

import { expect, test, type Page } from '@playwright/test';
import { MAIN_PAGES, openWithRecords, SUB_PAGES } from './areas.ts';

// Design step 1, commit 7: Food, Train and Body in cards, with ‹ on their pages.

const tabBar = (page: Page) => page.getByRole('navigation', { name: 'Tabs' });

/** What a finger would miss, what iOS would zoom into, and what leaves the screen. Links inside a sentence are text. */
const bad = (page: Page) =>
  page.evaluate(() => {
    const found = [...document.querySelectorAll('main :is(.today, .food, .train, .body) :is(button, select, textarea, a, input:not([type=checkbox], [type=radio]))')]
      .filter((e) => e.getClientRects().length > 0 && !(e.tagName === 'A' && getComputedStyle(e).display === 'inline'))
      .flatMap((e) => {
        const box = e.getBoundingClientRect();
        const isSmall = box.height < 44 || parseFloat(getComputedStyle(e).fontSize) < 16;
        const canScroll = e.closest('.wide-table') !== null;
        const frame = (e.closest('.card') ?? document.documentElement).getBoundingClientRect();
        const isWide = !canScroll && (box.right > frame.right || box.left < frame.left);
        return isSmall || isWide ? [`${e.tagName} ${e.getAttribute('aria-label') ?? e.textContent} ${String(box.width)}x${String(box.height)}`] : [];
      });
    const wider = document.documentElement.scrollWidth - innerWidth;
    return wider > 0 ? [...found, `page wider by ${String(wider)}`] : found;
  });

/** How far the end of the page, scrolled down, reaches behind the tab bar. */
const behindBar = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const last = document.querySelector('main')?.lastElementChild?.getBoundingClientRect().bottom ?? 0;
    return last - (document.querySelector('.tab-bar')?.getBoundingClientRect().top ?? 0);
  });

const WIDE_FONT = 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }';

test('each page of Food, Train and Body has its ‹ to its parent page, and no tab bar', async ({ page }) => {
  await openWithRecords(page);
  await page.addStyleTag({ content: WIDE_FONT });
  for (const [address, name, parent] of SUB_PAGES) {
    await page.goto(`/${address}`);
    const back = page.getByRole('link', { name, exact: true });
    await expect(back, address).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 }), address).toHaveCount(1);
    await expect(tabBar(page), address).toHaveCount(0);
    expect(await bad(page), address).toEqual([]);
    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });
    await back.tap();
    await expect(page, address).toHaveURL(parent);
  }
});

test('the spoons of a new serving and the ⓘ of the Food cards fit a narrow phone with a wide font', async ({ page }) => {
  await openWithRecords(page);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addStyleTag({ content: WIDE_FONT });
  for (const address of ['#/today', '#/food']) {
    await page.goto(`/${address}`);
    await page.getByRole('button', { name: 'About Food' }).tap();
    const sheet = page.getByRole('dialog', { name: 'Food' });
    await expect(sheet, address).toContainText('Where each target comes from');
    expect(await sheet.evaluate((e) => e.scrollWidth - e.clientWidth), address).toBeLessThanOrEqual(0);
    await sheet.getByRole('button', { name: 'Close' }).tap();
    expect(await bad(page), address).toEqual([]);
  }
  await page.goto('/#/food/edit/new');
  await page.getByRole('button', { name: 'Add serving' }).tap();
  await expect(page.getByRole('group', { name: 'Spoons and cups' }).getByRole('button')).toHaveCount(4);
  expect(await bad(page)).toEqual([]);
  await page.getByRole('button', { name: 'lžička', exact: true }).tap();
  await expect(page.getByLabel('Serving 1 name')).toHaveValue('1 lžička');
  await expect(page.getByLabel('Serving 1 amount')).toBeFocused();
});

test('the main pages have the bar, hide nothing behind it, and are large enough for a finger', async ({ page }) => {
  await openWithRecords(page);
  await page.addStyleTag({ content: WIDE_FONT });
  for (const address of MAIN_PAGES) {
    await page.goto(`/${address}`);
    await expect(page.getByText('Loading…')).toHaveCount(0);
    await expect(page.locator('main .card').first(), address).toBeVisible();
    await expect(tabBar(page), address).toBeVisible();
    expect(await bad(page), address).toEqual([]);
    expect(await behindBar(page), address).toBeLessThanOrEqual(0);
  }
  // The sections of Train stand on one line.
  await page.goto('/#/train');
  const nav = page.getByRole('navigation', { name: 'Train sections' });
  expect((await nav.boundingBox())?.height).toBe(44);
  expect(await nav.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
});

test('a workout keeps the tab bar; Food and back between sets keeps the workout and the rest timer', async ({ page }) => {
  await openWithRecords(page);
  await page.goto('/#/train');
  await page.getByRole('button', { name: 'Start Upper body', exact: true }).tap();
  await page.addStyleTag({ content: WIDE_FONT });
  await page.getByRole('button', { name: 'Log set 1, Barbell bench press', exact: true }).tap();
  const timer = page.getByRole('timer', { name: 'Rest timer' });
  await expect(timer).toBeVisible();
  expect(await bad(page)).toEqual([]);
  await tabBar(page).getByRole('link', { name: 'Food' }).tap();
  await expect(page.getByRole('heading', { name: 'Totals' })).toBeVisible();
  await tabBar(page).getByRole('link', { name: 'Train' }).tap();
  await expect(page.getByText('started 30.12.2026 12:00')).toBeVisible();
  await page.getByRole('link', { name: /^Resume workout/ }).tap();
  await expect(timer).toBeVisible();
  await page.getByRole('link', { name: 'Barbell row' }).tap();
  await page.getByRole('link', { name: 'Back to the workout' }).tap();
  await expect(page.getByRole('button', { name: 'Undo set 1, Barbell bench press' })).toBeVisible();
  // The timer stays in view while the page scrolls.
  await page.evaluate(() => {
    window.scrollTo(0, 600);
  });
  expect((await timer.boundingBox())?.y).toBe(0);
});

test('evidence is a mark of three steps; a tap says the level and why', async ({ page }) => {
  await openWithRecords(page);
  await page.goto('/#/body');
  await page.getByRole('button', { name: 'Evidence moderate: Protein' }).tap();
  const sheet = page.getByRole('dialog', { name: 'Evidence: moderate' });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Close' }).tap();
  await expect(sheet).toHaveCount(0);
  await page.getByRole('button', { name: 'About Estimated TDEE' }).tap();
  await expect(page.getByRole('dialog', { name: 'Estimated TDEE' })).toContainText('point estimate');
});

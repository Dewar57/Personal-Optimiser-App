import { expect, test, type Page } from '@playwright/test';
import { openWithRecords } from './areas.ts';

// Design step 1, commit 9: Edit cards on Today and Body.

const WIDE_FONT = 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }';
const shown = (page: Page) => page.getByRole('list', { name: 'Shown cards' });
const names = (page: Page, list = 'Shown cards') =>
  page.getByRole('list', { name: list }).locator('.row-main').evaluateAll((all) => all.map((e) => e.firstChild?.textContent));
const headings = (page: Page) => page.locator('main .card h3').allTextContents();
const handle = (page: Page, title: string) => shown(page).getByRole('listitem').filter({ hasText: title }).locator('.drag-handle');
const store = (page: Page, value: unknown) =>
  page.evaluate((text) => {
    localStorage.setItem('poe.cards', text);
  }, JSON.stringify(value));

/**
 * A finger that goes down, moves in small steps and, unless it stays, goes up: real touch events, so that the page
 * could scroll. It rests before it goes up: after a flick, Chromium takes the next tap as the end of the flick.
 */
async function finger(page: Page, from: { x: number; y: number }, byY: number, { stays = false } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: from.x, y }] });
  await send('touchStart', from.y);
  for (let step = 1; step <= 14; step++) {
    await send('touchMove', from.y + (byY * Math.min(step, 10)) / 10);
    await page.waitForTimeout(20);
  }
  if (!stays) await send('touchEnd');
  return () => send('touchEnd');
}
async function centre(page: Page, title: string) {
  const box = await handle(page, title).boundingBox();
  if (!box) throw new Error(`No handle for ${title}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test('a card dragged with the finger moves on Today, stays after a reload, and the page does not scroll', async ({ page }) => {
  // Low enough that the page could scroll.
  await page.setViewportSize({ width: 390, height: 480 });
  await openWithRecords(page);
  await page.goto('/#/today');
  await page.getByRole('link', { name: 'Edit cards' }).tap();
  await expect(page.getByRole('heading', { name: 'Edit Today' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Tabs' })).toHaveCount(0);
  const room = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  expect(room).toBeGreaterThan(60);

  // The same finger beside the handle scrolls, so this test can see it.
  const body = await centre(page, 'Body');
  await finger(page, { x: 200, y: body.y }, -100);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await page.evaluate(() => {
    scrollTo(0, 0);
  });
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);

  const lift = await finger(page, await centre(page, 'Body'), -150, { stays: true });
  await expect(page.locator('.card-row.dragged')).toHaveCount(1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await lift();
  await expect.poll(() => names(page)).toEqual(['To log', 'Body', 'Food', 'Train', 'Supplements', 'Sick and travel']);
  await expect(page.locator('.dragging')).toHaveCount(0);
  expect(await page.evaluate(() => scrollY)).toBe(0);

  await finger(page, await centre(page, 'To log'), 900);
  await expect.poll(() => names(page)).toEqual(['Body', 'Food', 'Train', 'Supplements', 'Sick and travel', 'To log']);

  await page.getByRole('link', { name: 'Back to Today' }).tap();
  await expect(page).toHaveURL(/#\/today\?day=today$/);
  await expect(page.getByRole('heading', { name: 'Body' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Body' })).toBeVisible();
  // The weight of the day is logged, so there is nothing to log.
  expect(await headings(page)).toEqual(['Body', 'Food', 'Train', 'Supplements']);
});

test('arrows, hide and the standard order on Body', async ({ page }) => {
  await openWithRecords(page);
  await page.goto('/#/body');
  await page.getByRole('link', { name: 'Edit cards' }).tap();
  await page.getByRole('button', { name: 'Data quality' }).tap();
  for (let i = 0; i < 7; i++) await page.getByRole('button', { name: 'Move Data quality up' }).tap();
  await expect(page.getByRole('button', { name: 'Move Data quality up' })).toBeDisabled();
  await page.getByRole('switch', { name: 'Show Weight' }).tap();
  await page.getByRole('switch', { name: 'Show Goal' }).tap();
  expect(await names(page, 'Hidden cards')).toEqual(['Weight', 'Goal']);
  await page.getByRole('link', { name: 'Back to Body' }).tap();
  await expect(page.getByRole('heading', { name: 'Data quality' })).toBeVisible();
  expect(await headings(page)).toEqual(['Data quality', 'Tape', 'Estimated TDEE', "Today's targets", 'Intake and TDEE', 'Weekly summary']);
  await page.getByRole('link', { name: 'Edit cards' }).tap();
  await page.getByRole('button', { name: 'Back to the standard order' }).tap();
  await expect(page.getByRole('heading', { name: 'Hidden' })).toHaveCount(0);
  expect((await names(page)).slice(0, 2)).toEqual(['Weight', 'Goal']);
});

test('a card new to the stored order stands at its standard place, and a broken order is the standard one', async ({ page }) => {
  await openWithRecords(page);
  await store(page, { today: { order: ['flags', 'gone', 'food', 'toLog', 'body'], hidden: ['gone', 'body'] } });
  await page.goto('/#/today/cards');
  await page.reload();
  await expect(shown(page)).toBeVisible();
  expect(await names(page)).toEqual(['Sick and travel', 'Food', 'Train', 'To log', 'Supplements']);
  expect(await names(page, 'Hidden cards')).toEqual(['Body']);
  await page.evaluate(() => {
    localStorage.setItem('poe.cards', '{"today":');
  });
  await page.reload();
  await expect(shown(page)).toBeVisible();
  expect(await names(page)).toEqual(['To log', 'Food', 'Train', 'Body', 'Supplements', 'Sick and travel']);
});

test('the cards never stand in the standard order first', async ({ page }) => {
  await openWithRecords(page);
  await store(page, { today: { order: ['body', 'train', 'food', 'flags', 'toLog'], hidden: ['train'] } });
  await page.addInitScript(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    new MutationObserver(() => {
      const first = document.querySelector('.today .card h3')?.textContent;
      if (first !== undefined) seen.add(first);
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/#/today');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Food' })).toBeVisible();
  expect(await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen])).toEqual(['Body']);
});

test('Edit cards is large enough for a finger, on one line each, also with a wide font on a narrow phone', async ({ page }) => {
  await openWithRecords(page);
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [address, title] of [['#/today/cards', 'Sick and travel'], ['#/body/cards', "Today's targets"]] as const) {
      await page.goto(`/${address}`);
      await page.addStyleTag({ content: WIDE_FONT });
      await page.getByRole('switch', { name: 'Show Train' }).or(page.getByRole('switch', { name: 'Show Goal' })).tap();
      await page.getByRole('button', { name: title }).tap();
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll('main :is(button, a, .drag-handle)')].flatMap((e) => {
          const box = e.getBoundingClientRect();
          const isSmall = box.height < 44 || box.width < 44 || parseFloat(getComputedStyle(e).fontSize) < 16;
          return isSmall || box.left < 0 || box.right > innerWidth ? [`${e.getAttribute('aria-label') ?? e.textContent} ${String(box.width)}x${String(box.height)}`] : [];
        }),
      );
      expect(bad, `${address} ${String(width)}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const heights = await page.locator('.card-row').evaluateAll((rows) => rows.map((r) => r.getBoundingClientRect().height));
      // A title and its detail, one line each.
      if (width === 390) expect(Math.max(...heights), address).toBeLessThanOrEqual(62);
      await page.getByRole('button', { name: 'Back to the standard order' }).tap();
    }
  }
});

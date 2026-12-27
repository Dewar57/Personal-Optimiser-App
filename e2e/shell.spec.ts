import { expect, test, type Page } from '@playwright/test';

// Design step 1: the frame of the app. Settings and its pages (commit 2),
// the tab bar, the header and the old addresses (commit 3).

const width = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test('Settings is one list with pages, and the old Data address leads there', async ({ page }) => {
  await page.goto('/#/today');
  await expect(page.getByLabel(/Weight/)).toBeVisible();

  await page.goto('/#/data');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/#\/settings$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/today$/);

  await page.getByRole('link', { name: 'Settings' }).click();
  for (const title of ['Training', 'Sync', 'Backup', 'Import', 'Advanced']) {
    await page.getByRole('link', { name: new RegExp(`^${title}`) }).click();
    await expect(page.getByRole('heading', { name: title, level: 2 })).toBeVisible();
    await expect(page.getByText('Loading…')).toHaveCount(0);
    expect(await width(page), title).toBeLessThanOrEqual(390);
    await page.getByRole('link', { name: 'Back to Settings' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: /^Version/ })).toBeVisible();
  }
  await expect(page.getByRole('navigation', { name: 'Tabs' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await expect(page.getByLabel(/Weight/)).toBeVisible();
});

test('the goal opens from Body and its row shows what was saved', async ({ page }) => {
  await page.goto('/#/body');
  await page.getByRole('link', { name: /^Goal Lose: −550 kcal\/day/ }).click();
  await page.getByLabel(/^Daily target/).selectOption('0');
  await page.getByRole('button', { name: 'Save goal' }).click();
  await expect(page.getByText(/^Goal saved, valid from/)).toBeVisible();
  expect(await width(page)).toBeLessThanOrEqual(390);
  await page.getByRole('link', { name: 'Back to Body' }).click();
  await expect(page.getByRole('link', { name: /^Goal Maintain: 0 kcal\/day/ })).toBeVisible();
});

const TABS = [
  ['Today', '#/today', (page: Page) => page.getByLabel(/Weight/)],
  ['Food', '#/food', (page: Page) => page.getByRole('heading', { name: 'Totals' })],
  ['Train', '#/train', (page: Page) => page.getByRole('button', { name: 'Empty workout' })],
  ['Body', '#/body', (page: Page) => page.getByRole('link', { name: /^Goal / })],
] as const;
const tabBar = (page: Page) => page.getByRole('navigation', { name: 'Tabs' });

test('the four tabs work offline, and a second visit shows no "Loading…"', async ({ page, context }) => {
  await page.goto('/');
  // Wait for the service worker, then reload once so it controls the page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);

  const visitAll = async () => {
    for (const [name, address, content] of TABS) {
      await tabBar(page).getByRole('link', { name }).click();
      await expect(page).toHaveURL(new RegExp(`${address}$`));
      await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
      await expect(content(page)).toBeVisible();
      await expect(tabBar(page).locator('[aria-current=page]')).toHaveText(name);
      expect(await width(page), name).toBeLessThanOrEqual(390);
      // The end of the page can be scrolled above the bar.
      const covered = await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
        const last = document.querySelector('main')?.lastElementChild?.getBoundingClientRect().bottom ?? 0;
        return last - (document.querySelector('.tab-bar')?.getBoundingClientRect().top ?? 0);
      });
      expect(covered, name).toBeLessThanOrEqual(0);
    }
  };
  await visitAll();
  await page.evaluate(() => {
    const w = window as unknown as { loadingSeen: number };
    w.loadingSeen = 0;
    new MutationObserver(() => {
      if (document.body.textContent.includes('Loading…')) w.loadingSeen += 1;
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await visitAll();
  expect(await page.evaluate(() => (window as unknown as { loadingSeen: number }).loadingSeen)).toBe(0);
});

test('every old address leads to its new place, and Back does not return to it', async ({ page }) => {
  await page.goto('/#/food');
  await expect(page.getByRole('heading', { name: 'Totals' })).toBeVisible();
  for (const [old, now, heading] of [
    ['#/log', '#/today', 'Today'],
    ['#/energy', '#/body', 'Body'],
    ['#/energy/goal', '#/body/goal', 'Goal'],
    ['#/data', '#/settings', 'Settings'],
  ] as const) {
    await page.goto(`/${old}`);
    await expect(page).toHaveURL(new RegExp(`${now}$`));
    await expect(page.getByRole('heading', { name: heading, level: 2 })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/#\/food$/);
  }
});

test('with a clock over the page every page is longer than the screen, and the bar is at its bottom', async ({ page, context }) => {
  // iOS puts the bar too high on a short page (P4); Chromium only shows that the page is long enough.
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } });
  for (const [name, address] of TABS) {
    await page.goto(`/${address}`);
    await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
    const [height, barEnd] = await page.evaluate(() => [
      document.documentElement.scrollHeight,
      document.querySelector('.tab-bar')?.getBoundingClientRect().bottom,
    ]);
    expect(height, name).toBeGreaterThan(844 + 59);
    expect(barEnd, name).toBe(844);
  }
});

test('without a clock over the page a short page does not scroll', async ({ page }) => {
  await page.goto('/#/today');
  await expect(page.getByLabel(/Weight/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(844);
});

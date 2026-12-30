import { expect, test, type Page } from '@playwright/test';

// Design step 1: the frame of the app. Settings and its pages (commit 2),
// the tab bar, the header and the old addresses (commit 3), the shared day and
// the week strip (commit 4), Undo (commit 5).

const width = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test('Settings is one list with pages, and the old Data address leads there', async ({ page }) => {
  await page.goto('/#/today');
  await expect(page.getByRole('textbox', { name: 'Weight' })).toBeVisible();

  await page.goto('/#/data');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/#\/settings$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/today\?day=today$/);

  await page.getByRole('link', { name: 'Settings' }).click();
  for (const title of ['Appearance', 'Training', 'Sync', 'Backup', 'Import', 'Advanced']) {
    await page.getByRole('link', { name: new RegExp(`^${title}`) }).click();
    await expect(page.getByRole('heading', { name: title, level: 2 })).toBeVisible();
    await expect(page.getByText('Loading…')).toHaveCount(0);
    expect(await width(page), title).toBeLessThanOrEqual(390);
    await page.getByRole('link', { name: 'Back to Settings' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: /^Version/ })).toBeVisible();
  }
  await expect(page.getByRole('navigation', { name: 'Tabs' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await expect(page.getByRole('textbox', { name: 'Weight' })).toBeVisible();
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
  ['Today', '#/today', (page: Page) => page.getByRole('textbox', { name: 'Weight' })],
  ['Food', '#/food', (page: Page) => page.getByRole('heading', { name: 'Totals' })],
  ['Train', '#/train', (page: Page) => page.getByRole('button', { name: 'Empty workout' })],
  ['Body', '#/body', (page: Page) => page.getByRole('link', { name: /^Goal / })],
] as const;
/** The title of Today and Food: "Sat 26 Dec". */
const DAY_TITLE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} [A-Z][a-z]{2}$/;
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
      await expect(page).toHaveURL(new RegExp(`${address}(\\?day=today)?$`));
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
    ['#/log', '#/today\\?day=today', DAY_TITLE],
    ['#/energy', '#/body', 'Body'],
    ['#/energy/goal', '#/body/goal', 'Goal'],
    ['#/data', '#/settings', 'Settings'],
  ] as const) {
    await page.goto(`/${old}`);
    await expect(page).toHaveURL(new RegExp(`${now}$`));
    await expect(page.getByRole('heading', { name: heading, level: 2 })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/#\/food\?day=today$/);
  }
});

test('with a clock over the page every page is longer than the screen, and the bar is at its bottom', async ({ page, context }) => {
  // iOS puts the bar too high on a short page (P4); Chromium only shows that the page is long enough.
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } });
  for (const [name, address] of TABS) {
    await page.goto(`/${address}`);
    await expect(tabBar(page).locator('[aria-current=page]')).toHaveText(name);
    const [height, barEnd] = await page.evaluate(() => [
      document.documentElement.scrollHeight,
      document.querySelector('.tab-bar')?.getBoundingClientRect().bottom,
    ]);
    expect(height, name).toBeGreaterThan(844 + 59);
    expect(barEnd, name).toBe(844);
  }
});

test('without a clock over the page a short page does not scroll', async ({ page }) => {
  await page.goto('/#/train');
  await expect(page.getByRole('button', { name: 'Empty workout' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(844);
});

const strip = (page: Page) => page.getByRole('group', { name: /^Week from/ });
const title = (page: Page) => page.getByRole('heading', { level: 2 });

test('a day picked on Today shows on Food, and Back leaves the page instead of stepping through days', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T12:00:00'));
  await page.goto('/#/body');
  await expect(page.getByRole('link', { name: /^Goal / })).toBeVisible();
  await tabBar(page).getByRole('link', { name: 'Today' }).click();
  await expect(title(page)).toHaveText('Sat 2 Jan');
  await expect(strip(page)).toHaveAccessibleName('Week from 28.12.2026 to 03.01.2027');
  await page.getByRole('textbox', { name: 'Weight' }).fill('80,4');
  await page.getByRole('button', { name: 'Save weight' }).click();
  await expect(strip(page).getByRole('button', { name: 'Saturday 02.01.2027, logged: body' })).toBeVisible();

  // Picking does not move the page.
  await page.setViewportSize({ width: 390, height: 400 });
  await page.evaluate(() => {
    window.scrollTo(0, 40);
  });
  expect(await page.evaluate(() => window.scrollY)).toBe(40);
  for (const name of [/^Tuesday 29/, /^Wednesday 30/]) {
    // By its place: `tap()` scrolls the page itself before it taps.
    const day = await strip(page).getByRole('button', { name }).boundingBox();
    if (day === null) throw new Error('Not on the screen');
    await page.touchscreen.tap(day.x + day.width / 2, day.y + day.height / 2);
  }
  await expect(title(page)).toHaveText('Wed 30 Dec 2026');
  await expect(page).toHaveURL(/#\/today\?day=2026-12-30$/);
  expect(await page.evaluate(() => window.scrollY)).toBe(40);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await width(page)).toBeLessThanOrEqual(390);

  // A tap on the tab that is open changes nothing, for Back either.
  await tabBar(page).getByRole('link', { name: 'Today' }).click();
  await tabBar(page).getByRole('link', { name: 'Food' }).click();
  await expect(page).toHaveURL(/#\/food\?day=2026-12-30$/);
  await expect(title(page)).toHaveText('Wed 30 Dec 2026');
  await page.reload();
  await expect(title(page)).toHaveText('Wed 30 Dec 2026');
  await page.goBack();
  await expect(page).toHaveURL(/#\/today\?day=2026-12-30$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/body$/);

  // The date opens the field of the phone; Today returns.
  await page.goto('/#/today');
  await page.getByLabel('Date').fill('2026-12-24');
  await expect(title(page)).toHaveText('Thu 24 Dec 2026');
  await expect(strip(page)).toHaveAccessibleName('Week from 21.12.2026 to 27.12.2026');
  await page.getByRole('button', { name: 'Today', exact: true }).tap();
  await expect(title(page)).toHaveText('Sat 2 Jan');
  await expect(page.getByRole('button', { name: 'Weigh-in 80.4 kg' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Today', exact: true })).toHaveCount(0);
});

test('the arrows turn the week by touch and pick no day', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T12:00:00'));
  await page.goto('/#/today');
  const arrow = (name: string) => page.getByRole('button', { name });
  await expect(arrow('Next week')).toBeDisabled();
  await arrow('Previous week').tap();
  await expect(strip(page)).toHaveAccessibleName('Week from 21.12.2026 to 27.12.2026');
  await expect(title(page)).toHaveText('Sat 2 Jan');
  await expect(page).toHaveURL(/#\/today\?day=today$/);
  await arrow('Next week').tap();
  await expect(strip(page)).toHaveAccessibleName('Week from 28.12.2026 to 03.01.2027');

  // Each day stays large enough for a finger beside the arrows, and nothing leaves the screen.
  const day = await strip(page).getByRole('button', { name: /^Tuesday 29/ }).boundingBox();
  expect(day?.width).toBeGreaterThanOrEqual(44);
  const previous = await arrow('Previous week').boundingBox();
  const monday = await strip(page).getByRole('button', { name: /^Monday 28/ }).boundingBox();
  expect(previous?.x).toBeGreaterThanOrEqual(0);
  expect((previous?.x ?? 0) + (previous?.width ?? 0)).toBeLessThanOrEqual(monday?.x ?? 0);
  expect(await width(page)).toBeLessThanOrEqual(390);
});

test('an impossible or a future day in the address is today, and today moves on at midnight', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-31T23:59:00') });
  for (const day of ['2027-01-01', '2026-02-30', 'nope']) {
    await page.goto(`/#/food?day=${day}`);
    await expect(page).toHaveURL(/#\/food\?day=today$/);
    await expect(title(page)).toHaveText('Thu 31 Dec');
  }
  await page.clock.runFor(90_000);
  await expect(title(page)).toHaveText('Fri 1 Jan');
  await expect(strip(page).getByRole('button', { pressed: true })).toHaveAccessibleName(/^Friday 01.01.2027/);

  // A form that is open at midnight saves on the day it began on.
  await page.clock.setSystemTime(new Date('2027-01-01T23:59:00'));
  await page.getByRole('link', { name: 'Add to Snacks' }).tap();
  await page.getByRole('button', { name: 'Quick add' }).tap();
  await page.getByRole('textbox', { name: /^Energy/ }).fill('250');
  await page.clock.runFor(90_000);
  await page.getByRole('button', { name: 'Save' }).tap();
  await expect(title(page)).toHaveText('Sat 2 Jan');
  await expect(strip(page).getByRole('button', { name: /^Friday 01.01.2027, at least 250 kcal, does not count for the TDEE/ })).toBeVisible();
});

test('the header stays on one line with a year and the button Today, also on a narrow phone with a wide font', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T12:00:00'));
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/#/today');
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  const top = async () => (await strip(page).boundingBox())?.y;
  const before = await top();
  await strip(page).getByRole('button', { name: /^Wednesday 30/ }).tap();
  await expect(title(page)).toHaveText('Wed 30 Dec 2026');
  await expect(page.getByRole('button', { name: 'Today', exact: true })).toBeVisible();
  expect(await top()).toBe(before);
  expect(await width(page)).toBeLessThanOrEqual(360);
  const button = await page.getByRole('button', { name: 'Today', exact: true }).boundingBox();
  const settings = await page.getByRole('link', { name: 'Settings' }).boundingBox();
  expect((button?.x ?? 0) + (button?.width ?? 0)).toBeLessThanOrEqual(settings?.x ?? 0);
});

const undoLine = (page: Page) => page.locator('.undo-line');
/** How far the end of the page, scrolled down, reaches behind the Undo line; 0 or less: nothing is hidden. */
const hiddenByLine = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const last = document.querySelector('main')?.lastElementChild?.getBoundingClientRect().bottom ?? 0;
    return last - (document.querySelector('.undo-line')?.getBoundingClientRect().top ?? 0);
  });

test('a deleted entry comes back with Undo, also from another page', async ({ page }) => {
  await page.goto('/#/food/quick');
  await page.getByRole('textbox', { name: /^Energy/ }).fill('250');
  await page.getByRole('textbox', { name: /^Name/ }).fill('Houska se šunkou, sýrem a zeleninou z pekárny na rohu, velká');
  await page.getByRole('button', { name: 'Save' }).tap();
  const logged = strip(page).getByRole('button', { pressed: true, name: /, 250 kcal so far/ });
  await expect(logged).toBeVisible();
  await page.getByRole('link', { name: /Houska/ }).tap();
  await page.getByRole('button', { name: 'Delete' }).tap();
  await expect(undoLine(page)).toContainText('Deleted: Houska');
  // The strip reads live.
  await expect(logged).toHaveCount(0);
  expect(await page.getByRole('link', { name: /Houska/ }).count()).toBe(0);

  // Also with the wide font of CI the line has its height, stands on the bar and leaves the screen nowhere.
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  await tabBar(page).getByRole('link', { name: 'Body' }).tap();
  await expect(page.getByRole('link', { name: /^Goal / })).toBeVisible();
  const box = await undoLine(page).boundingBox();
  const bar = await tabBar(page).boundingBox();
  expect(box?.height).toBe(56);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
  expect(await width(page)).toBeLessThanOrEqual(390);
  expect(await hiddenByLine(page)).toBeLessThanOrEqual(0);

  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(undoLine(page)).toContainText('Back again: Houska');
  await tabBar(page).getByRole('link', { name: 'Food' }).tap();
  await expect(page.getByRole('link', { name: /Houska/ })).toBeVisible();
  await expect(logged).toBeVisible();
  await expect(undoLine(page)).toHaveCount(0, { timeout: 10_000 });
});

test('Undo writes nothing over a goal that another tab made meanwhile', async ({ page, context }) => {
  const save = async (tab: Page, offset: string) => {
    await tab.getByLabel(/^Daily target/).selectOption(offset);
    await tab.getByRole('button', { name: 'Save goal' }).tap();
    await expect(tab.getByText(/^Goal saved/)).toBeVisible();
  };
  await page.goto('/#/body/goal');
  await save(page, '0');
  const other = await context.newPage();
  await other.goto('/#/body/goal');
  await expect(other.getByRole('button', { name: /^Delete the goal from/ })).toBeVisible();

  await page.getByRole('button', { name: /^Delete the goal from/ }).tap();
  await expect(undoLine(page)).toContainText('Deleted: the goal from');
  // This page has no tab bar.
  expect(await hiddenByLine(page)).toBeLessThanOrEqual(0);
  await expect(other.getByText(/^No change yet/)).toBeVisible();
  await expect(undoLine(other)).toHaveCount(0);
  await save(other, '-275');
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(undoLine(page)).toContainText('It exists again, so nothing was changed: the goal from');
  await expect(page.getByRole('list', { name: 'Goal changes' })).toContainText('Lose: −275 kcal/day');
});

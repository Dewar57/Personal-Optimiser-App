import { expect, test, type Page } from '@playwright/test';
import { openWithRecords } from './areas.ts';

// Design step 1, commit 6: Today with cards, where every value of a day is
// saved by itself. Made-up data only.

const NOW = new Date('2027-01-02T12:00:00');
const weight = (page: Page) => page.getByRole('textbox', { name: 'Weight' });
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const undoLine = (page: Page) => page.locator('.undo-line');

async function open(page: Page, address = '/#/today') {
  await page.clock.setFixedTime(NOW);
  await page.goto(address);
  await expect(page.getByRole('heading', { name: 'Body' })).toBeVisible();
}
async function logWeight(page: Page, kg: string) {
  await weight(page).fill(kg);
  await button(page, 'Save weight').tap();
  await expect(button(page, `Weigh-in ${kg.replace(',', '.')} kg`)).toBeVisible();
}

test('a weight takes two taps and is still there after a reload without network', async ({ page, context }) => {
  await open(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);

  // Tap 1: the field. The keypad of the phone types a comma.
  await weight(page).tap();
  await expect(weight(page)).toBeFocused();
  await page.keyboard.type('80,4');
  // Tap 2: the check.
  await button(page, 'Save weight').tap();
  await expect(button(page, 'Weigh-in 80.4 kg')).toBeVisible();
  await expect(weight(page)).toHaveCount(0);

  await page.reload();
  await expect(button(page, 'Weigh-in 80.4 kg')).toBeVisible();
});

test('Today shows without the code of any other screen, Recharts included', async ({ page }) => {
  await page.route(/\/assets\/(?!index-).*\.js$/, (route) => route.abort());
  await open(page);
  await logWeight(page, '80,4');
  await expect(page.getByRole('img', { name: /^Trend weight over 28 days/ })).toBeVisible();
});

test('Travel tapped while a weight is typed keeps the text, and both are saved', async ({ page }) => {
  await open(page);
  await weight(page).fill('80,4');
  await button(page, 'Travel').tap();
  await expect(button(page, 'Travel')).toHaveAttribute('aria-pressed', 'true');
  await expect(weight(page)).toHaveValue('80,4');
  await button(page, 'Save weight').tap();
  await expect(button(page, 'Weigh-in 80.4 kg')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Weigh-in 80.4 kg')).toBeVisible();
  await expect(button(page, 'Travel')).toHaveAttribute('aria-pressed', 'true');
});

test('a weight of a past day is corrected, deleted and brought back', async ({ page }) => {
  await open(page, '/#/today?day=2026-12-30');
  await logWeight(page, '80,4');
  await button(page, 'Sick').tap();

  await button(page, 'Weigh-in 80.4 kg').tap();
  const sheet = page.getByRole('dialog', { name: 'Weight, 30.12.2026' });
  await expect(weight(page)).toBeFocused();
  await weight(page).fill('80,6');
  await button(page, 'Save').tap();
  await expect(sheet).toHaveCount(0);

  await button(page, 'Weigh-in 80.6 kg').tap();
  await button(page, 'Delete').tap();
  await expect(sheet).toHaveCount(0);
  await expect(undoLine(page)).toContainText('Deleted: weight 80.6 kg, 30.12.2026');
  // The rest of the day stays, and Undo works from another day too.
  await expect(button(page, 'Sick')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Today').tap();
  await button(page, 'Undo').tap();
  await expect(undoLine(page)).toContainText('Back again: weight 80.6 kg');
  await expect(weight(page)).toHaveAttribute('placeholder', '80.6');
  await page.goto('/#/today?day=2026-12-30');
  await expect(button(page, 'Weigh-in 80.6 kg')).toBeVisible();
});

test('two tabs: another value of the day needs no question, the same value does', async ({ page, context }) => {
  await open(page);
  await logWeight(page, '80,4');
  const other = await context.newPage();
  await open(other);

  await button(page, 'Weigh-in 80.4 kg').tap();
  await weight(page).fill('81');
  await button(other, 'Rest').tap();
  await expect(button(other, 'Rest')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Save').tap();
  await expect(button(page, 'Weigh-in 81 kg')).toBeVisible();
  await expect(button(page, 'Rest')).toHaveAttribute('aria-pressed', 'true');

  await button(page, 'Weigh-in 81 kg').tap();
  await weight(page).fill('82');
  await expect(button(other, 'Weigh-in 81 kg')).toBeVisible();
  await button(other, 'Weigh-in 81 kg').tap();
  await weight(other).fill('79');
  await button(other, 'Save').tap();
  await expect(button(other, 'Weigh-in 79 kg')).toBeVisible();
  await button(page, 'Save').tap();
  const question = page.getByRole('dialog', { name: 'Changed while you were editing: the day 02.01.2027' });
  await expect(question).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await button(page, 'Save mine').tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(button(other, 'Weigh-in 82 kg')).toBeVisible();
});

test('the sheet stands above the keypad, with its field and its button', async ({ page }) => {
  await open(page);
  await button(page, /^Waist, alcohol units/).tap();
  const sheet = page.getByRole('dialog', { name: /^Waist, alcohol units/ });
  const bottom = async () => {
    const box = await sheet.boundingBox();
    return Math.round((box?.y ?? 0) + (box?.height ?? 0));
  };
  // It slides in.
  await expect.poll(bottom).toBe(844);
  // What the iPhone does: the keypad covers the page, which keeps its height. Chromium has no keypad.
  const keypad = (height: number) =>
    page.evaluate((covered) => {
      const seen = window.visualViewport;
      if (!seen) throw new Error('No visual viewport');
      Object.defineProperty(seen, 'height', { configurable: true, value: 844 - covered });
      seen.dispatchEvent(new Event('resize'));
    }, height);
  await keypad(336);
  await expect.poll(bottom).toBe(844 - 336);
  for (const part of [page.getByRole('textbox', { name: 'Waist' }), page.getByRole('textbox', { name: 'Alcohol' }), button(page, 'Save')]) {
    const box = await part.boundingBox();
    expect(box?.y).toBeGreaterThanOrEqual(0);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(844 - 336);
  }
  await keypad(0);
  await expect.poll(bottom).toBe(844);
});

test('every field and button is large enough for a finger, also with a wide font on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await open(page);
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  /** The controls that are too small, and those that leave their card or the screen. */
  const bad = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('main .today button, main .today a, main .today input')]
        .filter((e) => e.getClientRects().length > 0)
        .flatMap((e) => {
          const box = e.getBoundingClientRect();
          const isSmall = box.height < 44 || box.width < 44 || parseFloat(getComputedStyle(e).fontSize) < 16;
          const isWide = box.right > innerWidth || box.left < 0 || e.scrollWidth > Math.ceil(box.width);
          return isSmall || isWide ? [`${e.tagName} ${e.getAttribute('aria-label') ?? e.textContent} ${String(box.width)}x${String(box.height)}`] : [];
        }),
    );
  const height = async (name: string | RegExp) => (await button(page, name).boundingBox())?.height;
  expect(await bad()).toEqual([]);
  await logWeight(page, '80,4');
  await button(page, /^Waist, alcohol units/).tap();
  await page.getByRole('textbox', { name: 'Waist' }).fill('85,5');
  await page.getByRole('textbox', { name: 'Alcohol' }).fill('2');
  expect(await bad()).toEqual([]);
  await button(page, 'Save').tap();
  await expect(button(page, 'Waist, alcohol units 85.5 cm · 2 units')).toBeVisible();
  expect(await bad()).toEqual([]);
  // One line each.
  expect(await height('Weigh-in 80.4 kg')).toBeLessThanOrEqual(49);
  expect(await height(/^Waist, alcohol units/)).toBeLessThanOrEqual(49);
  await button(page, 'Weigh-in 80.4 kg').tap();
  expect(await bad()).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('the plus of the card Food adds to the day that is picked', async ({ page }) => {
  await open(page, '/#/today?day=2026-12-30');
  await page.getByRole('link', { name: 'Add food' }).tap();
  await button(page, 'Quick add').tap();
  await page.getByRole('textbox', { name: /^Energy/ }).fill('250');
  await button(page, 'Save').tap();
  await expect(page.getByRole('heading', { name: 'Totals' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Tabs' }).getByRole('link', { name: 'Today' }).tap();
  await expect(page.getByText('250 kcal eaten')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Wed 30 Dec 2026');
});

test('the card Train says what the day is and why; a mark takes one tap', async ({ page }) => {
  await openWithRecords(page);
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  const card = page.getByRole('region', { name: 'Train' });
  const show = async (day: string) => {
    await page.goto(`/#/today?day=${day}`);
    await expect(card).toBeVisible();
  };
  // Made-up days: every third one back from 30.12. is marked as training, the others as rest; 29.12. has a workout and a mark for rest.
  await show('2026-12-29');
  await expect(card).toContainText('Training: workout logged');
  await expect(card.getByRole('group', { name: 'Training day' })).toHaveCount(0);

  await show('today');
  await expect(card).toContainText('Marked as training, no workout logged');
  await card.getByRole('button', { name: 'Automatic' }).tap();
  await expect(card).toContainText('Not known yet');
  await card.getByRole('button', { name: 'Training' }).tap();
  await expect(card).toContainText('Marked as training, no workout logged');
  await page.reload();
  await expect(card.getByRole('button', { name: 'Training' })).toHaveAttribute('aria-pressed', 'true');

  await show('2026-12-28');
  await expect(card).toContainText('Rest: marked by hand');
  await card.getByRole('button', { name: 'Automatic' }).tap();
  await expect(card).toContainText('Rest: nothing logged (assumed)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

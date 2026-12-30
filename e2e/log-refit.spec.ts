import { expect, test, type Page } from '@playwright/test';
import { creatine, focusPill } from '../src/test/logRefitFixtures.ts';
import { putRecords } from './areas.ts';

// M3g commit 16: the tap budget L1 to L3 (plan §1), and one day through all that part 1 brought. The parts have their
// own tests: today, supplements (also without network), measure, tape and food.

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const card = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Tabs' }).getByRole('link', { name });

/** Counts the touches that reach the page, not the calls of this test. */
async function countTouches(page: Page) {
  await page.addInitScript(() => {
    Object.assign(window, { touches: 0 });
    addEventListener('touchstart', () => (window as unknown as { touches: number }).touches++, { capture: true });
  });
  /** The touches since the last time. */
  return () =>
    page.evaluate(() => {
      const w = window as unknown as { touches: number };
      const { touches } = w;
      w.touches = 0;
      return touches;
    });
}

test('one day of part 1: weight in two taps (L1), Take daily (L2) and a training mark (L3) in one, then tape and a beer', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T19:30:00'));
  const touches = await countTouches(page);
  await page.goto('/#/today');
  await expect(page.getByRole('heading', { name: 'Body' })).toBeVisible();
  await putRecords(page, { supplements: [focusPill, creatine] });
  await page.reload();
  await expect(button(page, 'Take daily (2)')).toBeVisible();
  expect(await touches()).toBe(0);

  // L1: the field, then the check. The keypad of the phone types a comma.
  await page.getByRole('textbox', { name: 'Weight' }).tap();
  await page.keyboard.type('80,4');
  await button(page, 'Save weight').tap();
  await expect(button(page, 'Weigh-in 80.4 kg')).toBeVisible();
  expect(await touches()).toBe(2);

  // L2
  await button(page, 'Take daily (2)').tap();
  await expect(card(page, 'Supplements')).toContainText('Taken 19:30 · 5 g, estimated');
  expect(await touches()).toBe(1);

  // L3
  await expect(card(page, 'Train')).toContainText('Not known yet');
  await button(page, 'Training').tap();
  await expect(card(page, 'Train')).toContainText('Marked as training, no workout logged');
  expect(await touches()).toBe(1);

  await tab(page, 'Body').tap();
  await card(page, 'Tape').getByRole('link', { name: /^Measure/ }).tap();
  await page.getByRole('textbox', { name: 'Waist, first reading, cm' }).fill('84,5');
  await button(page, 'Save').tap();
  await expect(page.getByRole('status')).toHaveText('Saved: measurements of 02.01.2027.');
  await page.getByRole('link', { name: 'Back to Body' }).tap();

  // A generic drink. The caffeine of the day is one sum of the food and the supplements.
  await tab(page, 'Food').tap();
  await page.getByRole('link', { name: 'Add to Dinner' }).tap();
  await page.getByRole('searchbox', { name: 'Search foods' }).fill('beer 12');
  await page.getByRole('region', { name: 'Results' }).getByRole('link', { name: /Pivo 12°/ }).tap();
  await button(page, /^1 velké/).tap();
  await button(page, 'Save').tap();
  const totals = card(page, 'Totals');
  await expect(totals).toContainText('Alcohol 19 g · assumed · from Pivo 12° (světlý ležák)');
  await expect(totals).toContainText(/Caffeine ≥ 200 mg · .* · from Kofein s L-theaninem\. Not known for .*Pivo 12°.*Kreatin/);
  await page.screenshot({ path: 'test-results/part-1-food.png', fullPage: true });

  // Everything is on the day after a reload.
  await tab(page, 'Today').tap();
  await expect(card(page, 'Supplements')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Weigh-in 80.4 kg')).toBeVisible();
  await expect(button(page, 'Training')).toHaveAttribute('aria-pressed', 'true');
  await expect(card(page, 'Supplements')).toContainText('Taken 19:30 · 2 pieces, measured · caffeine 200 mg · L-theanin 400 mg');
  await expect(button(page, 'Saturday 02.01.2027, logged: food, body')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'To log' })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/part-1-today.png', fullPage: true });
  await tab(page, 'Body').tap();
  await expect(card(page, 'Tape')).toContainText('84.5 cm');
});

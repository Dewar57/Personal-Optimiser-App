import { expect, test, type Page } from '@playwright/test';
import { openWithRecords } from './areas.ts';

// M3g part 1, commit 7: the measuring form.

const first = (page: Page, site: string) => page.getByRole('textbox', { name: `${site}, first reading, cm` });
const second = (page: Page, site: string) => page.getByRole('textbox', { name: `${site}, second reading, cm` });
const question = (page: Page) => page.getByRole('dialog', { name: 'Not saved yet' });

test('two readings of the waist from the card Tape, saved and still there after a reload', async ({ page }) => {
  await openWithRecords(page);
  await page.goto('/#/body');
  const card = page.getByRole('region', { name: 'Tape' });
  await expect(card).toContainText('84.85 cm');
  await expect(card).toContainText('Last measured 2 days ago, 28.12.2026');
  await card.getByRole('link', { name: /^Measure/ }).tap();
  await first(page, 'Waist').fill('84,5');
  await second(page, 'Waist').fill('84,9');
  await expect(page.getByText('Mean 84.7 cm · difference 0.4 cm')).toBeVisible();
  await page.getByRole('button', { name: 'Save', exact: true }).tap();
  await expect(page.getByRole('status')).toHaveText('Saved: measurements of 30.12.2026.');
  await page.reload();
  await expect(second(page, 'Waist')).toHaveValue('84.9');
  await page.getByRole('link', { name: 'Back to Body' }).tap();
  await expect(card).toContainText('Last measured today');
});

test('Back with unsaved values asks first, and the form keeps its values and its place', async ({ page }) => {
  await openWithRecords(page);
  await page.goto('/#/body');
  await page.getByRole('link', { name: /^Measure/ }).tap();
  await page.getByRole('button', { name: /^Arms/ }).tap();
  await page.getByRole('button', { name: /^Legs/ }).tap();
  await first(page, 'Calf, left').fill('38');
  const place = await page.evaluate(() => scrollY);
  expect(place).toBeGreaterThan(200);
  await page.evaluate(() => {
    history.back();
  });
  await expect(question(page)).toBeVisible();
  await expect(page).toHaveURL(/#\/body\/measure$/);
  await question(page).getByRole('button', { name: 'Back to the form' }).tap();
  await expect(first(page, 'Calf, left')).toHaveValue('38');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(place);

  // The second time as the first; leaving goes where Back would have gone.
  await page.evaluate(() => {
    history.back();
  });
  await question(page).getByRole('button', { name: 'Leave without saving' }).tap();
  await expect(page).toHaveURL(/#\/body$/);
  await expect(page.getByRole('heading', { name: 'Tape' })).toBeVisible();
  await page.getByRole('link', { name: /^Measure/ }).tap();
  await expect(first(page, 'Waist')).toHaveValue('');
  // Nothing typed: Back just goes.
  await page.evaluate(() => {
    history.back();
  });
  await expect(page).toHaveURL(/#\/body$/);
  await expect(question(page)).toHaveCount(0);
});

test('all 13 sites fit a narrow phone with a wide font, with both fields and the question', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await openWithRecords(page);
  await page.goto('/#/body/measure');
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  for (const name of ['Torso', 'Arms', 'Legs']) await page.getByRole('button', { name: new RegExp(`^${name}`) }).tap();
  const firsts = page.getByRole('textbox', { name: /first reading/ });
  await expect(firsts).toHaveCount(13);
  for (const field of await firsts.all()) await field.fill('50');
  const seconds = page.getByRole('textbox', { name: /second reading/ });
  await expect(seconds).toHaveCount(13);
  for (const field of await seconds.all()) await field.fill('52.5');
  await expect(page.getByRole('button', { name: /^Measure again\?/ })).toHaveCount(13);
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll('main :is(button, input, textarea)')].flatMap((e) => {
      const box = e.getBoundingClientRect();
      const card = (e.closest('.card') ?? document.documentElement).getBoundingClientRect();
      const isBad = box.height < 44 || parseFloat(getComputedStyle(e).fontSize) < 16 || box.right > card.right || box.left < card.left;
      return isBad ? [`${e.getAttribute('aria-label') ?? e.textContent} ${String(box.width)}x${String(box.height)}`] : [];
    }),
  );
  expect(bad).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

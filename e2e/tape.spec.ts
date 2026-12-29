import { expect, test } from '@playwright/test';
import { openWithRecords } from './areas.ts';

// M3g part 1, commit 8: the measurement history.

test('the history opens from the card Tape, shows a point per day, and a row leads to its day', async ({ page }) => {
  await openWithRecords(page);
  await page.goto('/#/body');
  await page.getByRole('region', { name: 'Tape' }).getByRole('link', { name: /^History/ }).tap();
  await expect(page).toHaveURL(/#\/body\/tape$/);
  const waist = page.getByRole('group', { name: 'Waist' });
  await expect(waist.locator('.recharts-line-dot')).toHaveCount(2);
  await expect(waist).toContainText('+0.15 cm 21.12.2026 to 28.12.2026');
  await page.getByRole('button', { name: /^Arms/ }).tap();
  await expect(page.getByRole('group', { name: 'Upper arm, flexed' }).locator('.recharts-line-dot')).toHaveCount(1);

  await waist.getByText('Show as table').tap();
  await waist.getByRole('row', { name: /^21\.12\.2026/ }).getByText('nový metr').tap();
  await expect(page).toHaveURL(/#\/body\/measure\?day=2026-12-21$/);
  await expect(page.getByRole('textbox', { name: 'Waist, first reading, cm' })).toHaveValue('84.5');
});

test('all places fit a narrow phone with a wide font, opened with their tables', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await openWithRecords(page);
  await page.goto('/#/body/tape');
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  await page.getByRole('button', { name: /^Arms/ }).tap();
  for (const summary of await page.getByText('Show as table').all()) await summary.tap();
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('main :is(button, td a):not(.evidence-mark)')].flatMap((e) => (e.getBoundingClientRect().height < 44 ? [e.textContent] : [])),
  );
  expect(small).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

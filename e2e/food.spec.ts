import { expect, test, type Page } from '@playwright/test';

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

/**
 * The keypad of a phone covers the end of a form, but never the field typed in
 * (M3d demo note, check 2): so Save is on the line of the first number.
 */
async function saveBeside(page: Page, label: RegExp) {
  const middle = async (target: ReturnType<Page['locator']>) => {
    const box = await target.boundingBox();
    if (box === null) throw new Error('Not on the screen');
    return box.y + box.height / 2;
  };
  expect(Math.abs((await middle(button(page, 'Save'))) - (await middle(page.getByLabel(label))))).toBeLessThan(10);
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const logged = (page: Page, name: RegExp) => page.getByRole('region', { name: 'Lunch' }).getByRole('link', { name });

// The tap budget of the M3d plan §1; T2, T3 and T5 are counted in the component tests.
test('logs a recent food again (T1) and a quick add (T4) offline, and keeps them after a reload', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T12:30:00'));
  await page.goto('/#/food');
  // Wait for the service worker, then reload once so it controls the page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(button(page, 'Add')).toBeVisible();
  await context.setOffline(true);

  // Something to log again: a starter food, found without its diacritics.
  await button(page, 'Add').tap();
  await page.getByRole('searchbox', { name: 'Search foods' }).fill('ovesne vlocky');
  const oats = page.getByRole('region', { name: 'Results' }).getByRole('link', { name: /ovesné/i }).first();
  await oats.tap();
  await page.getByLabel(/^Amount/).fill('80');
  await button(page, 'Save').tap();
  await expect(logged(page, /ovesné/i)).toHaveCount(1);

  let taps = 0;
  const tap = async (target: ReturnType<Page['locator']>) => {
    taps += 1;
    await target.tap();
  };
  const typeInto = async (label: RegExp, value: string) => {
    await tap(page.getByLabel(label));
    await page.keyboard.type(value);
  };

  // T1: Add, the food, Save.
  await tap(button(page, 'Add'));
  await tap(page.getByRole('region', { name: 'Recent' }).getByRole('link', { name: /ovesné/i }));
  await expect(page.getByLabel(/^Amount/)).toHaveValue('80');
  await noHorizontalOverflow(page);
  await saveBeside(page, /^Amount/);
  await tap(button(page, 'Save'));
  await expect(logged(page, /ovesné/i)).toHaveCount(2);
  expect(taps).toBeLessThanOrEqual(3);

  // T4: Quick add, kcal, protein, Save.
  taps = 0;
  await tap(button(page, 'Quick add'));
  await typeInto(/^Energy/, '250');
  await typeInto(/^Protein/, '10');
  await noHorizontalOverflow(page);
  await saveBeside(page, /^Energy/);
  await tap(button(page, 'Save'));
  await expect(logged(page, /Quick add/)).toHaveCount(1);
  expect(taps).toBeLessThanOrEqual(4);

  await page.reload();
  await expect(logged(page, /ovesné/i)).toHaveCount(2);
  await expect(logged(page, /Quick add/)).toContainText('250 kcal');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/food-day.png', fullPage: true });
});

test('logs a gourd of yerba mate by its dry leaf, with the length of the session (D36)', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T08:00:00'));
  await page.goto('/#/food');
  await button(page, 'Add').tap();
  await page.getByRole('searchbox', { name: 'Search foods' }).fill('yerba mate');
  await page.getByRole('region', { name: 'Results' }).getByRole('link', { name: /s větvičkami/ }).tap();
  await page.getByLabel(/^Dry leaf/).fill('50');
  await expect(page.getByLabel('Nutrition')).toContainText('400 mg caffeine');
  await page.getByLabel(/^Drunk over/).fill('90');
  await expect(page.getByText(/^The caffeine is spread evenly over 90 min from 08:00/)).toBeVisible();
  await noHorizontalOverflow(page);
  await saveBeside(page, /^Dry leaf/);
  await page.screenshot({ path: 'test-results/food-mate.png', fullPage: true });
  await button(page, 'Save').tap();
  const row = page.getByRole('region', { name: 'Breakfast' }).getByRole('link', { name: /Yerba maté/ });
  await expect(row).toContainText('50 g · 0 kcal · 0 g protein · 400 mg caffeine over 90 min');
  await page.reload();
  await expect(row).toContainText('400 mg caffeine over 90 min');
  await noHorizontalOverflow(page);
});

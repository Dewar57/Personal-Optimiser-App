import { expect, test, type Page } from '@playwright/test';
import { labelMilk, milkEntry } from '../src/test/foodFixtures.ts';
import { openWithRecords, putRecords, TODAY } from './areas.ts';

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

/**
 * The keypad of a phone covers the end of a form, but never the field typed in
 * (M3d demo note, check 2): so what saves is on the line of the first number.
 */
async function isBeside(page: Page, label: RegExp, names: readonly string[]) {
  const middle = async (target: ReturnType<Page['locator']>) => {
    const box = await target.boundingBox();
    if (box === null) throw new Error('Not on the screen');
    return box.y + box.height / 2;
  };
  for (const name of names) expect(Math.abs((await middle(button(page, name))) - (await middle(page.getByLabel(label)))), name).toBeLessThan(10);
}

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
/** The + of a meal on the day. */
const addTo = (page: Page, meal: string) => page.getByRole('link', { name: `Add to ${meal}`, exact: true });
const logged = (page: Page, name: RegExp) => page.getByRole('region', { name: 'Lunch' }).getByRole('link', { name });

// The tap budget of the M3d plan §1; T2 and T3 are counted in the component tests.
test('logs a recent food again with + (T1), takes one back, and a quick add (T4) offline, and keeps them after a reload', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T12:30:00'));
  await page.goto('/#/food');
  // Wait for the service worker, then reload once so it controls the page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(addTo(page, 'Lunch')).toBeVisible();
  await context.setOffline(true);

  // Something to log again: a starter food, found without its diacritics.
  await addTo(page, 'Lunch').tap();
  await page.getByRole('searchbox', { name: 'Search foods' }).fill('ovesne vlocky');
  const oats = page.getByRole('region', { name: 'Results' }).getByRole('link', { name: /ovesné/i }).first();
  await oats.tap();
  await page.getByLabel(/^Amount/).fill('80');
  await button(page, 'Log').tap();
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

  // T1: + on the meal, + on the food.
  const recent = page.getByRole('region', { name: 'Recent' });
  const plus = recent.getByRole('button', { name: /^Log .*ovesné.*, 80 g$/i });
  const undoLine = page.locator('.undo-line');
  await tap(addTo(page, 'Lunch'));
  await expect(page.getByRole('searchbox', { name: 'Search foods' })).not.toBeFocused();
  await tap(plus);
  await expect(undoLine).toContainText(/^Logged: .*, 80 g/i);
  expect(taps).toBeLessThanOrEqual(2);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/add-food.png' });

  // One more after the tick, and Undo takes only that one back.
  await expect(plus).toHaveAttribute('aria-disabled', 'false');
  await plus.tap();
  await expect(plus).toHaveAttribute('aria-disabled', 'true');
  await button(page, 'Undo').tap();
  await expect(undoLine).toContainText(/^Removed again: .*, 80 g/i);

  // A tap on the name opens the amount, filled in the same way.
  await recent.getByRole('link', { name: /ovesné/i }).tap();
  await expect(page.getByLabel(/^Amount/)).toHaveValue('80');
  await noHorizontalOverflow(page);
  await isBeside(page, /^Amount/, ['Log', 'Log and next']);
  await page.getByRole('link', { name: 'Back to Add food' }).tap();
  await page.getByRole('link', { name: 'Back to the day' }).tap();
  await expect(logged(page, /ovesné/i)).toHaveCount(2);

  // T4: + on the meal, Quick add, kcal, protein, Save.
  taps = 0;
  await tap(addTo(page, 'Lunch'));
  await tap(button(page, 'Quick add'));
  await typeInto(/^Energy/, '250');
  await typeInto(/^Protein/, '10');
  await noHorizontalOverflow(page);
  await isBeside(page, /^Energy/, ['Save']);
  await tap(button(page, 'Save'));
  await expect(logged(page, /Quick add/)).toHaveCount(1);
  expect(taps).toBeLessThanOrEqual(5);

  await page.reload();
  await expect(logged(page, /ovesné/i)).toHaveCount(2);
  await expect(logged(page, /Quick add/)).toContainText('250 kcal');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/food-day.png', fullPage: true });
});

test('logs the breakfast of yesterday again (T5), takes it back whole, and keeps a second copy after a reload', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T08:30:00'));
  const breakfast = page.getByRole('region', { name: 'Breakfast' }).getByRole('listitem');
  const undoLine = page.locator('.undo-line');
  await page.goto('/#/food?day=2026-12-19');
  await addTo(page, 'Breakfast').tap();
  await expect(page.getByRole('heading', { name: 'Add to Breakfast' })).toBeVisible();
  await button(page, 'Quick add').tap();
  await page.getByLabel(/^Energy/).fill('320');
  await button(page, 'Save').tap();
  await expect(breakfast).toHaveCount(1);
  await button(page, 'Today').tap();

  // T5: + on the meal, Add on the row. The second tap of a double tap does nothing, also not on what moves up.
  await expect(breakfast).toHaveCount(0);
  await addTo(page, 'Breakfast').tap();
  const row = page.getByRole('region', { name: 'Last such meal' });
  await expect(row).toContainText('Breakfast yesterday 1 food · 320 kcal · assumed');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/add-last-meal.png' });
  const box = await button(page, 'Add Breakfast yesterday').boundingBox();
  if (box === null) throw new Error('Not on the screen');
  const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.touchscreen.tap(...at);
  await page.touchscreen.tap(...at);
  await expect(undoLine).toContainText('Logged: Breakfast, 1 food');
  await expect(row).toHaveCount(0);
  await expect(button(page, 'Recent')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Undo').tap();
  await expect(undoLine).toContainText('Removed again: Breakfast, 1 food');
  await page.getByRole('link', { name: 'Back to the day' }).tap();
  await expect(page.getByRole('heading', { name: 'Totals' })).toBeVisible();
  await expect(breakfast).toHaveCount(0);

  await addTo(page, 'Breakfast').tap();
  await button(page, 'Add Breakfast yesterday').tap();
  await expect(undoLine).toContainText('Logged: Breakfast, 1 food');
  await page.getByRole('link', { name: 'Back to the day' }).tap();
  await expect(breakfast).toHaveCount(1);
  await page.reload();
  await expect(breakfast).toHaveCount(1);
});

test('logs the alcohol of a quick add as ml and % vol (g-4)', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T19:00:00'));
  await page.goto('/#/food/quick');
  await page.getByLabel(/^Energy/).fill('200');
  await page.getByText('More', { exact: true }).tap();
  await button(page, 'ml and % vol').tap();
  await page.getByLabel(/^Drink/).fill('500');
  await page.getByLabel(/^Strength/).fill('5');
  await expect(page.getByText('= 19.73 g alcohol')).toBeVisible();
  await noHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/quick-add-alcohol.png', fullPage: true });
  await button(page, 'Save').tap();
  await expect(page.getByText(/20 g · assumed · from Quick add/)).toBeVisible();
});

test('logs a gourd of yerba mate by its dry leaf, with the length of the session (D36)', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T08:00:00'));
  await page.goto('/#/food');
  await addTo(page, 'Breakfast').tap();
  await page.getByRole('searchbox', { name: 'Search foods' }).fill('yerba mate');
  await page.getByRole('region', { name: 'Results' }).getByRole('link', { name: /s větvičkami/ }).tap();
  await page.getByLabel(/^Dry leaf/).fill('50');
  await expect(page.getByLabel('Nutrition')).toContainText('400 mg caffeine');
  await page.getByLabel(/^Drunk over/).fill('90');
  await expect(page.getByText(/^The caffeine is spread evenly over 90 min from 08:00/)).toBeVisible();
  await noHorizontalOverflow(page);
  await isBeside(page, /^Dry leaf/, ['Log', 'Log and next']);
  await page.screenshot({ path: 'test-results/food-mate.png', fullPage: true });
  await button(page, 'Log').tap();
  const row = page.getByRole('region', { name: 'Breakfast' }).getByRole('link', { name: /Yerba maté/ });
  await expect(row).toContainText('50 g · assumed · 400 mg caffeine over 90 min 0 kcal 0 g protein');
  await page.reload();
  await expect(row).toContainText('400 mg caffeine over 90 min');
  await noHorizontalOverflow(page);
});

test('Amount: one and a half servings typed on the keypad, and Log and next, which a double tap does not carry on to the list', async ({ page }) => {
  await openWithRecords(page);
  const undoLine = page.locator('.undo-line');
  const amount = page.getByLabel(/^Amount/);
  const search = page.getByRole('searchbox', { name: 'Search foods' });
  const milk = page.getByRole('region', { name: 'Results' }).getByRole('link', { name: /Mléko polotučné/ }).first();
  await page.goto('/#/food/add/dinner');
  await search.fill('mleko');
  await milk.tap();
  // Logged by the cup last time, so it is picked already: a tap goes to ml, the next one back to cups.
  await expect(amount).toHaveValue('1');
  await button(page, /^1 hrnek/).tap();
  await expect(amount).toHaveValue('250');
  await button(page, /^1 hrnek/).tap();
  await expect(amount).toHaveValue('1');
  // The number is marked, and the keypad open.
  await expect(amount).toBeFocused();
  await page.keyboard.type('1,5');
  await expect(amount).toHaveValue('1,5');
  await expect(page.getByText('= 375 ml')).toBeVisible();
  await noHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/amount-serving.png' });
  const box = await button(page, 'Log and next').boundingBox();
  if (box === null) throw new Error('Not on the screen');
  const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.touchscreen.tap(...at);
  await page.touchscreen.tap(...at);
  await expect(undoLine).toContainText('Logged: Mléko polotučné, 375 ml');
  await expect(page.getByRole('heading', { name: 'Add to Dinner' })).toBeVisible();
  await expect(search).toHaveValue('');

  await search.fill('mleko');
  await milk.tap();
  await expect(amount).toHaveValue('1.5');
  await button(page, /^1 hrnek/).tap();
  await expect(amount).toHaveValue('375');
  await page.keyboard.type('330');
  await button(page, 'Log').tap();
  const dinner = page.getByRole('region', { name: 'Dinner' }).getByRole('listitem');
  await expect(dinner).toHaveCount(2);
  await expect(dinner.filter({ hasText: '330 ml' })).toHaveCount(1);
  await button(page, 'Undo').tap();
  await expect(undoLine).toContainText('Removed again: Mléko polotučné, 330 ml');
  await expect(dinner).toHaveCount(1);
  await page.reload();
  await expect(dinner).toHaveCount(1);
});

test('Amount fits on a narrow phone with a wide font, with every button large enough for a finger', async ({ page }) => {
  await openWithRecords(page);
  await putRecords(page, {
    foods: [{ ...labelMilk, servings: ['1 hrnek', '1 sklenice', '1/2 balení', '1 balení', '1 lžíce', '1 kelímek'].map((label, i) => ({ label, amount: 250 + i, unit: 'ml' })) }],
  });
  await page.reload();
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  await page.goto(`/#/food/amount/${labelMilk.id}/dinner`);
  const servings = page.getByRole('group', { name: 'Servings', exact: true }).getByRole('button');
  await expect(servings).toHaveCount(5);
  await button(page, 'More servings').tap();
  await expect(servings).toHaveCount(6);
  await button(page, /^1 kelímek/).tap();
  await noHorizontalOverflow(page);
  const isLargeAndInside = async () => {
    for (const each of await page.locator('form .card :is(button:not(.evidence-mark), .amount-line input)').all()) {
      if (!(await each.isVisible())) continue;
      const box = await each.boundingBox();
      const name = await each.evaluate((e) => e.getAttribute('aria-label') ?? e.textContent);
      expect(Math.min(box?.width ?? 0, box?.height ?? 0), name).toBeGreaterThanOrEqual(44);
      expect((box?.x ?? 0) + (box?.width ?? 0), name).toBeLessThanOrEqual(360 - 32);
    }
  };
  await isLargeAndInside();
  const star = await button(page, `Favourite ${labelMilk.name}`).boundingBox();
  expect(Math.min(star?.width ?? 0, star?.height ?? 0)).toBeGreaterThanOrEqual(44);
  expect((star?.x ?? 0) + (star?.width ?? 0)).toBeLessThanOrEqual(360);
  await page.getByLabel(/^Amount/).fill('1250,5');
  await isLargeAndInside();
  await noHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/amount-narrow.png', fullPage: true });
});

test('Amount: the day after this follows the number and nothing moves; the star is saved at once and keeps the number', async ({ page }) => {
  await openWithRecords(page);
  await putRecords(page, { foods: [{ ...labelMilk, favourite: false }] });
  await page.setViewportSize({ width: 360, height: 780 });
  // A past day has targets too; its food is what is typed here and a lunch, so that the numbers are long.
  await putRecords(page, { foodEntries: [{ ...milkEntry, id: 'lunch-29', date: '2026-12-29', nutrients: { ...milkEntry.nutrients, kcal: 1100, proteinG: null } }, { ...milkEntry, id: 'dinner-29', date: '2026-12-29' }] });
  await page.goto(`/#/food/amount/${labelMilk.id}/dinner?day=2026-12-29`);
  await page.reload();
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  const amount = page.getByLabel(/^Amount/);
  const after = page.getByRole('region', { name: 'The day after this' });
  const places = () => page.locator('form .card').evaluateAll((all) => all.map((card) => [card.getBoundingClientRect().top + scrollY, card.getBoundingClientRect().height]));
  await expect(after.locator('.target-bar')).toHaveCount(2);
  await button(page, /^1 hrnek/).tap();
  await expect(amount).toHaveValue('250');
  const before = await places();
  for (const [ml, kcal] of [['', '1,218'], ['5', '1,220'], ['500', '1,453'], ['5000', '3,568']] as const) {
    await amount.fill(ml);
    await expect(after.getByRole('listitem').first()).toContainText(`Energy ${kcal} of `);
    await expect(after.getByRole('listitem').last()).toContainText('≥ ');
    expect(await places(), ml).toEqual(before);
  }
  await noHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/amount-day-after.png', fullPage: true });

  const star = button(page, `Favourite ${labelMilk.name}`);
  await star.tap();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await expect(amount).toHaveValue('5000');
  expect(await places()).toEqual(before);
  await page.getByRole('link', { name: 'Back to Add food' }).tap();
  await button(page, 'Favourites').tap();
  await expect(page.getByRole('region', { name: 'Favourites' }).getByRole('link', { name: /Mléko polotučné/ })).toBeVisible();
});

test('shows the alcohol and the caffeine of the day, and what a day under 500 kcal does', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T20:00:00'));
  await page.goto('/#/food?day=2026-12-19');
  const totals = page.getByRole('region', { name: 'Totals' });
  const log = async (search: string, result: RegExp, serving: RegExp) => {
    await addTo(page, 'Snacks').tap();
    await page.getByRole('searchbox', { name: 'Search foods' }).fill(search);
    await page.getByRole('region', { name: 'Results' }).getByRole('link', { name: result }).tap();
    await button(page, serving).tap();
    await button(page, 'Log').tap();
    await expect(totals).toBeVisible();
  };
  await log('filter coffee', /Káva filtrovaná/, /^1 hrnek/);
  await expect(totals).toContainText('Caffeine 90 mg · assumed · from Káva filtrovaná');
  await expect(totals).not.toContainText('Alcohol');
  await log('beer 12', /Pivo 12°/, /^1 velké/);
  await expect(totals).toContainText('Alcohol 19 g · assumed · from Pivo 12° (světlý ležák)');
  await expect(totals).toContainText('Caffeine ≥ 90 mg · assumed · from Káva filtrovaná. Not known for 1 entry in ml: Pivo 12° (světlý ležák)');
  await expect(totals).not.toContainText('400 mg');
  await button(page, 'About Food').tap();
  const about = page.getByRole('dialog', { name: 'Food' });
  await expect(about).toContainText('EFSA has no safety concern about up to 400 mg of caffeine a day, from all sources');
  await about.getByRole('button', { name: 'Close' }).tap();
  await expect(page.getByRole('status')).toHaveText('Under 500 kcal logged: counts for TDEE only if marked complete');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: 'test-results/food-alcohol.png', fullPage: true });
  await button(page, 'Complete').tap();
  await expect(page.getByRole('status')).toHaveText('Counts for TDEE');
});

test('has every meal with its + and the way to the Food library and to the copy, also on a narrow phone with a wide font', async ({ page }) => {
  await openWithRecords(page);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  await page.goto('/#/food?day=2026-12-29');
  await expect(page.getByRole('region', { name: 'Dinner' })).toContainText('nothing yet');
  await expect(page.getByRole('region', { name: 'Day status' })).toContainText('kcal in the day log count for TDEE');
  await expect(page.getByRole('group', { name: 'Mark of the day' })).toHaveCount(0);
  await noHorizontalOverflow(page);
  // The header stays on one line beside the button Today.
  const foods = page.getByRole('link', { name: 'Food library', exact: true });
  const [today, library, more] = await Promise.all([button(page, 'Today').boundingBox(), foods.boundingBox(), button(page, 'More').boundingBox()]);
  if (today === null || library === null || more === null) throw new Error('Not on the screen');
  expect(today.x + today.width).toBeLessThanOrEqual(library.x);
  for (const box of [library, more]) expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  expect(more.x + more.width).toBeLessThanOrEqual(360);
  // Both signs are equally large and stand at the same height.
  const signs = await page.locator('.tab-actions .icon').evaluateAll((all) => all.map((sign) => sign.getBoundingClientRect()).map((box) => [box.y, box.height]));
  expect(signs[0]).toEqual(signs[1]);

  await foods.tap();
  await expect(page.getByRole('heading', { name: 'Food library', level: 2 })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the day' }).tap();
  await button(page, 'More').tap();
  await page.getByRole('dialog', { name: 'More' }).getByRole('link', { name: 'Copy from another day' }).tap();
  await expect(page.getByRole('heading', { name: 'Copy to 29.12.2026' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the lead card says eaten or left with the same bars; the thin line stands below the clock once the large number is gone', async ({ page }) => {
  await openWithRecords(page);
  // A real meal instead of the kcal of the day log.
  await putRecords(page, { foodEntries: [{ ...milkEntry, id: 'big-lunch', date: TODAY, nutrients: { ...milkEntry.nutrients, kcal: 900, proteinG: 60 } }] });
  await page.setViewportSize({ width: 360, height: 780 });
  // The clock of an iPhone; Chromium has none.
  const phone = await page.context().newCDPSession(page);
  await phone.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59 } });
  await page.goto('/#/food?day=today');
  await page.reload();
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  const totals = page.getByRole('region', { name: 'Totals' });
  const headline = totals.locator('.headline');
  await expect(headline).toHaveText(/^1,\d{3} kcal eaten$/);
  const bars = () => totals.locator('.target-bar').evaluateAll((all) => all.map((bar) => [bar.getBoundingClientRect().width, bar.innerHTML]));
  const drawn = await bars();
  expect(drawn).toHaveLength(5);
  await button(page, 'Left').tap();
  await expect(headline).toHaveText(/^\s*[\d,]+ kcal left$/);
  expect(await bars()).toEqual(drawn);
  await noHorizontalOverflow(page);
  await page.reload();
  await expect(headline).toHaveText(/^\s*[\d,]+ kcal left$/);

  const thin = page.locator('.thin-totals');
  await expect(thin).toBeHidden();
  const end = await headline.evaluate((e) => e.getBoundingClientRect().bottom + scrollY);
  const scrollTo = (y: number) =>
    page.evaluate((top) => {
      window.scrollTo(0, top);
    }, y);
  // Still a little of the number below the clock, then none.
  await scrollTo(end - 59 - 10);
  await expect(thin).toBeHidden();
  await scrollTo(end - 59 + 4);
  await expect(thin).toBeVisible();
  await expect(thin).toHaveText(/^1,\d{3} of [\d,]+ kcal · ≥ \d+ g protein$|^1,\d{3} of [\d,]+ kcal · \d+ g protein$/);
  expect((await thin.boundingBox())?.y).toBe(59);
  expect((await thin.boundingBox())?.height).toBeLessThanOrEqual(30);
  await page.screenshot({ path: 'test-results/food-thin-line.png' });
  // A button half under it still takes the tap.
  const add = addTo(page, 'Breakfast');
  await scrollTo((await add.evaluate((e) => e.getBoundingClientRect().top + scrollY)) - 59 - 5);
  const box = await add.boundingBox();
  await page.touchscreen.tap((box?.x ?? 0) + 22, 59 + 12);
  await expect(page).toHaveURL(/#\/food\/add\/breakfast/);

  // A past day shows what was eaten, and today keeps the choice.
  await page.goto('/#/food?day=2026-12-29');
  await expect(headline).toHaveText(/kcal eaten$/);
  await expect(button(page, 'Left')).toHaveCount(0);
  await expect(totals).toContainText('From the day log; no food is logged.');
  await page.goto('/#/food?day=today');
  await expect(headline).toHaveText(/kcal left$/);
});

test('the week above shows the kcal of each day in the same space, also on a narrow phone with a wide font', async ({ page }) => {
  await openWithRecords(page);
  const kcal = (id: string, date: string, value: number, nutrients = {}) => ({ ...milkEntry, id, date, nutrients: { ...milkEntry.nutrients, kcal: value, ...nutrients } });
  await putRecords(page, {
    foodEntries: [kcal('full', '2026-12-28', 2140, { proteinG: 150, carbsG: 210, fatG: 65, fibreG: 30 }), kcal('part', '2026-12-29', 1240, { alcoholG: 20 })],
    foodDays: [{ date: '2026-12-29', status: 'incomplete', schemaVersion: 1 }],
  });
  const day = (date: string) => page.locator(`[data-day="${date}"]`);
  const check = async () => {
    await expect(day('2026-12-28')).toHaveAccessibleName(/^Monday 28.12.2026, 2,140 kcal, target [\d,]+: protein 600, carbs 840, fat 585, fibre 60, not explained 55 kcal$/);
    await expect(day('2026-12-29')).toHaveAccessibleName(/^Tuesday 29.12.2026, at least 1,240 kcal, does not count for the TDEE, target .* of it about 140 from alcohol$/);
    // The bars stand on one line in a space of one height, and no number leaves its day.
    const days = await page.locator('[data-day]').evaluateAll((all) =>
      all.map((button) => {
        const bar = button.querySelector('.week-bar')?.getBoundingClientRect();
        const number = document.createRange();
        number.selectNodeContents(button.querySelector('.week-kcal') ?? button);
        const box = button.getBoundingClientRect();
        const text = number.getBoundingClientRect();
        return { bar: [bar?.bottom, bar?.height], isInside: text.width === 0 || (text.left >= box.left - 0.5 && text.right <= box.right + 0.5) };
      }),
    );
    expect(new Set(days.map((d) => d.bar.join())).size).toBe(1);
    expect(days.map((d) => d.isInside)).not.toContain(false);
    await noHorizontalOverflow(page);
  };
  await page.goto('/#/food?day=today');
  await page.reload();
  await check();
  await page.screenshot({ path: 'test-results/food-week.png' });

  await page.setViewportSize({ width: 360, height: 780 });
  await page.addStyleTag({ content: 'body { font-family: "DejaVu Sans", Verdana, sans-serif; }' });
  await check();
  await page.screenshot({ path: 'test-results/food-week-narrow.png' });

  // The large number says the same, and Today keeps its pyramids.
  await day('2026-12-29').tap();
  await expect(page.locator('.headline')).toHaveText('≥ 1,240 kcal eaten');
  await page.getByRole('navigation', { name: 'Tabs' }).getByRole('link', { name: 'Today' }).tap();
  await expect(day('2026-12-29')).toHaveAccessibleName(/^Tuesday 29.12.2026, logged: food/);
  await expect(page.locator('.headline').first()).toHaveText(/^≥ 1,240 of [\d,]+ kcal$/);
});

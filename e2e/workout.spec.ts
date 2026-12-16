import { expect, test, type Page } from '@playwright/test';

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function logSet(page: Page, exercise: string, set: number) {
  await page.getByRole('button', { name: `Log set ${String(set)}, ${exercise}`, exact: true }).click();
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`logs a 3-exercise workout offline, survives a reload, and finishes (${colorScheme})`, async ({ page, context }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/#/train');
    // Wait for the service worker, then reload once so it controls the page.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect(page.getByRole('button', { name: 'Empty workout' })).toBeVisible();
    await context.setOffline(true);

    await page.getByRole('button', { name: 'Empty workout' }).click();
    for (const name of ['Barbell bench press', 'Barbell row', 'Assisted pull-up']) {
      await page.getByRole('searchbox', { name: 'Find exercise' }).fill(name);
      await page.getByRole('button', { name: `Add ${name}`, exact: true }).click();
    }
    // Bench: 2 sets of 60 kg × 8 typed with the keypad and steppers.
    await page.getByRole('button', { name: /^Load 0 kg, set 1, Barbell bench press/ }).click();
    await page.getByRole('textbox', { name: 'Load in kg, set 1, Barbell bench press' }).fill('60');
    await page.getByRole('button', { name: 'OK' }).click();
    for (let i = 0; i < 8; i += 1) await page.getByRole('button', { name: 'Reps up, set 1, Barbell bench press' }).click();
    await page.getByRole('button', { name: 'RIR 2, set 1, Barbell bench press' }).click();
    await logSet(page, 'Barbell bench press', 1);
    await expect(page.getByRole('timer', { name: 'Rest timer' })).toContainText('Rest 2:00');
    await page.getByRole('button', { name: 'Add set, Barbell bench press' }).click();
    await logSet(page, 'Barbell bench press', 2);

    // Reload mid-workout, offline: nothing saved is lost (a save takes a few ms after the tap).
    await expect(page.getByRole('region', { name: 'Workout' })).toHaveAttribute('aria-busy', 'false');
    await page.reload();
    await expect(page.getByRole('button', { name: 'Undo set 2, Barbell bench press' })).toBeVisible();
    await expect(page.getByRole('timer', { name: 'Rest timer' })).toBeVisible();

    // Superset the row and the pull-up, then log one round.
    await page.getByRole('button', { name: 'Superset Barbell row with next' }).click();
    for (let i = 0; i < 10; i += 1) await page.getByRole('button', { name: 'Reps up, set 1, Barbell row' }).click();
    await page.getByRole('button', { name: 'Load up, set 1, Barbell row' }).click();
    await logSet(page, 'Barbell row', 1);
    for (let i = 0; i < 6; i += 1) await page.getByRole('button', { name: 'Reps up, set 1, Assisted pull-up' }).click();
    await logSet(page, 'Assisted pull-up', 1);

    await noHorizontalOverflow(page);
    await page.screenshot({ path: `test-results/logger-${colorScheme}.png`, fullPage: true });

    await page.getByRole('button', { name: 'Finish workout' }).click();
    await expect(page.getByRole('region', { name: 'Workout finished' })).toContainText('3 exercises · 4 sets');
    await page.getByRole('link', { name: 'View workout' }).click();
    await expect(page.getByText('60 kg').first()).toBeVisible();
    await noHorizontalOverflow(page);

    await page.goto('/#/train/volume');
    await expect(page.getByRole('region', { name: 'Weekly volume' })).toBeVisible();
    await context.setOffline(false);
  });
}

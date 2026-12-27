import { expect, test, type Page } from '@playwright/test';
import { createUser, ensurePocketBase, PB_VERSION, startPocketBase, type RunningPocketBase } from '../server/test/pocketbase.ts';

// M3s plan §8: sign in against the pinned PocketBase (server/pb_migrations),
// log a day offline, go online, sync; a second browser context sees it.
// Downloads PocketBase on first use (server/test/pocketbase.ts).

const EMAIL = 'kuba@example.com';
const PASSWORD = 'correct horse battery';
let pb: RunningPocketBase | undefined;

test.beforeAll(async () => {
  try {
    await ensurePocketBase();
  } catch (error) {
    test.skip(true, `PocketBase ${PB_VERSION} not available (download blocked?): ${String(error)}`);
  }
  pb = await startPocketBase({ origins: 'http://localhost:4173', settings: { batch: { enabled: true, maxRequests: 50 } } });
  await createUser(pb, EMAIL, PASSWORD);
});

test.afterAll(async () => {
  await pb?.stop();
});

async function signIn(page: Page) {
  if (pb === undefined) throw new Error('PocketBase did not start');
  await page.goto('/#/settings/sync');
  await page.getByLabel('Server address').fill(pb.url);
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText(/^Synced:/)).toBeVisible();
  await page.goto('/#/today');
  await expect(page.getByRole('button', { name: /^synced / })).toBeVisible();
}

test('a day logged offline reaches a second device after sync', async ({ page, context, browser }) => {
  await signIn(page);

  await context.setOffline(true);
  await page.goto('/#/today');
  await page.getByRole('textbox', { name: 'Weight' }).fill('80.4');
  await page.getByRole('button', { name: 'Save weight' }).click();
  await expect(page.getByRole('button', { name: 'Weigh-in 80.4 kg' })).toBeVisible();
  // The sync 5 s after the write fails offline; the change stays queued.
  await expect(page.getByRole('button', { name: 'server not reached · 1 change waiting' })).toBeVisible({ timeout: 15_000 });

  // Back online it syncs by itself, well before the 15 minutes (M3d demo note, check 5).
  await context.setOffline(false);
  await expect(page.getByRole('button', { name: /^synced / })).toBeVisible();
  await page.goto('/#/settings/sync');
  await expect(page.getByText('Changes waiting to be sent: 0')).toBeVisible();
  await page.getByRole('button', { name: 'Sync now' }).click();
  await expect(page.getByText('Synced: received 0 changes, sent 0 changes.')).toBeVisible();

  const second = await browser.newContext();
  const other = await second.newPage();
  await signIn(other);
  await other.goto('/#/today');
  await expect(other.getByRole('button', { name: 'Weigh-in 80.4 kg' })).toBeVisible();
  await second.close();
});

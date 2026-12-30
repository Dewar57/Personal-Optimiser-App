// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSync } from '../../app/sync.ts';
import { SyncLine } from '../../app/SyncLine.tsx';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { restoreBackup } from '../../storage/backup.ts';
import { recordId } from '../../storage/sync/api.ts';
import { MADE_UP_TEXT, OFFLINE_TEXT, SIGN_IN_AGAIN_TEXT } from '../../storage/sync/engine.ts';
import { freshDb } from '../../test/db.ts';
import { makeDemoYear } from '../../test/demoYear.ts';
import { FakePocketBase } from '../../test/fakePocketBase.ts';
import { SyncSection } from './SyncSection.tsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const day = (date: string): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: false,
  schemaVersion: 1,
});

async function setup(reload?: () => Promise<void>) {
  const db = freshDb();
  const pb = new FakePocketBase();
  const owner = pb.addUser('kuba@example.com', 'correct horse');
  const scheduler = createSync(db, { fetchFn: pb.fetch, sleep: () => Promise.resolve() });
  await createDayLogRepo(db).putMany([day('2026-12-18'), day('2026-12-19')]);
  const user = userEvent.setup();
  render(
    <>
      <SyncLine db={db} scheduler={scheduler} />
      <SyncSection db={db} scheduler={scheduler} fetchFn={pb.fetch} {...(reload && { reload })} />
    </>,
  );
  return { db, pb, owner, user };
}

async function signInAs(user: ReturnType<typeof userEvent.setup>, password: string) {
  await screen.findByRole('button', { name: 'Sign in' });
  await user.clear(screen.getByLabelText('Server address'));
  await user.type(screen.getByLabelText('Server address'), 'pi.example.ts.net');
  await user.clear(screen.getByLabelText('Email'));
  await user.type(screen.getByLabelText('Email'), 'kuba@example.com');
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('SyncSection', () => {
  it('signs in, runs the first sync and shows the state; the sync line follows', async () => {
    const { db, pb, user } = await setup();
    expect(screen.queryByText(/^synced|waiting$/)).toBeNull();
    await signInAs(user, 'correct horse');
    expect(await screen.findByText('Synced: received 0 changes, sent 2 changes.')).toBeTruthy();
    expect(screen.getByText('Signed in as kuba@example.com to https://pi.example.ts.net.')).toBeTruthy();
    expect(screen.getByText('Changes waiting to be sent: 0')).toBeTruthy();
    expect(screen.getByText('Conflicts to look at: 0')).toBeTruthy();
    expect(await screen.findByText(/Last sync: \d\d\.\d\d\.\d{4} \d\d:\d\d/)).toBeTruthy();
    expect(await screen.findByText('synced just now')).toBeTruthy();
    expect(pb.log).toContain('POST /api/batch');
    // The password is not kept anywhere.
    expect(JSON.stringify(await db.syncState.toArray())).not.toContain('correct horse');

    await createDayLogRepo(db).put(day('2026-12-20'));
    expect(await screen.findByText('1 change waiting')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Sync now' }));
    expect(await screen.findByText('Synced: received 0 changes, sent 1 change.')).toBeTruthy();
    expect(await screen.findByText('synced just now')).toBeTruthy();
  });

  it('a tap on the sync line syncs', async () => {
    const { db, pb, user } = await setup();
    await signInAs(user, 'correct horse');
    await screen.findByText(/^Synced:/);
    await createDayLogRepo(db).put(day('2026-12-20'));
    await user.click(await screen.findByRole('button', { name: '1 change waiting' }));
    expect(await screen.findByRole('button', { name: 'synced just now' })).toBeTruthy();
    await waitFor(() => {
      expect(pb.backup()).toHaveLength(3);
    });
  });

  it('after a server restore, "Send everything again" puts the records back', async () => {
    const { pb, user } = await setup();
    await signInAs(user, 'correct horse');
    await screen.findByText(/Synced:/);
    pb.restore([]);
    await user.click(screen.getByText('After restoring the server from a backup'));
    await user.click(screen.getByRole('button', { name: 'Send everything again' }));
    await waitFor(() => {
      expect(pb.backup()).toHaveLength(2);
    });
    expect(await screen.findByText('Synced: received 0 changes, sent 2 changes.')).toBeTruthy();
  });

  it('says as long as it is true that records need a newer app, and which change waits for it (y-2)', async () => {
    const reload = vi.fn(() => Promise.resolve());
    const { db, pb, owner, user } = await setup(reload);
    // Written by a newer app.
    const newer = { owner, updatedAt: Date.now(), deviceId: 'dev-b', deleted: false };
    pb.putRow({ ...newer, id: 'a'.repeat(15), tbl: 'climbs', key: 'c1', data: { id: 'c1' } });
    await signInAs(user, 'correct horse');
    expect(await screen.findByText('Synced only in part: received 0 changes, sent 2 changes. 1 record needs a newer app.')).toBeTruthy();
    expect(await screen.findByText('needs an update')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('1 record needs a newer app.');
    expect(screen.queryByText(/for the same reason/)).toBeNull();

    // It stays after another sync, which receives nothing new.
    // This one is newer than the change made here, so the server keeps it.
    pb.putRow({ ...newer, updatedAt: Date.now() + 86_400_000, id: await recordId(owner, 'dayLogs', '2026-12-19'), tbl: 'dayLogs', key: '2026-12-19', data: { ...day('2026-12-19'), steps: 1 } });
    await createDayLogRepo(db).put({ ...day('2026-12-19'), isTrainingDay: true });
    for (let i = 0; i < 2; i += 1) {
      await user.click(screen.getByRole('button', { name: 'Sync now' }));
      expect(await screen.findByText(/^Synced only in part: .* 2 records need a newer app\.$/)).toBeTruthy();
    }
    expect(screen.queryByText('synced just now')).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('2 records need a newer app.');
    expect(screen.getByText('1 change made here waits for the same reason.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('a wrong password says so and stores nothing', async () => {
    const { db, user } = await setup();
    await signInAs(user, 'wrong');
    expect(await screen.findByText('Wrong email or password')).toBeTruthy();
    const state = await db.syncState.get('sync');
    expect([state?.serverUrl, state?.userId, state?.token]).toEqual([null, null, null]);
  });

  it('offline: plain words, changes stay queued', async () => {
    const { pb, user } = await setup();
    await signInAs(user, 'correct horse');
    await screen.findByText(/Synced:/);
    pb.online = false;
    await user.click(screen.getByRole('button', { name: 'Sync now' }));
    expect(await screen.findByText(`Last error: ${OFFLINE_TEXT}`)).toBeTruthy();
    expect(await screen.findByText('server not reached')).toBeTruthy();
  });

  it('an expired sign-in asks for the password again, with the address and email kept', async () => {
    const { pb, user } = await setup();
    await signInAs(user, 'correct horse');
    await screen.findByText(/Synced:/);
    pb.expireTokens();
    await user.click(screen.getByRole('button', { name: 'Sync now' }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', SIGN_IN_AGAIN_TEXT);
    expect(screen.getByLabelText<HTMLInputElement>('Server address').value).toBe('https://pi.example.ts.net');
    expect(screen.getByLabelText<HTMLInputElement>('Email').value).toBe('kuba@example.com');
    expect((await screen.findByRole('link', { name: 'sign in again' })).getAttribute('href')).toBe('#/settings/sync');
    await user.type(screen.getByLabelText('Password'), 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/Synced:/)).toBeTruthy();
  });

  it('warns when the last successful sync is more than 7 days old; sign out keeps the data', async () => {
    const { db, user } = await setup();
    await signInAs(user, 'correct horse');
    await screen.findByText(/Synced:/);
    await db.syncState.update('sync', { lastSyncAt: Date.now() - 9 * 86_400_000 });
    expect(await screen.findByText(/No successful sync for more than 7 days/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByText('Signed out. The data stays on this device; sync is paused.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
    expect(await db.dayLogs.count()).toBe(2);
  });

  it('says why sync cannot be set up while the device holds made-up data (x-19)', async () => {
    const { db } = await setup();
    await restoreBackup(db, makeDemoYear(1, '2026-12-30'));
    expect(await screen.findByText(MADE_UP_TEXT)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull();
  });
});

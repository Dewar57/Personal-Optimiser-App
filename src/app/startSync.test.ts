// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { SyncScheduler } from '../storage/sync/scheduler.ts';
import { freshDb } from '../test/db.ts';
import { startSync } from './sync.ts';

it('syncs when the network, the focus or the app comes back, until stopped', () => {
  const timers = { setTimeout: () => 0, clearTimeout: () => undefined, setInterval: () => 0, clearInterval: () => undefined };
  const scheduler = new SyncScheduler({ run: () => new Promise(() => undefined), timers });
  const wake = vi.spyOn(scheduler, 'wake').mockImplementation(() => undefined);
  const stop = startSync(freshDb(), scheduler);
  window.dispatchEvent(new Event('online'));
  window.dispatchEvent(new Event('focus'));
  document.dispatchEvent(new Event('visibilitychange'));
  expect(wake).toHaveBeenCalledTimes(3);
  stop();
  window.dispatchEvent(new Event('online'));
  window.dispatchEvent(new Event('focus'));
  expect(wake).toHaveBeenCalledTimes(3);
});

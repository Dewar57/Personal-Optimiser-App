import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reloadApp, reloadOnMissingFile, UPDATE_WAIT_MS } from './reload.ts';

class FakeWorker extends EventTarget {
  state = 'installing';
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

/** A service worker container whose registration finds `installing` on update. */
const container = (installing: FakeWorker | null, update: () => Promise<unknown> = () => Promise.resolve()) =>
  ({ getRegistration: () => Promise.resolve({ update, installing, waiting: null }) }) as unknown as ServiceWorkerContainer;

describe('reloadApp', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reloads only once the new version is active', async () => {
    const worker = new FakeWorker();
    const reload = vi.fn();
    const done = reloadApp(container(worker), reload);
    await vi.advanceTimersByTimeAsync(100);
    worker.become('installed');
    await vi.advanceTimersByTimeAsync(100);
    expect(reload).not.toHaveBeenCalled();
    worker.become('activated');
    await done;
    expect(reload).toHaveBeenCalledOnce();
  });

  it('reloads anyway when there is no update, no service worker, no network, or the update takes too long', async () => {
    const offline = () => Promise.reject(new TypeError('Failed to fetch'));
    for (const c of [container(null), undefined, container(null, offline)]) {
      const reload = vi.fn();
      await reloadApp(c, reload);
      expect(reload).toHaveBeenCalledOnce();
    }
    const reload = vi.fn();
    const done = reloadApp(container(new FakeWorker()), reload);
    await vi.advanceTimersByTimeAsync(UPDATE_WAIT_MS);
    await done;
    expect(reload).toHaveBeenCalledOnce();
  });
});

describe('reloadOnMissingFile', () => {
  it('reloads when a file of the old version is gone, but not again and again', () => {
    const page = new EventTarget();
    const stored = new Map<string, string>();
    const storage = { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => stored.set(key, value) };
    const reload = vi.fn();
    let now = Date.UTC(2026, 11, 26);
    reloadOnMissingFile(page, storage, reload, () => now);
    page.dispatchEvent(new Event('vite:preloadError'));
    page.dispatchEvent(new Event('vite:preloadError'));
    expect(reload).toHaveBeenCalledTimes(1);
    now += 60_000;
    page.dispatchEvent(new Event('vite:preloadError'));
    expect(reload).toHaveBeenCalledTimes(2);
  });
});

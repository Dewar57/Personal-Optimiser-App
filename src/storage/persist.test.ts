import { describe, expect, it, vi } from 'vitest';
import { requestPersistentStorage } from './persist.ts';

const storage = (persisted: boolean, persist: boolean | Error) => ({
  persisted: vi.fn(() => Promise.resolve(persisted)),
  persist: vi.fn(() => (persist instanceof Error ? Promise.reject(persist) : Promise.resolve(persist))),
});

describe('requestPersistentStorage', () => {
  it('reports granted without asking again when already persisted', async () => {
    const s = storage(true, false);
    expect(await requestPersistentStorage(s)).toBe('granted');
    expect(s.persist).not.toHaveBeenCalled();
  });

  it('asks and reports the answer', async () => {
    expect(await requestPersistentStorage(storage(false, true))).toBe('granted');
    expect(await requestPersistentStorage(storage(false, false))).toBe('denied');
  });

  it('reports unsupported when the API is missing or fails', async () => {
    expect(await requestPersistentStorage(undefined)).toBe('unsupported');
    expect(await requestPersistentStorage(storage(false, new Error('blocked')))).toBe('unsupported');
  });
});

// D4: ask the browser not to evict our IndexedDB. iOS Safari may clear storage
// of sites not added to the home screen after 7 days without use.

export type PersistenceStatus = 'granted' | 'denied' | 'unsupported';

/** Older browsers lack the API, so both methods may be missing at runtime. */
type StorageLike = Partial<Pick<StorageManager, 'persist' | 'persisted'>>;

const defaultStorage = (): StorageLike | undefined =>
  typeof navigator === 'undefined' ? undefined : navigator.storage;

export async function requestPersistentStorage(
  storage: StorageLike | undefined = defaultStorage(),
): Promise<PersistenceStatus> {
  if (storage?.persist === undefined) return 'unsupported';
  try {
    if (typeof storage.persisted === 'function' && (await storage.persisted())) return 'granted';
    return (await storage.persist()) ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

let startup: Promise<PersistenceStatus> | undefined;

/** Requested once per app start; Settings → Backup shows the result. */
export function persistenceOnStart(): Promise<PersistenceStatus> {
  startup ??= requestPersistentStorage();
  return startup;
}

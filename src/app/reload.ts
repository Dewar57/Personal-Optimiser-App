// Loading the newest version of the app. "Reload" (roadmap `y-2`): a plain
// reload would first show the cached version once more: the service worker
// serves the page and only then looks for an update. So the update is fetched
// and installed first.

/** Reload anyway after this long: a slow or broken download must not block the button. */
export const UPDATE_WAIT_MS = 20_000;

/** Resolves once a new version is installed and active, or could not be. */
function installed(worker: ServiceWorker): Promise<void> {
  return new Promise((resolve) => {
    const check = () => {
      if (worker.state === 'activated' || worker.state === 'redundant') resolve();
    };
    worker.addEventListener('statechange', check);
    check();
  });
}

/** Fetches the newest version, if there is one and the network is there. */
async function update(container: ServiceWorkerContainer): Promise<void> {
  const registration = await container.getRegistration();
  if (registration === undefined) return;
  await registration.update();
  const worker = registration.installing ?? registration.waiting;
  if (worker !== null) await installed(worker);
}

/** Loads the newest version of the app; offline it loads the one already here. */
export async function reloadApp(
  container: ServiceWorkerContainer | undefined = (navigator as Partial<Navigator>).serviceWorker,
  reload: () => void = () => {
    window.location.reload();
  },
): Promise<void> {
  const timeout = new Promise<void>((resolve) => {
    setTimeout(resolve, UPDATE_WAIT_MS);
  });
  try {
    if (container !== undefined) await Promise.race([update(container), timeout]);
  } catch {
    // Offline, or the update failed: the reload shows what is here.
  }
  reload();
}

const MISSING_KEY = 'poe.reloadedForMissingFile';
/** A second reload this soon would not help either. */
const MISSING_AGAIN_MS = 60_000;

/**
 * The app updates itself while a page is open, and the update removes the old
 * version's files. That page then cannot load a tab it has not shown yet, and
 * would stay blank: load the new version instead. The address stays, and
 * leaving a tab drops its form anyway, so nothing typed is lost by it.
 */
export function reloadOnMissingFile(
  target: EventTarget = window,
  storage: Pick<Storage, 'getItem' | 'setItem'> = sessionStorage,
  reload: () => void = () => {
    window.location.reload();
  },
  nowMs: () => number = Date.now,
): void {
  target.addEventListener('vite:preloadError', () => {
    const last = Number(storage.getItem(MISSING_KEY) ?? 0);
    if (nowMs() - last < MISSING_AGAIN_MS) return;
    storage.setItem(MISSING_KEY, String(nowMs()));
    reload();
  });
}

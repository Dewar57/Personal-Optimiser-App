import { useEffect } from 'react';

/**
 * Keeps the screen on while mounted, with the Screen Wake Lock API where the
 * browser has it (M3c plan §3). No fallback hacks: elsewhere it does nothing.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return undefined;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (cancelled) void l.release();
          else lock = l;
        })
        .catch(() => {
          // Refused (battery saver, no user gesture yet): the screen may dim.
        });
    };
    request();
    // The browser drops the lock when the page is hidden; ask again on return.
    document.addEventListener('visibilitychange', request);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', request);
      if (lock !== null) void lock.release();
    };
  }, [active]);
}

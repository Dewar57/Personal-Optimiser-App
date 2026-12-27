import { useEffect, useSyncExternalStore } from 'react';

export const ROUTES = ['today', 'food', 'train', 'body', 'settings'] as const;
export type Route = (typeof ROUTES)[number];
export const DEFAULT_ROUTE: Route = 'today';

/** The places in the tab bar. Settings opens from Today; Sleep joins with the first night. */
export const TABS = ['today', 'food', 'train', 'body'] as const satisfies readonly Route[];
export type Tab = (typeof TABS)[number];
export const TAB_LABELS: Record<Tab, string> = { today: 'Today', food: 'Food', train: 'Train', body: 'Body' };

/**
 * Old addresses and where they lead now (design step 1, §3). Only the first
 * word changes; what follows it is kept.
 */
const MOVED: Readonly<Record<string, string>> = { log: 'today', energy: 'body', data: 'settings' };

/** The hash with an old address turned into the new one; any other hash as it is. */
export function presentHash(hash: string): string {
  return hash.replace(/^#\/?([^/?]+)/, (all, name: string) => {
    const to = Object.hasOwn(MOVED, name) ? MOVED[name] : undefined;
    return to === undefined ? all : `#/${to}`;
  });
}

/** The hash as path segments, without the day behind `?`: `#/train/exercise/x` → ['train', 'exercise', 'x']. */
export function segmentsFromHash(hash: string): string[] {
  return presentHash(hash)
    .replace(/^#\/?/, '')
    .replace(/\?.*$/, '')
    .split('/')
    .filter((s) => s !== '')
    .map((s) => decodeURIComponent(s));
}

/** `#/body` → 'body'; `#/train/library` → 'train'; anything unknown → the default route. */
export function routeFromHash(hash: string): Route {
  const name = segmentsFromHash(hash)[0] ?? '';
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : DEFAULT_ROUTE;
}

export function hrefFor(route: Route): string {
  return `#/${route}`;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
  };
}

/** Sub-path below the current tab: `#/train/exercise/x` → 'exercise/x'. */
export function useHashSubPath(): string {
  return useSyncExternalStore(
    subscribe,
    () => segmentsFromHash(window.location.hash).slice(1).join('/'),
    () => '',
  );
}

/** Replaces an old address by the new one, so that Back does not return to it. */
export function useReplaceOldAddress(): void {
  useEffect(() => {
    const replace = () => {
      const { hash } = window.location;
      const present = presentHash(hash);
      if (present !== hash) navigateReplacing(present);
    };
    replace();
    return subscribe(replace);
  }, []);
}

/** Current tab, from the URL hash. No router dependency. */
export function useHashRoute(): Route {
  return useSyncExternalStore(
    subscribe,
    () => routeFromHash(window.location.hash),
    () => DEFAULT_ROUTE,
  );
}

/** Set on an address once it was shown, so that Back can be told from a new page. */
const SHOWN = 'poe.shown';

/** A new page starts at the top; on the way back the browser keeps its own place. */
export function useScrollToTop(): void {
  useEffect(() => {
    const onChange = () => {
      const state: unknown = window.history.state;
      if (state === SHOWN) return;
      window.history.replaceState(SHOWN, '');
      window.scrollTo(0, 0);
    };
    window.history.replaceState(SHOWN, '');
    return subscribe(onChange);
  }, []);
}

/** Goes to a hash route, e.g. '#/train/workout'. */
export function navigate(hash: string): void {
  window.location.hash = hash;
}

/** Goes to a hash route in place of the current one, so Back does not return to a form that was just saved. */
export function navigateReplacing(hash: string): void {
  window.location.replace(hash);
}

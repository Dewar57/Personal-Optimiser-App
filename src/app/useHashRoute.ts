import { useSyncExternalStore } from 'react';

export const ROUTES = ['log', 'food', 'train', 'energy', 'settings', 'data'] as const;
export type Route = (typeof ROUTES)[number];
export const DEFAULT_ROUTE: Route = 'log';

/** The hash as path segments: `#/train/exercise/x` → ['train', 'exercise', 'x']. */
export function segmentsFromHash(hash: string): string[] {
  return hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter((s) => s !== '')
    .map((s) => decodeURIComponent(s));
}

/** `#/energy` → 'energy'; `#/train/library` → 'train'; anything unknown → the default route. */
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

/** Current tab, from the URL hash. No router dependency. */
export function useHashRoute(): Route {
  return useSyncExternalStore(
    subscribe,
    () => routeFromHash(window.location.hash),
    () => DEFAULT_ROUTE,
  );
}

/** Goes to a hash route, e.g. '#/train/workout'. */
export function navigate(hash: string): void {
  window.location.hash = hash;
}

/** Goes to a hash route in place of the current one, so Back does not return to a form that was just saved. */
export function navigateReplacing(hash: string): void {
  window.location.replace(hash);
}

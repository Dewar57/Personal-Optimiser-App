import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { IsoDateSchema } from '../storage/schema/primitives.ts';
import { routeFromHash, segmentsFromHash } from './useHashRoute.ts';

// The one day of Today and Food (design step 1, §5): `#/today?day=2026-12-24`, `#/food?day=today`.

/** The current day is kept as this word, not as a date, so that the app moves on after midnight. */
const TODAY = 'today';

/** The day that is set, for an address that names none: `today` or an ISO day. */
let held = TODAY;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener('hashchange', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('hashchange', onChange);
  };
}

/** Today and Food, with the pages below them; Body and Train have no day. */
const hasDay = (hash: string): boolean => ['today', 'food'].includes(routeFromHash(hash));

/** The day an address names, as it is written there; null: none. */
export function dayInHash(hash: string): string | null {
  const query = hash.indexOf('?');
  return query < 0 || !hasDay(hash) ? null : new URLSearchParams(hash.slice(query + 1)).get('day');
}

/** The address with its day; any other address as it is. An empty or unknown one is Today. */
export function hashWithDay(hash: string, day: string): string {
  if (!hasDay(hash)) return hash;
  const isKnown = segmentsFromHash(hash)[0] === routeFromHash(hash);
  const path = isKnown ? hash.replace(/\?.*$/, '') : '#/today';
  return `${path}?day=${day}`;
}

/** A real day before today. */
export const isPastDay = (day: string, today: string): boolean => IsoDateSchema.safeParse(day).success && day < today;

/** A past day as it is; the current, an impossible or a future one is `today`. */
export const pastDayOrToday = (day: string, today: string): string => (isPastDay(day, today) ? day : TODAY);

/** Holds the day and writes it into the address, in place of the one there: Back never steps through days. */
function setDay(day: string): void {
  held = day;
  const { hash } = window.location;
  const next = hashWithDay(hash, day);
  // Not `location.replace`: that is a new address for the page, which would then jump to its top.
  if (next !== hash) window.history.replaceState(window.history.state, '', next);
  for (const listener of listeners) listener();
}

const shownDay = (): string => dayInHash(window.location.hash) ?? held;

/** The address with the day it shows, also before that day is written into it. Changes with another day too, which fires no `hashchange`. */
export const useAddress = (): string => useSyncExternalStore(subscribe, () => hashWithDay(window.location.hash, shownDay()));

/** The day of Today and Food, and how to pick another one. */
export function useSharedDay(today: string): { date: string; pick: (date: string) => void } {
  const day = pastDayOrToday(useSyncExternalStore(subscribe, shownDay), today);
  // The day shown is the one the next address without a day keeps.
  useEffect(() => {
    held = day;
  }, [day]);
  const pick = useCallback(
    (date: string) => {
      setDay(pastDayOrToday(date, today));
    },
    [today],
  );
  return { date: day === TODAY ? today : day, pick };
}

/** Keeps the day of each address that names one, and writes it into those that do not. Once, in the app. */
export function useDayInAddress(today: string): void {
  useEffect(() => {
    const onChange = () => {
      const { hash } = window.location;
      if (!hasDay(hash)) return;
      setDay(pastDayOrToday(shownDay(), today));
    };
    onChange();
    window.addEventListener('hashchange', onChange);
    return () => {
      window.removeEventListener('hashchange', onChange);
    };
  }, [today]);
}

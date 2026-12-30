import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import type { IconName } from '../components/icons.tsx';

/** Kept on each device, not in the database (design step 1, §8). */
export const CARDS_KEY = 'poe.cards';

export interface CardInfo {
  id: string;
  title: string;
  /** An area icon has the colour of its area. */
  icon: { area: 'food' | 'train' | 'sleep' | 'body' } | { name: IconName };
  /** A line under the title on the page Edit cards. */
  detail?: string;
}

/**
 * Every card that can be moved and hidden; its place here is its standard place.
 * A new card is one more entry, and its content on its page.
 */
export const CARDS = {
  today: [
    { id: 'toLog', title: 'To log', icon: { name: 'check' }, detail: 'while something is open' },
    { id: 'food', title: 'Food', icon: { area: 'food' } },
    { id: 'train', title: 'Train', icon: { area: 'train' } },
    { id: 'body', title: 'Body', icon: { area: 'body' } },
    { id: 'supplements', title: 'Supplements', icon: { name: 'pill' }, detail: 'once the library has one' },
    { id: 'flags', title: 'Sick and travel', icon: { name: 'flag' } },
  ],
  body: [
    { id: 'weight', title: 'Weight', icon: { area: 'body' } },
    { id: 'goal', title: 'Goal', icon: { name: 'flag' } },
    { id: 'tape', title: 'Tape', icon: { name: 'tape' } },
    { id: 'tdee', title: 'Estimated TDEE', icon: { name: 'flame' } },
    { id: 'targets', title: "Today's targets", icon: { name: 'target' } },
    { id: 'intake', title: 'Intake and TDEE', icon: { name: 'chart' } },
    { id: 'weeks', title: 'Weekly summary', icon: { name: 'calendar' } },
    { id: 'quality', title: 'Data quality', icon: { name: 'info' } },
  ],
} as const satisfies Record<string, readonly CardInfo[]>;

export type CardPage = keyof typeof CARDS;
export type CardId<P extends CardPage> = (typeof CARDS)[P][number]['id'];

const layoutSchema = z.object({
  /** Every card, the hidden ones too, so that a card comes back where it was. */
  order: z.array(z.string()),
  hidden: z.array(z.string()),
});
export type CardLayout = z.infer<typeof layoutSchema>;

const layoutsSchema = z.object({ today: layoutSchema.optional(), body: layoutSchema.optional() });
type CardLayouts = z.infer<typeof layoutsSchema>;

/** The stored text as the layout of each page; a broken or missing one gives the standard order. */
export function parseCardLayouts(stored: string | null): CardLayouts {
  try {
    return layoutsSchema.parse(JSON.parse(stored ?? '{}'));
  } catch {
    return {};
  }
}

/**
 * The cards of the app in the stored order. A card the stored order does not know
 * stands behind the one before it in the standard order, switched on; a stored id
 * the app does not know is ignored.
 */
export function arrangeCards<C extends { id: string }>(cards: readonly C[], layout: CardLayout | undefined): (C & { isHidden: boolean })[] {
  const known = new Map(cards.map((card) => [card.id, card]));
  const arranged = [...new Set(layout?.order)].flatMap((id) => known.get(id) ?? []);
  cards.forEach((card, i) => {
    if (arranged.includes(card)) return;
    const before = cards[i - 1];
    arranged.splice(before === undefined ? 0 : arranged.indexOf(before) + 1, 0, card);
  });
  return arranged.map((card) => ({ ...card, isHidden: layout?.hidden.includes(card.id) ?? false }));
}

const layoutOf = (cards: readonly { id: string; isHidden: boolean }[]): CardLayout => ({
  order: cards.map((card) => card.id),
  hidden: cards.filter((card) => card.isHidden).map((card) => card.id),
});

/** Moves a card to a place among the cards that are shown, or among the hidden ones if it is hidden; the others keep their places. */
export function withCardAt(cards: readonly { id: string; isHidden: boolean }[], id: string, place: number): CardLayout {
  const moved = cards.find((card) => card.id === id);
  if (moved === undefined) return layoutOf(cards);
  const list = cards.filter((card) => card.isHidden === moved.isHidden && card !== moved);
  list.splice(Math.max(0, place), 0, moved);
  return layoutOf(cards.map((card) => (card.isHidden === moved.isHidden ? (list.shift() ?? card) : card)));
}

export const withCardHidden = (cards: readonly { id: string; isHidden: boolean }[], id: string, isHidden: boolean): CardLayout =>
  layoutOf(cards.map((card) => (card.id === id ? { ...card, isHidden } : card)));

let layouts: CardLayouts = {};
/** The stored text that `layouts` was read from. */
let readFrom: string | null = null;
const listeners = new Set<() => void>();

/** Read at once, so that the first paint has the order. The same object while nothing changes. */
function currentLayouts(): CardLayouts {
  try {
    const stored = localStorage.getItem(CARDS_KEY);
    if (stored !== readFrom) {
      layouts = parseCardLayouts(stored);
      readFrom = stored;
    }
  } catch {
    // Storage is blocked: what was chosen since the start stays.
  }
  return layouts;
}

/** Shows a new layout of a page at once and keeps it on this device; `undefined` is the standard order. */
export function changeCards(page: CardPage, layout: CardLayout | undefined): void {
  const next: CardLayouts = { ...currentLayouts(), [page]: layout };
  try {
    const text = JSON.stringify(next);
    localStorage.setItem(CARDS_KEY, text);
    readFrom = text;
  } catch {
    // Storage is blocked or full: the layout stays until the app is closed.
  }
  layouts = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab of the app changed it.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** The cards of a page in the order of this device, the hidden ones included. */
export function useCards<P extends CardPage>(page: P): ((typeof CARDS)[P][number] & { isHidden: boolean })[] {
  const layout = useSyncExternalStore(subscribe, currentLayouts)[page];
  return arrangeCards<(typeof CARDS)[P][number]>(CARDS[page], layout);
}

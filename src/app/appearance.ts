import { useSyncExternalStore } from 'react';
import { z } from 'zod';

/** Kept on each device, not in the database (design step 1, §4). */
export const APPEARANCE_KEY = 'poe.appearance';

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** The seven colours; `themes.css` has their values for each background. */
export const COLOURS = ['blue', 'teal', 'green', 'amber', 'orange', 'pink', 'violet'] as const;
export type Colour = (typeof COLOURS)[number];

/** What has a colour of its own: the areas and the buttons. */
export const PARTS = ['food', 'train', 'sleep', 'body', 'button'] as const;
export type Part = (typeof PARTS)[number];

const colour = z.enum(COLOURS);
const coloursSchema = z
  .object({ food: colour, train: colour, sleep: colour, body: colour, button: colour })
  .refine((colours) => new Set(Object.values(colours)).size === PARTS.length, 'Each colour is used once');
export type Colours = z.infer<typeof coloursSchema>;

const appearanceSchema = z.object({
  mode: z.enum(['automatic', 'light', 'dark', 'red']),
  light: z.enum(['white', 'beige']),
  dark: z.enum(['grey', 'black']),
  /** Only in `automatic`. From `from` up to, not including, `to`; may cross midnight. */
  redHours: z.object({ on: z.boolean(), from: hhmm, to: hhmm }),
  set: z.enum(['standard', 'neon', 'warm', 'cool']),
  /** Own colours in place of those of the set; the set then only says whether they are neon. */
  own: coloursSchema.nullable(),
});

export type Appearance = z.infer<typeof appearanceSchema>;
export type Background = Appearance['light'] | Appearance['dark'] | 'red';

export const STANDARD_APPEARANCE: Appearance = {
  mode: 'automatic',
  light: 'white',
  dark: 'black',
  redHours: { on: false, from: '21:30', to: '07:00' },
  set: 'standard',
  own: null,
};

/** The colours of the ready sets, as in `themes.css`; a test compares the two. */
export const SET_COLOURS: Readonly<Record<Appearance['set'], Colours>> = {
  standard: { food: 'teal', train: 'orange', sleep: 'violet', body: 'pink', button: 'blue' },
  neon: { food: 'green', train: 'orange', sleep: 'violet', body: 'pink', button: 'amber' },
  warm: { food: 'amber', train: 'orange', sleep: 'pink', body: 'violet', button: 'blue' },
  cool: { food: 'green', train: 'blue', sleep: 'violet', body: 'teal', button: 'orange' },
};

export const coloursOf = ({ set, own }: Appearance): Colours => own ?? SET_COLOURS[set];

/** Gives a part a colour. The part that had it takes the old one, so all five stay different. */
export function withColour(appearance: Appearance, part: Part, picked: Colour): Appearance {
  const before = coloursOf(appearance);
  const own = { ...before };
  for (const other of PARTS) if (before[other] === picked) own[other] = before[part];
  own[part] = picked;
  const ofSet = SET_COLOURS[appearance.set];
  return { ...appearance, own: PARTS.every((p) => own[p] === ofSet[p]) ? null : own };
}

/** The stored text as an appearance; a broken or missing one gives the standard look. */
export function parseAppearance(stored: string | null): Appearance {
  try {
    return appearanceSchema.parse(JSON.parse(stored ?? 'null'));
  } catch {
    return STANDARD_APPEARANCE;
  }
}

function isWithin(time: string, from: string, to: string): boolean {
  return from <= to ? from <= time && time < to : from <= time || time < to;
}

/**
 * Which background is shown. The script in `index.html` does the same before the first
 * paint; `appearance.test.ts` runs both on the same cases.
 */
export function shownBackground(appearance: Appearance, now: { phoneDark: boolean; time: string }): Background {
  const { mode, light, dark, redHours } = appearance;
  if (mode === 'red') return 'red';
  if (mode === 'light') return light;
  if (mode === 'dark') return dark;
  if (redHours.on && isWithin(now.time, redHours.from, redHours.to)) return 'red';
  return now.phoneDark ? dark : light;
}

/** The names that own colours set on <html>, over those of the set; the script in `index.html` does the same. */
export function ownColourNames(own: Colours | null): Record<string, string> {
  if (own === null) return {};
  return {
    '--food': `var(--${own.food})`,
    '--train': `var(--${own.train})`,
    '--sleep': `var(--${own.sleep})`,
    '--body': `var(--${own.body})`,
    '--accent': `var(--${own.button})`,
    '--button': `var(--${own.button}-fill)`,
  };
}
const OWN_NAMES = Object.keys(ownColourNames(SET_COLOURS.standard));

interface Look {
  appearance: Appearance;
  shown: Background;
}

function readStored(): Appearance {
  try {
    return parseAppearance(localStorage.getItem(APPEARANCE_KEY));
  } catch {
    return STANDARD_APPEARANCE; // Storage is blocked.
  }
}

// jsdom has no matchMedia.
const phoneMode = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null);

function lookNow(appearance: Appearance): Look {
  const now = new Date();
  const time = [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');
  return { appearance, shown: shownBackground(appearance, { phoneDark: phoneMode()?.matches ?? false, time }) };
}

let look: Look | null = null;
const listeners = new Set<() => void>();
const currentLook = (): Look => (look ??= lookNow(readStored()));

function show(appearance: Appearance): void {
  const before = look;
  const next = lookNow(appearance);
  const { dataset, style } = document.documentElement;
  dataset['background'] = next.shown;
  dataset['set'] = appearance.set;
  const names = ownColourNames(appearance.own);
  for (const name of OWN_NAMES) style.setProperty(name, names[name] ?? null);
  if (before?.appearance === appearance && before.shown === next.shown) return;
  look = next;
  for (const listener of listeners) listener();
}

/** Shows a new look at once and keeps it on this device. */
export function changeAppearance(change: Partial<Appearance>): void {
  const appearance = { ...currentLook().appearance, ...change };
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance));
  } catch {
    // Storage is blocked or full: the look stays until the app is closed.
  }
  show(appearance);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The chosen look, and the background that it gives right now. */
export const useAppearance = (): Look => useSyncExternalStore(subscribe, currentLook);

/** Follows the phone, the red hours and other tabs while the app is open; the first look is set by the script in `index.html`. */
export function followAppearance(): void {
  const update = () => {
    show(currentLook().appearance);
  };
  phoneMode()?.addEventListener('change', update);
  // The phone or the hour may have changed while the app was in the background.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') update();
  });
  window.addEventListener('storage', (e) => {
    // The key is null when everything was cleared.
    if (e.key === APPEARANCE_KEY || e.key === null) show(readStored());
  });
  const atNextMinute = () => {
    window.setTimeout(() => {
      update();
      atNextMinute();
    }, 60_000 - (Date.now() % 60_000));
  };
  atNextMinute();
}

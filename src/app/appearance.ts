import { z } from 'zod';

/** Kept on each device, not in the database (design step 1, §4). Nothing writes it before commit 8. */
export const APPEARANCE_KEY = 'poe.appearance';

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const appearanceSchema = z.object({
  mode: z.enum(['automatic', 'light', 'dark', 'red']),
  light: z.enum(['white', 'beige']),
  dark: z.enum(['grey', 'black']),
  /** Only in `automatic`. From `from` up to, not including, `to`; may cross midnight. */
  redHours: z.object({ on: z.boolean(), from: hhmm, to: hhmm }),
  set: z.enum(['standard', 'neon', 'warm', 'cool']),
});

export type Appearance = z.infer<typeof appearanceSchema>;
export type Background = Appearance['light'] | Appearance['dark'] | 'red';

export const STANDARD_APPEARANCE: Appearance = {
  mode: 'automatic',
  light: 'white',
  dark: 'black',
  redHours: { on: false, from: '21:30', to: '07:00' },
  set: 'standard',
};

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

function storedAppearance(): Appearance {
  try {
    return parseAppearance(localStorage.getItem(APPEARANCE_KEY));
  } catch {
    return STANDARD_APPEARANCE; // Storage is blocked.
  }
}

/** Follows the phone while the app is open; the first look is set by the script in `index.html`. */
export function followPhone(): void {
  const phoneDark = matchMedia('(prefers-color-scheme: dark)');
  const show = () => {
    const appearance = storedAppearance();
    const now = new Date();
    const time = [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');
    const { dataset } = document.documentElement;
    dataset['background'] = shownBackground(appearance, { phoneDark: phoneDark.matches, time });
    dataset['set'] = appearance.set;
  };
  phoneDark.addEventListener('change', show);
  // The phone may have changed while the app was in the background.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') show();
  });
}

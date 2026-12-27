import type { Appearance, Background, Colour } from './appearance.ts';

// How the parts of the look are called on the screen.

export const MODE_NAMES: Record<Appearance['mode'], string> = { automatic: 'Automatic', light: 'Light', dark: 'Dark', red: 'Red' };
export const BACKGROUND_NAMES: Record<Background, string> = { white: 'White', beige: 'Beige', grey: 'Grey', black: 'Black', red: 'Red' };
export const SET_NAMES: Record<Appearance['set'], string> = { standard: 'Standard', neon: 'Neon', warm: 'Warm', cool: 'Cool' };

const COLOUR_NAMES: Record<Colour, string> = {
  blue: 'Blue',
  teal: 'Teal',
  green: 'Green',
  amber: 'Amber',
  orange: 'Orange',
  pink: 'Pink',
  violet: 'Violet',
};

/** Neon has cyan and yellow in place of teal and amber, but only on grey and black. */
export function colourName(colour: Colour, set: Appearance['set'], shown: Background): string {
  if (set === 'neon' && (shown === 'grey' || shown === 'black')) {
    if (colour === 'teal') return 'Cyan';
    if (colour === 'amber') return 'Yellow';
  }
  return COLOUR_NAMES[colour];
}

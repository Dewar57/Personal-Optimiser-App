import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import {
  APPEARANCE_KEY,
  coloursOf,
  ownColourNames,
  parseAppearance,
  SET_COLOURS,
  shownBackground,
  STANDARD_APPEARANCE,
  withColour,
  type Appearance,
} from './appearance.ts';

const script = /<script>([\s\S]*?)<\/script>/.exec(readFileSync('index.html', 'utf8'))?.[1] ?? '';

/** What the script in the head of `index.html` sets on <html>. `stored: undefined` blocks the storage. */
function runScript(stored: string | null | undefined, now: { phoneDark: boolean; time: string }) {
  const dataset: Record<string, string> = {};
  const [hours, minutes] = now.time.split(':').map(Number);
  runInNewContext(script, {
    document: {
      documentElement: {
        dataset,
        style: {
          setProperty: (name: string, value: string) => {
            dataset[name] = value;
          },
        },
      },
    },
    localStorage: {
      getItem: (key: string) => {
        if (stored === undefined) throw new Error('blocked');
        return key === APPEARANCE_KEY ? stored : null;
      },
    },
    matchMedia: (query: string) => ({ matches: query === '(prefers-color-scheme: dark)' && now.phoneDark }),
    Date: class {
      getHours = () => hours;
      getMinutes = () => minutes;
    },
  });
  return dataset;
}

const day = { phoneDark: false, time: '12:00' };
const look = (change: Partial<Appearance>): Appearance => ({ ...STANDARD_APPEARANCE, light: 'beige', dark: 'grey', ...change });
const red = (from: string, to: string, on = true) => look({ redHours: { on, from, to } });

describe('shownBackground', () => {
  it.each([
    ['follows the phone, light', STANDARD_APPEARANCE, day, 'white'],
    ['follows the phone, dark', STANDARD_APPEARANCE, { ...day, phoneDark: true }, 'black'],
    ['has the red hours off until they are switched on', STANDARD_APPEARANCE, { phoneDark: true, time: '23:00' }, 'black'],
    ['takes the chosen light background', look({}), day, 'beige'],
    ['takes the chosen dark background', look({}), { ...day, phoneDark: true }, 'grey'],
    ['stays light on a dark phone', look({ mode: 'light' }), { ...day, phoneDark: true }, 'beige'],
    ['stays dark on a light phone', look({ mode: 'dark' }), day, 'grey'],
    ['is red by hand', look({ mode: 'red' }), day, 'red'],
    ['is not yet red a minute before', red('21:30', '07:00'), { ...day, time: '21:29' }, 'beige'],
    ['is red from the first minute', red('21:30', '07:00'), { ...day, time: '21:30' }, 'red'],
    ['is red after midnight', red('21:30', '07:00'), { ...day, time: '00:00' }, 'red'],
    ['is red until the last minute', red('21:30', '07:00'), { ...day, time: '06:59' }, 'red'],
    ['is no longer red at the end', red('21:30', '07:00'), { ...day, time: '07:00' }, 'beige'],
    ['has hours within one day', red('01:00', '05:00'), { ...day, time: '03:00' }, 'red'],
    ['is not red outside hours within one day', red('01:00', '05:00'), { ...day, time: '23:00' }, 'beige'],
    ['is never red with equal hours', red('07:00', '07:00'), { ...day, time: '07:00' }, 'beige'],
    ['keeps hours that are switched off', red('21:30', '07:00', false), { ...day, time: '23:00' }, 'beige'],
    ['uses the hours only in automatic', { ...red('21:30', '07:00'), mode: 'light' }, { ...day, time: '23:00' }, 'beige'],
  ] as const)('%s, and the script agrees', (_, appearance, now, expected) => {
    expect(shownBackground(appearance, now)).toBe(expected);
    expect(runScript(JSON.stringify(appearance), now)).toEqual({ background: expected, set: appearance.set });
  });
});

const OWN = { food: 'green', train: 'amber', sleep: 'blue', body: 'violet', button: 'teal' } as const;

describe('own colours', () => {
  it('are set by the script as the app sets them', () => {
    const names = ownColourNames(OWN);
    expect(names).toMatchObject({ '--food': 'var(--green)', '--accent': 'var(--teal)', '--button': 'var(--teal-fill)' });
    expect(runScript(JSON.stringify(look({ own: OWN })), day)).toEqual({ background: 'beige', set: 'standard', ...names });
    expect(ownColourNames(null)).toEqual({});
  });

  it('take a free colour and leave the others alone', () => {
    const next = withColour(STANDARD_APPEARANCE, 'food', 'green');
    expect(next.own).toEqual({ ...SET_COLOURS.standard, food: 'green' });
    expect(next.set).toBe('standard');
  });

  it('swap places when the colour is taken, by an area or by the buttons', () => {
    expect(coloursOf(withColour(STANDARD_APPEARANCE, 'food', 'orange'))).toEqual({ ...SET_COLOURS.standard, food: 'orange', train: 'teal' });
    expect(coloursOf(withColour(STANDARD_APPEARANCE, 'button', 'pink'))).toEqual({ ...SET_COLOURS.standard, button: 'pink', body: 'blue' });
  });

  it('change nothing when a part gets the colour it has, and are the set again when all are back', () => {
    expect(withColour(STANDARD_APPEARANCE, 'food', 'teal')).toEqual(STANDARD_APPEARANCE);
    const neon = look({ set: 'neon' });
    expect(withColour(withColour(neon, 'food', 'pink'), 'food', 'green')).toEqual(neon);
  });
});

describe('the stored appearance', () => {
  const beige = look({ mode: 'light', set: 'neon', own: OWN });

  it.each([
    ['nothing', null],
    ['no JSON', '{'],
    ['no object', '"light"'],
    ['a list', '[]'],
    ['an unknown mode', JSON.stringify({ ...beige, mode: 'toString' })],
    ['an unknown background', JSON.stringify({ ...beige, light: 'black' })],
    ['an unknown set', JSON.stringify({ ...beige, set: 'gold' })],
    ['no word about own colours', JSON.stringify({ ...beige, own: undefined })],
    ['own colours that are no object', JSON.stringify({ ...beige, own: 'blue' })],
    ['an own colour that is missing', JSON.stringify({ ...beige, own: { ...OWN, body: undefined } })],
    ['an unknown own colour', JSON.stringify({ ...beige, own: { ...OWN, body: 'gold' } })],
    ['an own colour used twice', JSON.stringify({ ...beige, own: { ...OWN, body: 'green' } })],
    ['a missing part', JSON.stringify({ ...beige, redHours: undefined })],
    ['an impossible time', JSON.stringify({ ...beige, redHours: { on: true, from: '24:00', to: '07:00' } })],
    ['a time as a number', JSON.stringify({ ...beige, redHours: { on: true, from: 2130, to: '07:00' } })],
    ['a switch that is no switch', JSON.stringify({ ...beige, redHours: { on: 1, from: '21:30', to: '07:00' } })],
  ])('gives the standard look for %s, in the app and in the script', (_, stored) => {
    expect(parseAppearance(stored)).toEqual(STANDARD_APPEARANCE);
    expect(runScript(stored, day)).toEqual({ background: 'white', set: 'standard' });
  });

  it('is read back as it was stored', () => {
    expect(parseAppearance(JSON.stringify(beige))).toEqual(beige);
    expect(runScript(JSON.stringify(beige), day)).toEqual({ background: 'beige', set: 'neon', ...ownColourNames(OWN) });
  });

  it('gives the standard look when the storage is blocked', () => {
    expect(runScript(undefined, day)).toEqual({ background: 'white', set: 'standard' });
  });
});

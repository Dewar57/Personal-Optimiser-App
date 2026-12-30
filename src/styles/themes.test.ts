import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLOURS, ownColourNames, SET_COLOURS } from '../app/appearance.ts';

const withoutComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
const themes = withoutComments(readFileSync('src/styles/themes.css', 'utf8'));

const BACKGROUNDS = ['white', 'beige', 'grey', 'black', 'red'] as const;
const SETS = ['standard', 'neon', 'warm', 'cool'] as const;
const AREAS = ['food', 'train', 'sleep', 'body'] as const;

/** The names of one theme with their values, as the browser works them out. */
function namesOf(background: string, set: string): (name: string) => string {
  const found = new Map<string, { value: string; weight: number }>();
  for (const [, selectors = '', body = ''] of themes.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    // The strongest selector of the rule that fits; more attributes are stronger.
    const weight = Math.max(
      ...selectors.split(',').map((selector) => {
        const parts = [...selector.matchAll(/\[data-(background|set)='(\w+)'\]/g)];
        return parts.every(([, key, value]) => value === (key === 'set' ? set : background)) ? parts.length : 0;
      }),
    );
    if (weight === 0) continue;
    for (const [, name = '', value = ''] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
      if (weight >= (found.get(name)?.weight ?? 0)) found.set(name, { value, weight });
    }
  }
  const valueOf = (name: string): string => {
    const value = found.get(name)?.value;
    if (value === undefined) throw new Error(`--${name} is missing in ${background}, ${set}`);
    const other = /^var\(--([\w-]+)\)$/.exec(value)?.[1];
    return other === undefined ? value : valueOf(other);
  };
  return valueOf;
}

function luminance(hex: string): number {
  if (!/^#[0-9a-f]{6}$/.test(hex)) throw new Error(`${hex} is no six-digit colour`);
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const part = parseInt(hex.slice(i, i + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.2 contrast ratio. */
function contrast(a: string, b: string): number {
  const [dark = 0, light = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

const THEMES = BACKGROUNDS.flatMap((background) => SETS.map((set) => ({ background, set })));

it('calculates contrast like WCAG', () => {
  expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5);
  expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
});

describe.each(THEMES)('$background, $set', ({ background, set }) => {
  const c = namesOf(background, set);
  const ratio = (a: string, b: string) => contrast(c(a), c(b));

  it('has readable text (4.5 : 1)', () => {
    for (const text of ['ink', 'ink-2', 'danger']) {
      for (const under of ['page', 'card', 'bar', 'quiet']) {
        // Errors never stand on a button.
        if (text === 'danger' && under === 'quiet') continue;
        expect(ratio(text, under), `${text} on ${under}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    // Any of the seven can be an area or the buttons (own colours).
    for (const text of [...COLOURS, ...AREAS, 'accent']) {
      for (const under of ['card', 'bar']) expect(ratio(text, under), `${text} on ${under}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('has readable labels on the frosted bar, whatever stands behind it', () => {
    // Solid in the red theme.
    const share = background === 'red' ? 1 : Number(/var\(--bar\) (\d+)%, transparent/.exec(readFileSync('src/styles/base.css', 'utf8'))?.[1]) / 100;
    const part = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
    const barOver = (behind: string) =>
      `#${[1, 3, 5].map((i) => Math.round(share * part(c('bar'), i) + (1 - share) * part(c(behind), i)).toString(16).padStart(2, '0')).join('')}`;
    for (const behind of ['page', 'card', ...COLOURS, ...COLOURS.map((colour) => `${colour}-fill`)]) {
      for (const label of ['ink', 'ink-2']) expect(contrast(c(label), barOver(behind)), `${label} over ${behind}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c('accent'), barOver(behind)), `accent over ${behind}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('has readable text on each of the seven button colours (4.5 : 1)', () => {
    for (const colour of COLOURS) {
      expect(ratio('on-button', `${colour}-fill`), colour).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio('on-done', 'done')).toBeGreaterThanOrEqual(4.5);
  });

  it('has visible lines, data, fields and buttons (3 : 1)', () => {
    for (const colour of COLOURS) {
      expect(ratio(colour, 'page'), `${colour} on page`).toBeGreaterThanOrEqual(3);
      expect(ratio(`${colour}-fill`, 'card'), `${colour}-fill on card`).toBeGreaterThanOrEqual(3);
    }
    for (const under of ['page', 'card']) expect(ratio('field', under), `field on ${under}`).toBeGreaterThanOrEqual(3);
    expect(ratio('done', 'card')).toBeGreaterThanOrEqual(3);
  });

  it('has visible bars of the macros on the page, the card and the empty bar (3 : 1)', () => {
    // Of carbs and fat the edge counts: yellow on white and the darker reds are too weak by themselves.
    for (const part of ['macro-protein', 'macro-carbs-edge', 'macro-fat-edge', 'macro-fibre', 'macro-rest']) {
      for (const under of ['page', 'card', 'track']) expect(ratio(part, under), `${part} on ${under}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives every area and the buttons their own colour', () => {
    const used = [...AREAS, 'accent'].map(c);
    expect(new Set(used).size).toBe(background === 'red' ? 1 : used.length);
  });
});

it('has the colours of the ready sets as the app knows them', () => {
  for (const set of SETS) {
    const c = namesOf('black', set);
    for (const [name, value] of Object.entries(ownColourNames(SET_COLOURS[set]))) {
      expect(c(name.slice(2)), `${name} in ${set}`).toBe(c(/^var\(--(.+)\)$/.exec(value)?.[1] ?? ''));
    }
  }
});

it('has no green and no blue light in the red theme', () => {
  const names = new Set([...themes.matchAll(/--([\w-]+):/g)].map(([, name = '']) => name));
  for (const set of SETS) {
    const c = namesOf('red', set);
    for (const name of names) expect(c(name), name).toMatch(/^#[0-9a-f]{2}0000$/);
  }
});

const NAMED =
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.replaceAll(
    ' ',
    '|',
  );
/** The value of a style, up to its comma; a word in a sentence for the user is no colour. */
const STYLE = /\b(?:\w*[cC]olor|background\w*|border\w*|outline\w*|fill|stroke|\w*[sS]hadow)\s*[:=]\s*[^,;>\n]*(?:\n\s*[?:][^,;>\n]*)*/g;

function rawColours(source: string): string[] {
  const code = withoutComments(source);
  const values = (code.match(STYLE) ?? []).flatMap((style) => style.match(new RegExp(`(?<![\\w-])(?:${NAMED})(?![\\w-])`, 'gi')) ?? []);
  return [...(code.match(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch|color)a?\(/gi) ?? []), ...values];
}

const filesIn = (folder: string, name: RegExp) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => name.test(file) && !file.includes('.test.'))
    .map((file) => `${folder}/${file}`);

describe('raw colours', () => {
  it('finds them, and leaves names, links and sentences alone', () => {
    expect(rawColours("style={{ color: 'crimson' }}")).toEqual(['crimson']);
    expect(rawColours("borderBottom: '1px solid Red',")).toEqual(['Red']);
    expect(rawColours("background: on\n  ? 'gold'\n  : 'var(--page)',")).toEqual(['gold']);
    expect(rawColours('<circle fill="white" />')).toEqual(['white']);
    expect(rawColours("'0 0 4px rgb(0 0 0 / 45%)'")).toEqual(['rgb(']);
    expect(rawColours("fill: '#FFF'")).toEqual(['#FFF']);
    expect(rawColours("color: 'var(--ink)' // was red\n<a href=\"#/food\">White rice, black tea</a>")).toEqual([]);
  });

  // The camera picture is black with a white frame in every theme.
  const files = [...filesIn('src/components', /\.tsx?$/), ...filesIn('src/app', /\.tsx?$/), 'src/App.tsx', 'src/styles/base.css'].filter(
    (file) => file !== 'src/components/food/scan/ScanCamera.tsx',
  );

  it.each(files)('has none in %s', (file) => {
    expect(rawColours(readFileSync(file, 'utf8'))).toEqual([]);
  });

  it('has the colours of the macros in bars only, never in text or on a button', () => {
    expect(files.filter((file) => readFileSync(file, 'utf8').includes('--macro-'))).toEqual(['src/components/food/DayBar.tsx', 'src/components/today/TargetBar.tsx']);
  });

  it('uses only names that exist', () => {
    const c = namesOf('white', 'standard');
    const used = files.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/var\(--([\w-]+)/g)].map(([, name = '']) => name));
    expect(used.length).toBeGreaterThan(30);
    // Set in base.css: `surface` is the page, or the card or dialog the content stands on; `tab-bar`, `undo-line` and `keypad` are heights.
    for (const name of new Set(used)) if (!['surface', 'tab-bar', 'undo-line', 'keypad'].includes(name)) expect(() => c(name)).not.toThrow();
  });
});

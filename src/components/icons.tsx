// The app's line icons, drawn for it on a 24 × 24 grid (design step 1, §8). They take the colour of the text.
const PATHS = {
  back: ['M15 5l-7 7 7 7'],
  chevron: ['M9 5l7 7-7 7'],
  down: ['M5 9l7 7 7-7'],
  up: ['M5 15l7-7 7 7'],
  /** What a finger drags: two lines. */
  handle: ['M4 9h16', 'M4 15h16'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  plus: ['M12 5v14', 'M5 12h14'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  /** What else a page can do: three dots. */
  more: ['M12 5a.6 .6 0 1 1 0 1.2 .6 .6 0 0 1 0-1.2z', 'M12 11.4a.6 .6 0 1 1 0 1.2 .6 .6 0 0 1 0-1.2z', 'M12 17.8a.6 .6 0 1 1 0 1.2 .6 .6 0 0 1 0-1.2z'],
  /** The library of foods: an open book, with a fork and a knife on its pages (`FINE`). */
  foodBook: ['M12 6C10 4.4 6.5 3.9 2 3.9v14.6c4.5 0 8 .5 10 2.1 2-1.6 5.5-2.1 10-2.1V3.9c-4.5 0-8 .5-10 2.1z', 'M12 6v14.6'],
  play: ['M8 5.5v13l10-6.5z'],
  flag: ['M6 21V4', 'M6 4.5h11l-2.5 4 2.5 4H6'],
  /** Today: a house. */
  today: ['M3.5 11.5L12 4l8.5 7.5', 'M6 9.5V20h4v-5.5h4V20h4V9.5'],
  /** Food: fork and knife. */
  food: ['M8 3v18', 'M5 3v5a3 3 0 0 0 6 0V3', 'M17 21V3c-2 1.5-3 4-3 7v3.5h3'],
  /** Train: a dumbbell. */
  train: ['M8 12h8', 'M8 7v10', 'M16 7v10', 'M4.5 9.5v5', 'M19.5 9.5v5', 'M2.5 12h2', 'M19.5 12h2'],
  /** Body: a bathroom scale. */
  body: ['M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M8 9.5a5.5 5.5 0 0 1 8 0L14 12h-4z'],
  /** Sleep, and the dark mode: a moon. */
  moon: ['M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z'],
  /** The light mode: a sun. */
  sun: ['M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z', 'M12 2.5v2', 'M12 19.5v2', 'M2.5 12h2', 'M19.5 12h2', 'M5.3 5.3l1.4 1.4', 'M17.3 17.3l1.4 1.4', 'M18.7 5.3l-1.4 1.4', 'M6.7 17.3l-1.4 1.4'],
  /** The red theme: an eye. */
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z'],
  /** Light, dark and red: a circle with a dark half. */
  theme: ['M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z', 'M12 3.5v17', 'M15 4.2v15.6', 'M18 6.3v11.4'],
  /** Appearance: a palette. */
  palette: ['M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 1.9-1 1.5-2-.6-1.6 .4-3 2-3h2.5c1.5 0 2.5-1.2 2.5-3.3 0-4.9-3.9-8.7-8.5-8.7z', 'M8 12v.01', 'M10 8v.01', 'M14.5 8v.01'],
  /** Settings: two sliders. */
  sliders: ['M3 8h9', 'M17 8h4', 'M14.5 5.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z', 'M3 16h4', 'M12 16h9', 'M9.5 13.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z'],
  /** Sync: two arrows in a circle. */
  sync: ['M4.5 10.5A8 8 0 0 1 19 8', 'M19.5 3.5V8H15', 'M19.5 13.5A8 8 0 0 1 5 16', 'M4.5 20.5V16H9'],
  /** Backup: a box with a lid. */
  backup: ['M4 4h16v5H4z', 'M5.5 9v11h13V9', 'M10 13h4'],
  /** Import: an arrow into a tray. */
  import: ['M12 3v12', 'M7.5 10.5L12 15l4.5-4.5', 'M4 15v5h16v-5'],
  /** Energy used: a flame. */
  flame: ['M12 3c.5 3.5 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2.2-4.5.3 1.5 1 2.3 1.8 2.5C10 9 10.5 5.5 12 3z'],
  /** Targets: two rings and a point. */
  target: ['M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z', 'M12 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z', 'M12 12v.01'],
  /** A chart: bars on a line. */
  chart: ['M3.5 20h17', 'M7 16.5v-5', 'M12 16.5v-11', 'M17 16.5v-8'],
  /** Weeks: a calendar. */
  calendar: ['M4 5.5h16v15H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  /** Tape measurements: a ruler. */
  tape: ['M2.5 8h19v8h-19z', 'M6.5 8v3', 'M10.2 8v4', 'M13.8 8v3', 'M17.5 8v4'],
  /** Supplements: a capsule with its seam. */
  pill: ['M5.6 18.4a4.6 4.6 0 0 1 0-6.5l6.3-6.3a4.6 4.6 0 0 1 6.5 6.5l-6.3 6.3a4.6 4.6 0 0 1-6.5 0z', 'M8.8 8.8l6.4 6.4'],
  /** Scan: a barcode. */
  barcode: ['M4 6v12', 'M7.5 6v12', 'M11 6v12', 'M13.5 6v12', 'M17 6v12', 'M20 6v12'],
  /** Quick add: a flash. */
  bolt: ['M13 3L5.5 13.5H11L10 21l8-11h-5.5z'],
  info: ['M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z', 'M12 11v5.5', 'M12 7.5v.01'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof PATHS;

/** Small parts inside a sign, with a thinner line: with the usual one the prongs of the fork run together. */
const FINE: Partial<Record<IconName, readonly string[]>> = {
  foodBook: ['M5 7.4v2.3a2 2 0 0 0 4 0V7.4', 'M7 7.4v8.1', 'M17.6 15.5V7.3c-1.3 .9-1.9 2.5-1.9 4.7h1.9'],
};

/** Decoration only: the word stands beside it, or on its link as `aria-label`. */
export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
      {FINE[name]?.map((d) => (
        <path key={d} d={d} strokeWidth={1.1} />
      ))}
    </svg>
  );
}

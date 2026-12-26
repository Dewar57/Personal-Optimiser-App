import { dayText } from '../dateText.ts';

/** Shared chart chrome (dataviz mark specs): hairline solid grid, recessive axes, text-ink legend. */
export const AXIS_TICK = { fill: 'var(--ink-2)', fontSize: 12 } as const;
export const AXIS_LINE = { stroke: 'var(--field)' } as const;
export const GRID_STROKE = 'var(--line)';
export const BAR_MAX_PX = 24;
/** 4 px rounded data end, square at the baseline. */
export const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0];

/** The dot under the finger; the library would give it a white ring. */
export const ACTIVE_DOT = { stroke: 'var(--surface)', strokeWidth: 2 } as const;

export const TOOLTIP_PROPS = {
  contentStyle: { background: 'var(--card)', border: '1px solid var(--line)', color: 'var(--ink)' },
  labelStyle: { color: 'var(--ink-2)' },
  itemStyle: { color: 'var(--ink)' },
  cursor: { stroke: 'var(--field)', strokeWidth: 1 },
  labelFormatter: (label: unknown) => (typeof label === 'string' ? dayText(label) : ''),
} as const;

/** Axis tick for an ISO `YYYY-MM-DD` day: `25.12.`, the day-first order Kuba uses. */
export const tickDate = (d: string) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.`;

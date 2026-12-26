import { dayText } from '../dateText.ts';

/** Shared chart chrome (dataviz mark specs): hairline solid grid, recessive axes, text-ink legend. */
export const AXIS_TICK = { fill: 'var(--text-secondary)', fontSize: 12 } as const;
export const AXIS_LINE = { stroke: 'var(--axis)' } as const;
export const GRID_STROKE = 'var(--grid)';
export const BAR_MAX_PX = 24;
/** 4 px rounded data end, square at the baseline. */
export const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0];

export const TOOLTIP_PROPS = {
  contentStyle: { background: 'var(--surface-1)', border: '1px solid var(--grid)', color: 'var(--text-primary)' },
  labelStyle: { color: 'var(--text-secondary)' },
  itemStyle: { color: 'var(--text-primary)' },
  cursor: { stroke: 'var(--axis)', strokeWidth: 1 },
  labelFormatter: (label: unknown) => (typeof label === 'string' ? dayText(label) : ''),
} as const;

/** Axis tick for an ISO `YYYY-MM-DD` day: `25.12.`, the day-first order Kuba uses. */
export const tickDate = (d: string) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.`;

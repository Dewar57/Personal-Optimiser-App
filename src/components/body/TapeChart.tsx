import { CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fromUtcDays, utcDays } from '../../engines/calendar.ts';
import { dayText } from '../dateText.ts';
import { ChartLegend, type LegendKey } from '../energy/ChartLegend.tsx';
import { AXIS_LINE, AXIS_TICK, GRID_STROKE, tickDate, TOOLTIP_PROPS } from '../energy/chartTheme.ts';
import type { PlaceSites } from './measureForm.ts';
import { cmTicks, dayTicks, type TapeRow } from './tapeRows.ts';

/** Left is a full dot, right a ring, so that they differ without colour and both show where they are equal. */
const FULL = { key: { kind: 'dot', fill: 'var(--body)' }, dot: { r: 4, fill: 'var(--body)', stroke: 'none' } } as const;
const RING = { key: { kind: 'hollow-dot', stroke: 'var(--ink)' }, dot: { r: 6, fill: 'none', stroke: 'var(--ink)', strokeWidth: 2 } } as const;
const styleOf = (side: PlaceSites['sites'][number]['side']) => (side === 'Right' ? RING : FULL);

interface Props {
  name: string;
  sites: PlaceSites['sites'];
  /** Ascending, at least one. */
  rows: readonly TapeRow[];
  /** Marked with a dashed line. */
  methodChangedOn: string | null;
}

/** The mean of each day as points over the whole history. No line between them: nothing was measured there. */
export function TapeChart({ name, sites, rows, methodChangedOn }: Props) {
  const axis = cmTicks(rows);
  const days = dayTicks(rows);
  const firstDate = rows[0]?.date ?? '';
  const lastDate = rows.at(-1)?.date ?? '';
  const isInOneYear = firstDate.slice(0, 4) === lastDate.slice(0, 4);
  const tickDay = (day: number) => {
    const date = fromUtcDays(day);
    return isInOneYear ? tickDate(date) : `${tickDate(date)}${date.slice(2, 4)}`;
  };
  const legend: { label: string; key: LegendKey }[] = sites.map(({ side }) => ({ label: side ?? name, key: styleOf(side).key }));
  if (methodChangedOn !== null) legend.push({ label: 'Method changed', key: { kind: 'line', stroke: 'var(--ink-2)', dashed: true } });
  return (
    <figure aria-label={`${name}, cm, mean of each day, ${dayText(firstDate)} to ${dayText(lastDate)}`}>
      <p className="detail">cm, mean of each day</p>
      {legend.length > 1 && <ChartLegend items={legend} />}
      <div style={{ width: '100%', height: 200 }}>
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={GRID_STROKE} vertical={false} />
            <XAxis
              type="number"
              dataKey="day"
              domain={['dataMin', 'dataMax']}
              ticks={days}
              tickFormatter={tickDay}
              padding={{ left: 24, right: 24 }}
              tick={AXIS_TICK}
              axisLine={AXIS_LINE}
              tickLine={false}
            />
            <YAxis domain={axis.domain} ticks={axis.ticks} width={40} tick={AXIS_TICK} axisLine={false} tickLine={false} />
            <Tooltip
              {...TOOLTIP_PROPS}
              formatter={(value) => `${String(value)} cm`}
              labelFormatter={(day: unknown) => (typeof day === 'number' ? dayText(fromUtcDays(day)) : '')}
            />
            {methodChangedOn !== null && <ReferenceLine x={utcDays(methodChangedOn)} stroke="var(--ink-2)" strokeWidth={2} strokeDasharray="4 3" />}
            {sites.map(({ site, side }) => (
              <Line
                key={site}
                name={side ?? name}
                dataKey={`cm.${site}`}
                stroke="none"
                dot={styleOf(side).dot}
                activeDot={{ ...styleOf(side).dot, r: styleOf(side).dot.r + 1 }}
                isAnimationActive={false}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

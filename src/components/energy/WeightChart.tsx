import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from 'recharts';
import { kgTicks, weightSummary, type WeightRow } from './chartData.ts';
import { ACTIVE_DOT, AXIS_LINE, AXIS_TICK, GRID_STROKE, tickDate, TOOLTIP_PROPS } from './chartTheme.ts';
import { ChartLegend } from './ChartLegend.tsx';
import { dayText } from '../dateText.ts';

const fmtKg = (v: unknown) => (typeof v === 'number' ? `${v.toFixed(1)} kg` : '–');
const kg = (v: number | null) => (v === null ? '–' : v.toFixed(1));

export function WeightChart({ rows }: { rows: WeightRow[] }) {
  const axis = kgTicks(rows);
  return (
    <figure style={{ margin: '0 0 1.5rem' }}>
      <figcaption>
        <strong>Weight</strong> <span className="muted">(kg)</span>
      </figcaption>
      <ChartLegend
        items={[
          { label: 'Trend', key: { kind: 'line', stroke: 'var(--body)' } },
          { label: 'Weigh-in', key: { kind: 'dot', fill: 'var(--field)' } },
        ]}
      />
      <div style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey="date" tickFormatter={tickDate} minTickGap={24} tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} />
            <YAxis
              domain={axis.domain}
              ticks={axis.ticks}
              width={40}
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip formatter={fmtKg} {...TOOLTIP_PROPS} />
            {/* Raw weigh-ins are de-emphasised; the trend is the story. Dots: default ~9 px symbol with a 2 px surface ring. */}
            <Scatter
              name="Weigh-in"
              dataKey="rawKg"
              fill="var(--field)"
              stroke="var(--surface)"
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Line
              name="Trend"
              type="monotone"
              dataKey="trendKg"
              stroke="var(--body)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={false}
              activeDot={ACTIVE_DOT}
              connectNulls={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="muted">{weightSummary(rows)} Gaps are days without a weigh-in.</p>
      <details>
        <summary>Show as table</summary>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Weigh-in (kg)</th>
                <th scope="col">Trend (kg)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.date}>
                  <td>{dayText(r.date)}</td>
                  <td>{kg(r.rawKg)}</td>
                  <td>{kg(r.trendKg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

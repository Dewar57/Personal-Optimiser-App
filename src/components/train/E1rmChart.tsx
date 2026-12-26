import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartLegend } from '../energy/ChartLegend.tsx';
import { ACTIVE_DOT, AXIS_LINE, AXIS_TICK, GRID_STROKE, tickDate, TOOLTIP_PROPS } from '../energy/chartTheme.ts';
import { e1rmDomain, type E1rmRow } from './exerciseData.ts';

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: E1rmRow;
}

/**
 * ≥ 8 px markers with a 2 px surface ring; drawn hollow when confidence or
 * evidence is low (extended lifts stay hollow, as in e1rm-v2).
 */
function E1rmDot({ cx, cy, payload }: DotProps) {
  if (cx === undefined || cy === undefined || payload === undefined) return null;
  const weak = (level: string) => level === 'low' || level === 'unknown';
  const hollow = weak(payload.confidence) || weak(payload.evidence);
  return hollow ? (
    <circle cx={cx} cy={cy} r={4.5} fill="var(--surface)" stroke="var(--train)" strokeWidth={2} />
  ) : (
    <circle cx={cx} cy={cy} r={5} fill="var(--train)" stroke="var(--surface)" strokeWidth={2} />
  );
}

/** Best e1RM per session with its range band (e1RM engine). Default export for lazy loading. */
export default function E1rmChart({ rows }: { rows: E1rmRow[] }) {
  const lowerBounds = rows.filter((r) => r.isLowerBound).length;
  return (
    <figure style={{ margin: '0 0 1.5rem' }}>
      <figcaption>
        <strong>Estimated 1RM</strong> <span className="muted">(kg, best set per session)</span>
      </figcaption>
      <ChartLegend
        items={[
          { label: 'e1RM', key: { kind: 'line', stroke: 'var(--train)' } },
          { label: 'Range', key: { kind: 'band', fill: 'var(--train)' } },
          { label: 'Low confidence or evidence', key: { kind: 'hollow-dot', stroke: 'var(--train)' } },
        ]}
      />
      <div style={{ width: '100%', height: 260 }}>
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey="date" tickFormatter={tickDate} minTickGap={24} tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} />
            <YAxis domain={e1rmDomain(rows)} width={40} tick={AXIS_TICK} axisLine={false} tickLine={false} />
            <Tooltip
              {...TOOLTIP_PROPS}
              formatter={(value, name) =>
                Array.isArray(value) ? [`${String(value[0])}–${String(value[1])} kg`, 'Range'] : [`${String(value)} kg`, String(name)]
              }
            />
            <Area
              name="Range"
              dataKey="bandKg"
              stroke="none"
              fill="var(--train)"
              fillOpacity={0.15}
              isAnimationActive={false}
              activeDot={false}
            />
            <Line
              name="e1RM"
              dataKey="e1rmKg"
              stroke="var(--train)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={<E1rmDot />}
              activeDot={ACTIVE_DOT}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {lowerBounds > 0 && (
        <p className="muted">
          {lowerBounds} session{lowerBounds === 1 ? '' : 's'} without logged effort: the value is a lower bound (marked in the
          table).
        </p>
      )}
    </figure>
  );
}

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { intakeSummary, kcalTicks, type IntakeRow } from './chartData.ts';
import {
  AXIS_LINE,
  AXIS_TICK,
  BAR_MAX_PX,
  BAR_RADIUS,
  GRID_STROKE,
  tickDate,
  TOOLTIP_PROPS,
} from './chartTheme.ts';
import { ChartLegend } from './ChartLegend.tsx';
import { dayText } from '../dateText.ts';

const fmtKcal = (v: unknown) => (typeof v === 'number' ? `${Math.round(v).toLocaleString('en')} kcal` : '–');
const kcal = (v: number | null) => (v === null ? '–' : Math.round(v).toLocaleString('en'));

function intakeCell(r: IntakeRow): string {
  if (r.loggedKcal !== null) return kcal(r.loggedKcal);
  if (r.imputedKcal !== null) return `${kcal(r.imputedKcal)} (filled in)`;
  return '–';
}

function tdeeCell(r: IntakeRow): string {
  if (r.tdeeModerate !== null) return `${kcal(r.tdeeModerate)} (moderate)`;
  if (r.tdeeLow !== null) return `${kcal(r.tdeeLow)} (low)`;
  return '–';
}

export function IntakeChart({ rows }: { rows: IntakeRow[] }) {
  const axis = kcalTicks(rows);
  return (
    <figure style={{ margin: '0 0 1.5rem' }}>
      <figcaption>
        <strong>Intake and TDEE</strong> <span className="muted">(kcal per day)</span>
      </figcaption>
      <ChartLegend
        items={[
          { label: 'Logged intake', key: { kind: 'bar', fill: 'var(--series-1)' } },
          { label: 'Filled in by the engine', key: { kind: 'hollow-bar', stroke: 'var(--series-1)' } },
          { label: 'TDEE, low confidence', key: { kind: 'line', stroke: 'var(--series-2)', dashed: true } },
          { label: 'TDEE, moderate confidence', key: { kind: 'line', stroke: 'var(--series-2)' } },
        ]}
      />
      <div style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap={2}>
            <CartesianGrid stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey="date" tickFormatter={tickDate} minTickGap={24} tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} />
            <YAxis
              domain={axis.domain}
              ticks={axis.ticks}
              width={56}
              tickFormatter={(v: number) => v.toLocaleString('en')}
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip formatter={fmtKcal} {...TOOLTIP_PROPS} />
            {/* A day is either logged or filled in, never both, so each bar keeps its own rounded end.
                Filled-in days are hollow: the state is not carried by colour alone. */}
            <Bar
              name="Logged intake"
              dataKey="loggedKcal"
              stackId="intake"
              fill="var(--series-1)"
              maxBarSize={BAR_MAX_PX}
              radius={BAR_RADIUS}
              isAnimationActive={false}
            />
            <Bar
              name="Filled in by the engine"
              dataKey="imputedKcal"
              stackId="intake"
              fill="var(--surface-1)"
              stroke="var(--series-1)"
              strokeWidth={1.5}
              maxBarSize={BAR_MAX_PX}
              radius={BAR_RADIUS}
              isAnimationActive={false}
            />
            <Line
              name="TDEE, low confidence"
              dataKey="tdeeLow"
              stroke="var(--series-2)"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
            <Line
              name="TDEE, moderate confidence"
              dataKey="tdeeModerate"
              stroke="var(--series-2)"
              strokeWidth={2}
              strokeLinecap="round"
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="muted">{intakeSummary(rows)} Empty days were not logged and could not be filled in.</p>
      <details>
        <summary>Show as table</summary>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Intake (kcal)</th>
                <th scope="col">TDEE (kcal, confidence)</th>
                <th scope="col">TDEE evidence</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.date}>
                  <td>{dayText(r.date)}</td>
                  <td>{intakeCell(r)}</td>
                  <td>{tdeeCell(r)}</td>
                  <td>{r.tdeeEvidence ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

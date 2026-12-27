import { utcDays } from '../../engines/calendar.ts';
import { dayText } from '../dateText.ts';

const WIDTH = 320;
const HEIGHT = 56;
const PAD = 6;
/** Less than this over the whole line is drawn as small as it is. */
const MIN_SPAN_KG = 1;

interface Props {
  points: readonly { date: string; kg: number }[];
  /** The last day of the line, and how many days it covers. */
  end: string;
  days: number;
}

/** The trend weight as a small line. Days without a weigh-in are dashed: there is no value between. */
export function TrendLine({ points, end, days }: Props) {
  const first = points[0];
  const last = points.at(-1);
  if (first === undefined || last === undefined) return null;
  const values = points.map((p) => p.kg);
  const middle = (Math.min(...values) + Math.max(...values)) / 2;
  const span = Math.max(Math.max(...values) - Math.min(...values), MIN_SPAN_KG);
  const x = (date: string) => PAD + ((WIDTH - 2 * PAD) * (days - 1 - (utcDays(end) - utcDays(date)))) / (days - 1);
  const y = (kg: number) => HEIGHT / 2 - ((HEIGHT - 2 * PAD) * (kg - middle)) / span;
  return (
    <svg
      className="trend-line"
      viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
      role="img"
      aria-label={`Trend weight over ${String(days)} days: ${first.kg.toFixed(1)} kg on ${dayText(first.date)}, ${last.kg.toFixed(1)} kg on ${dayText(last.date)}`}
    >
      {points.slice(1).map((p, i) => {
        const from = points[i] ?? p;
        const isGap = utcDays(p.date) - utcDays(from.date) > 1;
        return (
          <line
            key={p.date}
            x1={x(from.date)}
            y1={y(from.kg)}
            x2={x(p.date)}
            y2={y(p.kg)}
            stroke="var(--body)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray={isGap ? '1 5' : undefined}
          />
        );
      })}
      <circle cx={x(last.date)} cy={y(last.kg)} r={4} fill="var(--body)" />
    </svg>
  );
}

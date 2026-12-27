import { TREND_LINE_DAYS, type TrendWeight } from '../../adapters/today-view.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { isPresent } from '../../types/quality.ts';
import { AreaIcon, Card } from '../Card.tsx';
import { dayText } from '../dateText.ts';
import { fmtSigned } from '../energy/format.ts';
import { Icon } from '../icons.tsx';
import { TrendLine } from './TrendLine.tsx';

interface Props {
  date: string;
  log: DayLog | null;
  trend: TrendWeight | null;
  onOpenWeight: () => void;
}

/** The trend weight as of the day, and the weigh-in of the day, which a tap opens. */
export function BodyCard({ date, log, trend, onOpenWeight }: Props) {
  return (
    <Card
      title="Body"
      icon={<AreaIcon name="body" />}
      action={
        <a className="icon-button" href="#/body" aria-label="Open Body">
          <Icon name="chevron" />
        </a>
      }
    >
      {trend === null ? (
        <p className="detail">The trend appears with the first weigh-in.</p>
      ) : (
        <>
          <p className="headline">
            <strong>{trend.kg.value.toFixed(1)}</strong> kg trend{trend.date !== date && `, ${dayText(trend.date)}`}
          </p>
          <TrendLine points={trend.line} end={date} days={TREND_LINE_DAYS} />
          <p className="detail">
            {trend.change && `${fmtSigned(trend.change.kg, 2)} kg vs. ${dayText(trend.change.since)} · `}
            {trend.line.length > 0 && `line = last ${String(TREND_LINE_DAYS)} days · `}
            {`confidence ${trend.kg.confidence} · evidence ${trend.kg.evidence} (the smoothing is a convention)`}
          </p>
        </>
      )}
      {log !== null && isPresent(log.weightKg) && (
        <button type="button" className="line-button" onClick={onOpenWeight}>
          <span>Weigh-in</span> <span className="line-value">{log.weightKg.value} kg</span>
          <Icon name="chevron" size={20} />
        </button>
      )}
    </Card>
  );
}

import { Fragment, useState, type ReactNode } from 'react';
import { buildEnergyView } from '../../adapters/energy-view.ts';
import { buildTapeView } from '../../adapters/tape-view.ts';
import { trendWeight } from '../../adapters/today-view.ts';
import { useCards, type CardId } from '../../app/cards.ts';
import { goalOn } from '../../engines/energy/goalHistory.ts';
import { metricData } from '../../hooks/metricData.ts';
import { useBodyMeasurements, useDayLogs, useEnergyGoals, useEnergySettings, useFoodLog, useWorkoutDates } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { TapeCard } from '../body/TapeCard.tsx';
import { AreaIcon, Card, Row, RowList } from '../Card.tsx';
import { EditCardsLink } from '../cards/EditCardsLink.tsx';
import { deviceTimeZone } from '../download.ts';
import { MetricState } from '../MetricState.tsx';
import { localDate } from '../parseNumber.ts';
import { goalText } from '../settings/goalForm.ts';
import { intakeRows, rangeStart, weightRows } from './chartData.ts';
import { IntakeChart } from './IntakeChart.tsx';
import { QualityPanel } from './QualityPanel.tsx';
import { TargetsCard } from './TargetsCard.tsx';
import { TdeeHeadline } from './TdeeHeadline.tsx';
import { TrendHeadline, TrendNotes } from './TrendText.tsx';
import { WeeklyTable } from './WeeklyTable.tsx';
import { WeightChart } from './WeightChart.tsx';

const RANGES = [
  { label: '4 weeks', days: 28 },
  { label: '8 weeks', days: 56 },
  { label: '6 months', days: 182 },
  { label: 'All', days: 'all' },
] as const;

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
}

/** The Body tab: the former Energy screen in cards, the weight first (decision 56), until design step 3. */
export function EnergyScreen({ db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  const [range, setRange] = useState<(typeof RANGES)[number]['days']>(56);
  const cards = useCards('body');
  const logs = useDayLogs(db);
  const food = useFoodLog(db);
  const workoutDates = useWorkoutDates(db);
  const settings = useEnergySettings(db);
  const goals = useEnergyGoals(db);
  const measurements = useBodyMeasurements(db);

  const failed = [logs, food, workoutDates, settings, goals, measurements].find((r) => r.status === 'error');
  if (failed) return <MetricState state={failed} />;
  if (
    logs.status !== 'ready' ||
    food.status !== 'ready' ||
    workoutDates.status !== 'ready' ||
    settings.status !== 'ready' ||
    goals.status !== 'ready' ||
    measurements.status !== 'ready'
  ) {
    return <MetricState state={{ status: 'loading' }} />;
  }

  const today = localDate(now, timeZone);
  const view = buildEnergyView(logs.value, settings.value, goals.value, today, food.value, workoutDates.value);
  const page = (content: Partial<Record<CardId<'body'>, ReactNode>>) => (
    <section className="body">
      {cards.map(({ id, isHidden }) => (
        <Fragment key={id}>{!isHidden && content[id]}</Fragment>
      ))}
      <EditCardsLink page="body" />
    </section>
  );
  const goal = (
    <Card label="Goal">
      <RowList>
        <Row title="Goal" value={goalText(goalOn(today, goals.value, settings.value))} href="#/body/goal" />
      </RowList>
    </Card>
  );
  const tape = <TapeCard tape={buildTapeView(measurements.value, logs.value, today)} />;
  const trend = trendWeight(view, today);
  const tdee = <TdeeHeadline state={metricData(view.current, view.tdeeSufficiency)} />;
  const targets = (
    <TargetsCard missing={view.missing} target={view.target} nutrition={view.nutrition} trainingDay={view.trainingDay} />
  );
  if (view.weighIns.length === 0 || trend === null) {
    return page({
      weight: (
        <Card size="lead" title="Weight" icon={<AreaIcon name="body" />}>
          <p>No weigh-ins yet. Log your weight on Today.</p>
        </Card>
      ),
      goal,
      tape,
      tdee,
      targets,
    });
  }
  /** One range for both charts; the buttons stand on each, so that the lower one needs no way up. */
  const ranges = (chart: string) => (
    <div className="range-chips" role="group" aria-label={`Range of ${chart}`}>
      {RANGES.map((r) => (
        <button
          key={r.label}
          type="button"
          className="chip"
          aria-pressed={range === r.days}
          onClick={() => {
            setRange(r.days);
          }}
        >
          {r.label}
        </button>
      ))}
    </div>
  );

  return page({
    weight: (
      <Card size="lead" title="Weight" icon={<AreaIcon name="body" />}>
        <TrendHeadline trend={trend} date={today} />
        <TrendNotes trend={trend} />
        {ranges('the weight chart')}
        <WeightChart rows={weightRows(view, rangeStart(today, range, view.weighIns[0]?.date), today)} />
      </Card>
    ),
    goal,
    tape,
    tdee,
    targets,
    intake: (
      <Card title="Intake and TDEE">
        {ranges('the intake chart')}
        <IntakeChart rows={intakeRows(view, rangeStart(today, range, view.series[0]?.date), today)} />
      </Card>
    ),
    weeks: <WeeklyTable weeks={view.weeks} />,
    quality: <QualityPanel view={view} />,
  });
}

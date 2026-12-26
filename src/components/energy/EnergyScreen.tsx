import { useState } from 'react';
import { buildEnergyView } from '../../adapters/energy-view.ts';
import { goalOn } from '../../engines/energy/goalHistory.ts';
import { useDayLogs, useEnergyGoals, useEnergySettings, useFoodLog, useWorkoutDates } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { deviceTimeZone } from '../download.ts';
import { localDate } from '../log/parseNumber.ts';
import { goalText } from '../settings/goalForm.ts';
import { intakeRows, rangeStart, weightRows } from './chartData.ts';
import { IntakeChart } from './IntakeChart.tsx';
import { QualityPanel } from './QualityPanel.tsx';
import { TargetsCard } from './TargetsCard.tsx';
import { TdeeHeadline } from './TdeeHeadline.tsx';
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

/** The Body tab. It shows the former Energy screen until design step 3. */
export function EnergyScreen({ db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  const [range, setRange] = useState<(typeof RANGES)[number]['days']>(56);
  const logs = useDayLogs(db);
  const food = useFoodLog(db);
  const workoutDates = useWorkoutDates(db);
  const settings = useEnergySettings(db);
  const goals = useEnergyGoals(db);

  if ([logs, food, workoutDates, settings, goals].some((r) => r.status === 'error')) {
    return <p role="alert">Could not read the database.</p>;
  }
  if (
    logs.status !== 'ready' ||
    food.status !== 'ready' ||
    workoutDates.status !== 'ready' ||
    settings.status !== 'ready' ||
    goals.status !== 'ready'
  ) {
    return <p>Loading…</p>;
  }

  const today = localDate(now, timeZone);
  const view = buildEnergyView(logs.value, settings.value, goals.value, today, food.value, workoutDates.value);
  const goal = (
    <Card label="Goal">
      <RowList>
        <Row title="Goal" value={goalText(goalOn(today, goals.value, settings.value))} href="#/body/goal" />
      </RowList>
    </Card>
  );
  if (view.weighIns.length === 0) {
    return (
      <section>
        {goal}
        <p>No weigh-ins yet. Log your weight on Today.</p>
      </section>
    );
  }
  const from = rangeStart(today, range, view.weighIns[0]?.date);

  return (
    <section>
      {goal}
      <TdeeHeadline tdee={view.current} records={view.series.length} />
      <TargetsCard
        tdee={view.current}
        target={view.target}
        nutrition={view.nutrition}
        trainingDay={view.trainingDay}
      />
      <h3>Trends</h3>
      <p role="group" aria-label="Chart range">
        {RANGES.map((r) => (
          <button
            key={r.label}
            type="button"
            aria-pressed={range === r.days}
            style={{ marginRight: '0.5rem', fontWeight: range === r.days ? 'bold' : 'normal' }}
            onClick={() => {
              setRange(r.days);
            }}
          >
            {r.label}
          </button>
        ))}
      </p>
      <WeightChart rows={weightRows(view, from, today)} />
      <IntakeChart rows={intakeRows(view, from, today)} />
      <WeeklyTable weeks={view.weeks} />
      <QualityPanel view={view} />
    </section>
  );
}

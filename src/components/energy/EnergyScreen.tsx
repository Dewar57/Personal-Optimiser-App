import { useState } from 'react';
import { buildEnergyView } from '../../adapters/energy-view.ts';
import { useDayLogs, useEnergySettings, useFoodLog } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { deviceTimeZone } from '../download.ts';
import { localDate } from '../log/parseNumber.ts';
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

export function EnergyScreen({ db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  const [range, setRange] = useState<(typeof RANGES)[number]['days']>(56);
  const logs = useDayLogs(db);
  const food = useFoodLog(db);
  const settings = useEnergySettings(db);

  if (logs.status === 'loading' || food.status === 'loading' || settings.status === 'loading') return <p>Loading…</p>;
  if (logs.status === 'error' || food.status === 'error' || settings.status === 'error') {
    return <p role="alert">Could not read the database.</p>;
  }

  const today = localDate(now, timeZone);
  const view = buildEnergyView(logs.value, settings.value, today, food.value);
  if (view.weighIns.length === 0) {
    return (
      <section>
        <h2>Energy</h2>
        <p>No weigh-ins yet. Log your weight on the Log tab, or import your Trenda CSV on the Data tab.</p>
      </section>
    );
  }
  const from = rangeStart(today, range, view.weighIns[0]?.date);

  return (
    <section>
      <h2>Energy</h2>
      <TdeeHeadline tdee={view.current} records={view.series.length} />
      <TargetsCard
        tdee={view.current}
        target={view.target}
        nutrition={view.nutrition}
        todayIsTrainingDay={view.todayIsTrainingDay}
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

import { currentTrendWeight, mergedConfig } from '../../adapters/energy-view.ts';
import { useDayLogs, useEnergyGoals, useEnergySettings } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createEnergyGoalRepo } from '../../storage/repos/energyGoalRepo.ts';
import { deviceTimeZone } from '../download.ts';
import { localDate } from '../log/parseNumber.ts';
import { PageHeader } from '../PageHeader.tsx';
import { GoalForm } from './GoalForm.tsx';

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
}

function GoalContent({ db, now, timeZone }: Required<Props>) {
  const settings = useEnergySettings(db);
  const goals = useEnergyGoals(db);
  const logs = useDayLogs(db);
  if (settings.status === 'error') return <p role="alert">Could not read the settings: {String(settings.error)}</p>;
  if (goals.status === 'error') return <p role="alert">Could not read the goals: {String(goals.error)}</p>;
  if (logs.status === 'error') return <p role="alert">Could not read the day logs: {String(logs.error)}</p>;
  if (logs.status === 'loading' || settings.status === 'loading' || goals.status === 'loading') return <p>Loading…</p>;
  const goalRepo = createEnergyGoalRepo(db);
  const today = localDate(now, timeZone);
  return (
    <GoalForm
      before={settings.value}
      changes={goals.value}
      today={today}
      energyDensity={mergedConfig(settings.value).config.energyDensity}
      weight={currentTrendWeight(logs.value, settings.value, today)}
      onSave={(goal, edit) => goalRepo.put(goal, edit)}
      onDelete={(date) => goalRepo.delete(date)}
    />
  );
}

/** `#/energy/goal`: the goal and the protein range, opened from the row on Energy. */
export function GoalPage({ db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  return (
    <section>
      <PageHeader title="Goal" back={{ href: '#/energy', label: 'Energy' }} />
      <GoalContent db={db} now={now} timeZone={timeZone} />
    </section>
  );
}

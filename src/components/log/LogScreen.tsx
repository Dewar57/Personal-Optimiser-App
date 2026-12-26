import { useState } from 'react';
import { useDayLogs } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import { DateSwitcher } from '../DateSwitcher.tsx';
import { deviceTimeZone } from '../download.ts';
import { DayForm } from './DayForm.tsx';
import { formFromLog } from './formModel.ts';
import { localDate } from './parseNumber.ts';

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
}

/** The Today tab: still the form of the day log, until commit 6 of design step 1. */
export function LogScreen({ db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  const today = localDate(now, timeZone);
  const [date, setDateState] = useState(today);
  const [message, setMessage] = useState<string | null>(null);
  const setDate = (next: string) => {
    setDateState(next);
    setMessage(null);
  };
  const logs = useDayLogs(db);
  const repo = createDayLogRepo(db);

  if (logs.status === 'loading') return <p>Loading…</p>;
  if (logs.status === 'error') return <p role="alert">Could not read the database: {String(logs.error)}</p>;

  const existing = logs.value.find((l) => l.date === date);
  return (
    <section>
      <p>
        <DateSwitcher date={date} today={today} onChange={setDate} />{' '}
        {date === today ? 'Today' : existing ? 'Editing a logged day' : 'Not logged yet'}
      </p>
      <DayForm
        key={date}
        date={date}
        fill={(log) => formFromLog(date, log ?? undefined)}
        stored={existing ?? null}
        timeZone={timeZone}
        onSave={(log, edit) => repo.put(log, edit)}
        onDelete={() => repo.delete(date)}
        onMessage={setMessage}
      />
      {message && <p role="status">{message}</p>}
    </section>
  );
}

import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { buildTodayView } from '../../adapters/today-view.ts';
import type { FoodDayInput } from '../../adapters/food/day-view.ts';
import { buildSupplementDay } from '../../adapters/supplement-day.ts';
import { useCards, type CardId } from '../../app/cards.ts';
import { useSharedDay } from '../../app/day.ts';
import {
  useDayLogs,
  useDraft,
  useEnergyGoals,
  useEnergySettings,
  useFoodLog,
  useFoodSettings,
  useSupplementEntries,
  useSupplements,
  useWorkoutDates,
} from '../../hooks/useStore.ts';
import { dayValues, type DayPatch } from '../../storage/dayValues.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createSupplementEntryRepo } from '../../storage/repos/supplementEntryRepo.ts';
import type { WorkoutDraft } from '../../storage/schema/strength.ts';
import type { Supplement } from '../../storage/schema/supplement.ts';
import { EditCardsLink } from '../cards/EditCardsLink.tsx';
import { deviceTimeZone } from '../download.ts';
import { Icon } from '../icons.tsx';
import { localDate } from '../parseNumber.ts';
import { BodyCard } from './BodyCard.tsx';
import { FoodCard } from './FoodCard.tsx';
import { timeForEntry } from './logTime.ts';
import { SupplementsCard } from './SupplementsCard.tsx';
import { ToLog } from './ToLog.tsx';
import { TrainCard } from './TrainCard.tsx';
import { writeDayValues } from './useSaveDayValues.ts';
import { WeightSheet } from './WeightSheet.tsx';

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
}

const FLAGS = [
  ['sick', 'Sick'],
  ['travel', 'Travel'],
] as const;

/** The Today tab (design step 1, §7): what is still to log, and one card per area, for the day that is picked. */
export function TodayScreen({ db = getDb(), now, timeZone = deviceTimeZone() }: Props) {
  /** Read again at a tap: Today can be open for hours. */
  const readNow = () => now ?? new Date();
  const today = localDate(readNow(), timeZone);
  const { date } = useSharedDay(today);
  const logs = useDayLogs(db);
  const food = useFoodLog(db);
  const workoutDates = useWorkoutDates(db);
  const foodSettings = useFoodSettings(db);
  const energySettings = useEnergySettings(db);
  const goals = useEnergyGoals(db);
  const draft = useDraft(db);
  const library = useSupplements(db);
  const supplements = useSupplementEntries(db);

  const failed = [logs, food, workoutDates, foodSettings, energySettings, goals, draft, library, supplements].find((r) => r.status === 'error');
  if (failed?.status === 'error') return <p role="alert">Could not read the database: {String(failed.error)}</p>;
  if (
    logs.status !== 'ready' ||
    food.status !== 'ready' ||
    workoutDates.status !== 'ready' ||
    foodSettings.status !== 'ready' ||
    energySettings.status !== 'ready' ||
    goals.status !== 'ready' ||
    draft.status !== 'ready' ||
    library.status !== 'ready' ||
    supplements.status !== 'ready'
  ) {
    return <p>Loading…</p>;
  }
  return (
    <Day
      key={date}
      db={db}
      readNow={readNow}
      timeZone={timeZone}
      library={library.value}
      supplements={supplements.value}
      draft={draft.value}
      date={date}
      today={today}
      logs={logs.value}
      food={food.value}
      workoutDates={workoutDates.value}
      foodSettings={foodSettings.value}
      energySettings={energySettings.value}
      goals={goals.value}
    />
  );
}

interface DayProps extends FoodDayInput {
  db: PoeDb;
  readNow: () => Date;
  timeZone: string;
  /** The supplements, archived ones included. */
  library: readonly Supplement[];
  draft: WorkoutDraft | null;
}

/** One day. Every button and field saves its own value and leaves the rest of the day as it is. */
function Day({ db, readNow, timeZone, library, supplements, draft, date, today, logs, food, workoutDates, foodSettings, energySettings, goals }: DayProps) {
  const [isWeightOpen, setIsWeightOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const view = useMemo(
    () => buildTodayView({ date, today, logs, food, supplements, workoutDates, foodSettings, energySettings, goals }),
    [date, today, logs, food, supplements, workoutDates, foodSettings, energySettings, goals],
  );
  const { log } = view;
  const supplementDay = useMemo(() => buildSupplementDay(date, library, supplements), [date, library, supplements]);
  const cards = useCards('today');
  const isHidden = (id: CardId<'today'>) => cards.some((card) => card.id === id && card.isHidden);
  const values = dayValues(log);

  const run = async (write: () => Promise<unknown>) => {
    setMessage(null);
    try {
      await write();
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  };
  /** A tap says what it wants, so it asks nothing: the next tap changes it again. */
  const tap = (patch: DayPatch) => run(() => writeDayValues({ db, date, timeZone }, patch));
  const takeDaily = () => run(() => createSupplementEntryRepo(db).takeDaily({ date, timeZone, time: timeForEntry(date, readNow(), timeZone) }));
  const skip = (s: Supplement) => run(() => createSupplementEntryRepo(db).skip(s.id, { date, timeZone }));

  const content: Record<CardId<'today'>, ReactNode> = {
    toLog: (
      <ToLog
        db={db}
        date={date}
        timeZone={timeZone}
        log={log}
        hintKg={view.weightHintKg}
        openDaily={supplementDay.open}
        onTakeDaily={() => void takeDaily()}
        isHidden={isHidden('toLog')}
        onMessage={setMessage}
      />
    ),
    food: <FoodCard view={view.food} />,
    train: (
      <TrainCard
        db={db}
        draft={draft}
        lastWorkoutDate={view.lastWorkoutDate}
        trainingDay={view.trainingDay}
        isToday={date === today}
        mark={values.isTrainingDay}
        onMark={(isTrainingDay) => {
          void tap({ isTrainingDay });
        }}
      />
    ),
    body: (
      <BodyCard
        date={date}
        log={log}
        trend={view.trend}
        onOpenWeight={() => {
          setIsWeightOpen(true);
        }}
      />
    ),
    supplements: <SupplementsCard day={supplementDay} onSkip={(s) => void skip(s)} />,
    flags: (
      <div className="flags">
        {FLAGS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className="chip"
            aria-pressed={values[key]}
            onClick={() => {
              void tap({ [key]: !values[key] });
            }}
          >
            <Icon name="flag" size={20} />
            {label}
          </button>
        ))}
      </div>
    ),
  };

  return (
    <section className="today">
      {message !== null && <p role="status">{message}</p>}
      {error !== null && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {cards.map(({ id }) => (
        <Fragment key={id}>{(id === 'toLog' || !isHidden(id)) && content[id]}</Fragment>
      ))}
      <EditCardsLink page="today" />
      {isWeightOpen && (
        <WeightSheet
          db={db}
          date={date}
          timeZone={timeZone}
          log={log}
          onClose={() => {
            setIsWeightOpen(false);
          }}
          onMessage={setMessage}
        />
      )}
    </section>
  );
}

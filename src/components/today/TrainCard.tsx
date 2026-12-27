import { useWorkoutOn } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import type { WorkoutDraft } from '../../storage/schema/strength.ts';
import { AreaIcon, Card } from '../Card.tsx';
import { dayText, dayTimeText } from '../dateText.ts';
import { Icon } from '../icons.tsx';

interface Props {
  db: PoeDb;
  /** The workout in progress. */
  draft: WorkoutDraft | null;
  lastWorkoutDate: string | null;
  /** The mark by hand; null: none. */
  mark: boolean | null;
  onMark: (mark: boolean | null) => void;
}

function LastWorkout({ db, date }: { db: PoeDb; date: string }) {
  const last = useWorkoutOn(date, db);
  const found = last.status === 'ready' ? last.value : null;
  const sets = found?.workout.entries.reduce((n, e) => n + e.sets.filter((s) => s.type !== 'warmup').length, 0) ?? 0;
  return (
    <>
      <p>Last workout {dayText(date)}</p>
      {/* One line, also before it is read, so that nothing below moves. */}
      <p className="detail one-line">{found === null ? '\u00a0' : `${String(sets)} ${sets === 1 ? 'set' : 'sets'} · ${found.exercises.join(', ')}`}</p>
    </>
  );
}

/** The last workout up to the day, or the one in progress, and the mark of the day. */
export function TrainCard({ db, draft, lastWorkoutDate, mark, onMark }: Props) {
  return (
    <Card
      title="Train"
      icon={<AreaIcon name="train" />}
      action={
        <a className="round-button" href={draft ? '#/train/workout' : '#/train'} aria-label={draft ? 'Open the workout' : 'Open Train'}>
          <Icon name="play" />
        </a>
      }
    >
      {draft ? (
        <>
          <p>Workout in progress</p>
          <p className="detail">started {dayTimeText(draft.date, draft.startTime)}</p>
        </>
      ) : lastWorkoutDate === null ? (
        <p>No workout logged yet</p>
      ) : (
        <LastWorkout db={db} date={lastWorkoutDate} />
      )}
      <div className="chip-row" role="group" aria-label="Training day">
        {([true, false] as const).map((value) => (
          <button
            key={String(value)}
            type="button"
            className="chip"
            aria-pressed={mark === value}
            onClick={() => {
              onMark(mark === value ? null : value);
            }}
          >
            {value ? 'Training' : 'Rest'}
          </button>
        ))}
        <span className="detail">{mark === null ? 'day not marked' : 'marked by hand'}</span>
      </div>
    </Card>
  );
}

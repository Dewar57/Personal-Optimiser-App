import { useWorkoutOn } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import type { WorkoutDraft } from '../../storage/schema/strength.ts';
import type { Reading } from '../../types/quality.ts';
import { AreaIcon, Card } from '../Card.tsx';
import { dayText, dayTimeText } from '../dateText.ts';
import { Icon } from '../icons.tsx';

interface Props {
  db: PoeDb;
  /** The workout in progress. */
  draft: WorkoutDraft | null;
  lastWorkoutDate: string | null;
  /** The type of the day by `training-day-v1`. */
  trainingDay: Reading<boolean>;
  isToday: boolean;
  /** The mark by hand; null: none. */
  mark: boolean | null;
  onMark: (mark: boolean | null) => void;
}

const MARKS = [
  [null, 'Automatic'],
  [true, 'Training'],
  [false, 'Rest'],
] as const;

/** What the rule found, and why. */
function reasonText({ value, source }: Reading<boolean>, isToday: boolean): string {
  if (value === null) return isToday ? 'Not known yet' : 'Not known';
  if (source === 'workout-log') return 'Training: workout logged';
  if (source === 'manual') return value ? 'Marked as training, no workout logged' : 'Rest: marked by hand';
  return 'Rest: nothing logged (assumed)';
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

/** The last workout up to the day, or the one in progress; then whether the day is a training day, why, and the mark by hand. */
export function TrainCard({ db, draft, lastWorkoutDate, trainingDay, isToday, mark, onMark }: Props) {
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
      <p>{reasonText(trainingDay, isToday)}</p>
      {/* A logged workout decides by itself: a mark would change nothing. An old one stays stored. */}
      {trainingDay.source !== 'workout-log' && (
        <div className="chip-row" role="group" aria-label="Training day">
          {MARKS.map(([value, label]) => (
            <button
              key={label}
              type="button"
              className="chip"
              aria-pressed={mark === value}
              onClick={() => {
                onMark(mark === value ? null : value);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}

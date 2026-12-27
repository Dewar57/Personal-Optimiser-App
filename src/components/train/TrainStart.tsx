import { navigate } from '../../app/useHashRoute.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createDraftRepo } from '../../storage/repos/draftRepo.ts';
import type { Exercise, Routine, Workout, WorkoutDraft } from '../../storage/schema/strength.ts';
import { AreaIcon, Card, Row, RowList } from '../Card.tsx';
import { dayTimeText } from '../dateText.ts';
import { Icon } from '../icons.tsx';
import { localDate, localTime } from '../parseNumber.ts';
import { startDraft } from './loggerModel.ts';

interface Props {
  db: PoeDb;
  draft: WorkoutDraft | null;
  exercises: readonly Exercise[];
  workouts: readonly Workout[];
  routines: readonly Routine[];
  now: () => Date;
  timeZone: string;
}

/** Start view: empty workout, routines, resume, last 5 workouts. */
export function TrainStart({ db, draft, exercises, workouts, routines, now, timeZone }: Props) {
  const names = new Map(exercises.map((e) => [e.id, e.name]));

  async function start(routine?: Routine) {
    const t = now();
    const repo = createDraftRepo(db);
    // `draft` can be remembered from the last visit: never write over a workout in progress.
    if ((await repo.get()) === undefined) {
      await repo.save(
        startDraft({ date: localDate(t, timeZone), startTime: localTime(t, timeZone), timeZone, history: workouts, routine }),
      );
    }
    navigate('#/train/workout');
  }

  const active = routines.filter((r) => !r.archived);
  const recent = [...workouts].reverse().slice(0, 5);

  const exerciseNames = (ids: readonly { exerciseId: string }[]) => ids.map((i) => names.get(i.exerciseId) ?? '?').join(', ');

  return (
    <>
      {draft ? (
        <Card size="lead" title="Workout in progress" icon={<AreaIcon name="train" />}>
          <RowList>
            <Row title="Resume workout" detail={`started ${dayTimeText(draft.date, draft.startTime)}`} href="#/train/workout" />
          </RowList>
        </Card>
      ) : (
        <Card size="lead" title="Start a workout" icon={<AreaIcon name="train" />}>
          {active.length === 0 ? (
            <p className="muted">
              No routines yet. <a href="#/train/routines">Make one</a>.
            </p>
          ) : (
            <RowList label="Routines">
              {active.map((r) => (
                <li key={r.id} className="row">
                  <span className="row-main">
                    {r.name} <span className="detail">{exerciseNames(r.items)}</span>
                  </span>
                  <button type="button" className="round-button primary" aria-label={`Start ${r.name}`} onClick={() => void start(r)}>
                    <Icon name="play" />
                  </button>
                </li>
              ))}
            </RowList>
          )}
          <p className="card-end">
            <button type="button" onClick={() => void start()}>
              Empty workout
            </button>
          </p>
        </Card>
      )}
      <Card title="Last workouts">
        {recent.length === 0 ? (
          <p className="muted">None yet.</p>
        ) : (
          <RowList>
            {recent.map((w) => (
              <Row key={w.id} title={dayTimeText(w.date, w.startTime)} detail={exerciseNames(w.entries)} href={`#/train/history/${w.id}`} />
            ))}
          </RowList>
        )}
      </Card>
    </>
  );
}

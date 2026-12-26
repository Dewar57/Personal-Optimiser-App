import { navigate } from '../../app/useHashRoute.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createDraftRepo } from '../../storage/repos/draftRepo.ts';
import type { Exercise, Routine, Workout, WorkoutDraft } from '../../storage/schema/strength.ts';
import { localDate, localTime } from '../log/parseNumber.ts';
import { startDraft } from './loggerModel.ts';
import { dayTimeText } from '../dateText.ts';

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

  return (
    <div>
      {draft ? (
        <p>
          <a href="#/train/workout" style={{ fontWeight: 'bold' }}>
            Resume workout
          </a>{' '}
          <span className="muted">
            started {draft.date} {draft.startTime}
          </span>
        </p>
      ) : (
        <>
          <p>
            <button type="button" onClick={() => void start()}>
              Empty workout
            </button>
          </p>
          <h3>Routines</h3>
          {active.length === 0 ? (
            <p className="muted">
              No routines yet. <a href="#/train/routines">Make one</a>.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {active.map((r) => (
                <li key={r.id} style={{ margin: '0.25rem 0' }}>
                  <button type="button" aria-label={`Start ${r.name}`} onClick={() => void start(r)}>
                    Start {r.name}
                  </button>{' '}
                  <span className="muted">{r.items.map((i) => names.get(i.exerciseId) ?? '?').join(', ')}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <h3>Last workouts</h3>
      {recent.length === 0 ? (
        <p className="muted">None yet.</p>
      ) : (
        <ul>
          {recent.map((w) => (
            <li key={w.id}>
              <a href={`#/train/history/${w.id}`}>
                {dayTimeText(w.date, w.startTime)}
              </a>{' '}
              <span className="muted">{w.entries.map((e) => names.get(e.exerciseId) ?? '?').join(', ')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

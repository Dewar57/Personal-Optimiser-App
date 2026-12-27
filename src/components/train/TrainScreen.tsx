import { useEffect, useState } from 'react';
import { isSubPage } from '../../app/subPages.ts';
import { useHashSubPath } from '../../app/useHashRoute.ts';
import { useDraft, useExercises, useRoutines, useStrengthSettings, useWorkouts } from '../../hooks/useStore.ts';
import { isRemembered } from '../../hooks/useLiveQuery.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { seedExercisesIfEmpty } from '../../storage/seed/exercises.ts';
import { deviceTimeZone } from '../download.ts';
import { PageHeader } from '../PageHeader.tsx';
import { localDate } from '../parseNumber.ts';
import { ExerciseDetail } from './ExerciseDetail.tsx';
import { History, WorkoutDetail } from './History.tsx';
import { Library } from './Library.tsx';
import { FinishedView, Logger } from './Logger.tsx';
import { Routines } from './Routines.tsx';
import { VolumeTable } from './VolumeTable.tsx';
import type { DraftSummary } from './loggerModel.ts';
import { TrainStart } from './TrainStart.tsx';

interface Props {
  db?: PoeDb;
  /** Injected clock (tests); the real one otherwise. */
  now?: () => Date;
  timeZone?: string;
  newId?: () => string;
  /** Sub-path below #/train; read from the URL when left out. */
  subPath?: string;
}

const SUB_LINKS = [
  ['routines', 'Routines'],
  ['history', 'History'],
  ['volume', 'Volume'],
  ['library', 'Exercises'],
] as const;

/** An exercise opened from a workout leads back to it; the rest of its address says which. */
function exerciseBack([, , from, workoutId]: readonly string[]) {
  if (from === 'workout') return { href: '#/train/workout', label: 'the workout' };
  if (from === 'history' && workoutId !== undefined) return { href: `#/train/history/${workoutId}`, label: 'the workout' };
  return { href: '#/train/library', label: 'exercises' };
}

const realNow = () => new Date();
const randomId = () => crypto.randomUUID();

export function TrainScreen({ db = getDb(), now = realNow, timeZone = deviceTimeZone(), newId = randomId, subPath }: Props) {
  const fromUrl = useHashSubPath();
  const path = (subPath ?? fromUrl).split('/');
  useEffect(() => {
    void seedExercisesIfEmpty(db);
  }, [db]);
  const draft = useDraft(db);
  const exercises = useExercises(db);
  const workouts = useWorkouts(db);
  const routines = useRoutines(db);
  const settings = useStrengthSettings(db);
  const [finished, setFinished] = useState<{ summary: DraftSummary; workoutId: string } | null>(null);

  const view = path[0] ?? '';
  const isSub = isSubPage('train', path.join('/'));
  const nav = (
    <nav aria-label="Train sections" className="sections">
      {[['', 'Start'] as const, ...SUB_LINKS].map(([page, label]) => (
        <a key={page} href={page === '' ? '#/train' : `#/train/${page}`} aria-current={view === page ? 'page' : undefined}>
          {label}
        </a>
      ))}
    </nav>
  );

  const all = [draft, exercises, workouts, routines, settings] as const;
  if (all.some((r) => r.status === 'error')) {
    return (
      <section className="train">
        {isSub ? <PageHeader title="Train" back={{ href: '#/train', label: 'Train' }} /> : nav}
        <p role="alert">Could not read the database.</p>
      </section>
    );
  }
  if (
    draft.status !== 'ready' ||
    exercises.status !== 'ready' ||
    workouts.status !== 'ready' ||
    routines.status !== 'ready' ||
    settings.status !== 'ready' ||
    // The logger and the editors copy their record once.
    (view !== '' && isRemembered(all))
  ) {
    return (
      <section className="train">
        <p>Loading…</p>
      </section>
    );
  }

  let body;
  if (view === 'library') body = <Library db={db} newId={newId} />;
  else if (view === 'history' && path[1] !== undefined) {
    const id = path[1];
    body = (
      <WorkoutDetail key={id} db={db} workout={workouts.value.find((w) => w.id === id)} exercises={exercises.value} />
    );
  } else if (view === 'history') body = <History workouts={workouts.value} exercises={exercises.value} />;
  else if (view === 'exercise') {
    body = (
      <ExerciseDetail
        exercise={exercises.value.find((e) => e.id === path[1])}
        workouts={workouts.value}
        today={localDate(now(), timeZone)}
        back={exerciseBack(path)}
      />
    );
  } else if (view === 'volume') {
    body = (
      <VolumeTable
        workouts={workouts.value}
        exercises={exercises.value}
        settings={settings.value}
        today={localDate(now(), timeZone)}
      />
    );
  } else if (view === 'routines') {
    body = <Routines db={db} routines={routines.value} exercises={exercises.value} settings={settings.value} newId={newId} />;
  }
  else if (view === 'workout' && finished !== null && draft.value === null) {
    body = <FinishedView summary={finished.summary} workoutId={finished.workoutId} />;
  } else if (view === 'workout') {
    body =
      draft.value === null ? (
        <p>
          No workout in progress. <a href="#/train">Start one</a>.
        </p>
      ) : (
        <Logger
          db={db}
          draft={draft.value}
          exercises={exercises.value}
          workouts={workouts.value}
          routines={routines.value}
          settings={settings.value}
          now={now}
          newId={newId}
          onFinished={(summary, workoutId) => {
            setFinished({ summary, workoutId });
          }}
        />
      );
  } else {
    body = (
      <TrainStart
        db={db}
        draft={draft.value}
        exercises={exercises.value}
        workouts={workouts.value}
        routines={routines.value}
        now={now}
        timeZone={timeZone}
      />
    );
  }

  return (
    <section className="train">
      {!isSub && nav}
      {body}
    </section>
  );
}

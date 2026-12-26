import { lazy, Suspense } from 'react';
import { E1RM_DEADLIFT_EXERCISE_IDS, E1RM_VALIDATED_EXERCISE_IDS, e1rmSeries, exerciseRecords, progressFlag } from '../../engines/strength/index.ts';
import type { Exercise, Workout } from '../../storage/schema/strength.ts';
import { RANGE_KIND_TEXT } from '../rangeKind.ts';
import { e1rmRows } from './exerciseData.ts';
import { LOAD_TYPE_LABELS, loadText, MUSCLE_LABELS } from './labels.ts';
import { daysInText, dayText } from '../dateText.ts';

const E1rmChart = lazy(() => import('./E1rmChart.tsx'));

const STATUS_TEXT = { progressing: 'Progressing', flat: 'No new record lately', notEnoughData: 'Not enough data' } as const;

interface Props {
  exercise: Exercise | undefined;
  workouts: readonly Workout[];
  today: string;
}

/** Exercise detail (M3c plan §1): e1RM over time, top set per session, records, progress flag. */
export function ExerciseDetail({ exercise, workouts, today }: Props) {
  if (exercise === undefined) {
    return (
      <p>
        Exercise not found. <a href="#/train/library">Back to exercises</a>
      </p>
    );
  }
  const { id, loadType } = exercise;
  const used = workouts.filter((w) => w.entries.some((e) => e.exerciseId === id));
  const rows = e1rmRows(e1rmSeries(used, id, loadType, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS));
  const records = exerciseRecords(used, id, loadType, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS);
  const flag = progressFlag(used, id, loadType, today, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS);
  const best = records.bestE1rm;

  return (
    <article aria-label={exercise.name}>
      <h3>{exercise.name}</h3>
      <p className="muted">
        {LOAD_TYPE_LABELS[loadType]} · {exercise.muscles.direct.map((m) => MUSCLE_LABELS[m]).join(', ') || 'no muscles mapped'}
        {exercise.muscles.indirect.length > 0 && ` · also ${exercise.muscles.indirect.map((m) => MUSCLE_LABELS[m]).join(', ')}`}
      </p>
      {used.length === 0 ? (
        <p>No sessions logged yet.</p>
      ) : (
        <>
          <p>
            <strong>{STATUS_TEXT[flag.status]}</strong>{' '}
            <span className="muted">
              ({daysInText(flag.basis)} Evidence: {flag.evidence}; {flag.algorithmVersion}.)
            </span>
          </p>
          {best && (
            <p>
              Best e1RM: <strong>{best.estimate.value.toFixed(1)} kg</strong>
              {best.estimate.range &&
                ` (${best.estimate.range[0].toFixed(1)}–${best.estimate.range[1].toFixed(1)} kg, ${RANGE_KIND_TEXT[best.estimate.rangeKind]})`}
              {best.isLowerBound && ' · lower bound'} · confidence {best.estimate.confidence} · evidence{' '}
              {best.estimate.evidence} · {dayText(best.date)}{' '}
              <span className="muted">({best.estimate.algorithmVersion})</span>
              <br />
              <span className="muted">Basis: {best.estimate.basis}</span>
            </p>
          )}
          {loadType !== 'external' && (
            <p className="muted">No e1RM for bodyweight or assisted exercises yet (M3b Q5); records are by reps and load.</p>
          )}
          {rows.length > 0 && (
            <>
              <Suspense fallback={<p>Loading chart…</p>}>
                <E1rmChart rows={rows} />
              </Suspense>
              <details>
                <summary>Show as table</summary>
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Date</th>
                        <th scope="col">Top set</th>
                        <th scope="col">e1RM (kg)</th>
                        <th scope="col">Range (kg)</th>
                        <th scope="col">Confidence</th>
                        <th scope="col">Evidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={`${r.date}-${r.setText}`}>
                          <td>{dayText(r.date)}</td>
                          <td>{r.setText}</td>
                          <td>
                            {r.isLowerBound ? '≥ ' : ''}
                            {r.e1rmKg.toFixed(1)}
                          </td>
                          <td>
                            {r.bandKg[0].toFixed(1)}–{r.bandKg[1].toFixed(1)}
                          </td>
                          <td>{r.confidence}</td>
                          <td>{r.evidence}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          )}
          <h4>Records</h4>
          {loadType !== 'bodyweight' && records.loadAtReps.length > 0 && (
            <table aria-label="Best load at each rep count">
              <thead>
                <tr>
                  <th scope="col">Reps</th>
                  <th scope="col">{loadType === 'assisted' ? 'Least assistance' : 'Best load'}</th>
                  <th scope="col">Date</th>
                </tr>
              </thead>
              <tbody>
                {records.loadAtReps.map((r) => (
                  <tr key={r.reps}>
                    <td>{r.reps}</td>
                    <td>{loadText(loadType, r.loadKg)}</td>
                    <td>{dayText(r.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <table aria-label="Most reps at each load">
            <thead>
              <tr>
                <th scope="col">Load</th>
                <th scope="col">Most reps</th>
                <th scope="col">Date</th>
              </tr>
            </thead>
            <tbody>
              {records.repsAtLoad.map((r) => (
                <tr key={r.loadKg}>
                  <td>{loadText(loadType, r.loadKg)}</td>
                  <td>{r.reps}</td>
                  <td>{dayText(r.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </article>
  );
}

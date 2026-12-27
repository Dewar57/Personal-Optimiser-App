import { lazy, Suspense } from 'react';
import {
  E1RM_DEADLIFT_EXERCISE_IDS,
  E1RM_VALIDATED_EXERCISE_IDS,
  e1rmSeries,
  exerciseRecords,
  progressFlag,
} from '../../engines/strength/index.ts';
import type { Exercise, Workout } from '../../storage/schema/strength.ts';
import type { MuscleGroup } from '../../types/strength.ts';
import { Card } from '../Card.tsx';
import { daysInText, dayText } from '../dateText.ts';
import { EvidenceText } from '../EvidenceMark.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { RANGE_KIND_TEXT } from '../rangeKind.ts';
import { e1rmRows } from './exerciseData.ts';
import { LOAD_TYPE_LABELS, loadText, MUSCLE_LABELS } from './labels.ts';

const E1rmChart = lazy(() => import('./E1rmChart.tsx'));

const STATUS_TEXT = { progressing: 'Progressing', flat: 'No new record lately', notEnoughData: 'Not enough data' } as const;

interface Props {
  exercise: Exercise | undefined;
  workouts: readonly Workout[];
  today: string;
  back?: { href: string; label: string };
}

/** Exercise detail (M3c plan §1): e1RM over time, top set per session, records, progress flag. */
export function ExerciseDetail({ exercise, workouts, today, back = { href: '#/train/library', label: 'exercises' } }: Props) {
  if (exercise === undefined) {
    return (
      <>
        <PageHeader title="Exercise" back={back} />
        <p>Exercise not found.</p>
      </>
    );
  }
  const { id, loadType } = exercise;
  const used = workouts.filter((w) => w.entries.some((e) => e.exerciseId === id));
  const rows = e1rmRows(e1rmSeries(used, id, loadType, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS));
  const records = exerciseRecords(used, id, loadType, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS);
  const flag = progressFlag(used, id, loadType, today, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS);
  const best = records.bestE1rm;
  const progressBasis = daysInText(flag.basis);
  const namesOf = (list: readonly MuscleGroup[]) => list.map((m) => MUSCLE_LABELS[m]).join(', ');
  const { direct, indirect } = exercise.muscles;
  const muscles = (namesOf(direct) || 'no muscles mapped') + (indirect.length > 0 ? ` · also ${namesOf(indirect)}` : '');

  return (
    <article aria-label={exercise.name}>
      <PageHeader title={exercise.name} detail={`${LOAD_TYPE_LABELS[loadType]} · ${muscles}`} back={back} />
      {used.length === 0 ? (
        <Card label="Progress">
          <p>No sessions logged yet.</p>
        </Card>
      ) : (
        <>
          {best && (
            <Card size="lead" title="Best e1RM">
              <p className="headline">
                <strong>{best.estimate.value.toFixed(1)}</strong> kg{best.isLowerBound && ' · lower bound'}
              </p>
              <p className="detail">
                {best.estimate.range &&
                  `${best.estimate.range[0].toFixed(1)}–${best.estimate.range[1].toFixed(1)} kg, ${RANGE_KIND_TEXT[best.estimate.rangeKind]} · `}
                confidence {best.estimate.confidence} ·{' '}
                <EvidenceText of={[{ evidence: best.estimate.evidence, reason: `${best.estimate.basis}.` }]} />
              </p>
              <p className="detail">
                {dayText(best.date)} · {best.estimate.algorithmVersion}
              </p>
            </Card>
          )}
          <Card title="Progress">
            <p>
              <strong>{STATUS_TEXT[flag.status]}</strong> · <EvidenceText of={[{ evidence: flag.evidence, reason: progressBasis }]} />
            </p>
            <p className="detail">
              {progressBasis} ({flag.algorithmVersion})
            </p>
            {loadType !== 'external' && (
              <p className="detail">No e1RM for bodyweight or assisted exercises yet (M3b Q5); records are by reps and load.</p>
            )}
          </Card>
          {rows.length > 0 && (
            <Card title="Estimated 1RM">
              <Suspense fallback={<p>Loading chart…</p>}>
                <E1rmChart rows={rows} />
              </Suspense>
              <details>
                <summary>Show as table</summary>
                <div className="wide-table">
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
            </Card>
          )}
          <Card title="Records">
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
          </Card>
        </>
      )}
    </article>
  );
}

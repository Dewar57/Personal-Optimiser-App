import { useState } from 'react';
import { offerUndo } from '../../app/undo.ts';
import { navigate } from '../../app/useHashRoute.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createWorkoutRepo } from '../../storage/repos/workoutRepo.ts';
import type { Exercise, Workout } from '../../storage/schema/strength.ts';
import { SET_TYPES, type Effort, type SetType } from '../../types/strength.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { DateField } from '../DateField.tsx';
import { dayText, dayTimeText } from '../dateText.ts';
import { PageHeader } from '../PageHeader.tsx';
import { buildEditedWorkout, toForm, type SetForm } from './historyForm.ts';
import { loadText } from './labels.ts';

const TYPE_TEXT: Record<SetType, string> = { working: 'Working', warmup: 'Warm-up', drop: 'Drop' };

function effortText(e: Effort): string {
  if (e === null) return '—';
  return `${e.kind.toUpperCase()} ${String(e.value)}`;
}

/** Workouts by date, newest first (M3c plan §1). */
export function History({ workouts, exercises }: { workouts: readonly Workout[]; exercises: readonly Exercise[] }) {
  const names = new Map(exercises.map((e) => [e.id, e.name]));
  const list = [...workouts].reverse();
  if (list.length === 0) {
    return (
      <Card label="History">
        <p className="muted">No workouts yet.</p>
      </Card>
    );
  }
  return list.map((w) => {
    const sets = w.entries.reduce((n, e) => n + e.sets.filter((s) => s.type !== 'warmup').length, 0);
    const when = dayTimeText(w.date, w.startTime);
    const what = `${String(sets)} set${sets === 1 ? '' : 's'}${w.source === 'hevy-csv' ? ' · imported from Hevy' : ''}`;
    return (
      <Card key={w.id} label={when}>
        <RowList>
          <Row
            title={<strong>{when}</strong>}
            detail={
              <>
                {what}
                <br />
                {w.entries.map((e) => names.get(e.exerciseId) ?? '?').join(', ')}
              </>
            }
            href={`#/train/history/${w.id}`}
          />
        </RowList>
      </Card>
    );
  });
}

const BACK = { href: '#/train/history', label: 'history' };

interface DetailProps {
  db: PoeDb;
  workout: Workout | undefined;
  exercises: readonly Exercise[];
}

/** One workout: view, edit sets, or delete. */
export function WorkoutDetail({ db, workout, exercises }: DetailProps) {
  /** The workout as it was when *Edit* was tapped; null when not editing. */
  const [editing, setEditing] = useState<Workout | null>(null);
  const [date, setDate] = useState('');
  const [sets, setSets] = useState<SetForm[][]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const repo = createWorkoutRepo(db);
  const stopEditing = (text: string | null) => {
    setErrors([]);
    setEditing(null);
    setMessage(text);
  };
  const { save: put, question } = useAskBeforeOverwriting<Workout, Workout>({
    write: (w, edit) => repo.put(w, edit),
    onSaved: () => {
      stopEditing('Workout saved.');
    },
    onTakeOther: () => {
      stopEditing('Nothing saved. The other version of this workout stays.');
    },
    onError: (error) => {
      setErrors([String(error)]);
    },
  });

  // While editing, a version that sync brings in must not mix with the form.
  const w = editing ?? workout;
  if (w === undefined) {
    return (
      <>
        <PageHeader title="Workout" back={BACK} />
        <p>Workout not found.</p>
      </>
    );
  }
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const setField = (i: number, j: number, patch: Partial<SetForm>) => {
    setSets((all) => all.map((list, a) => (a === i ? list.map((s, b) => (b === j ? { ...s, ...patch } : s)) : list)));
  };

  async function save(w: Workout) {
    const result = buildEditedWorkout(w, date, sets);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    await put(result.workout, w);
  }

  async function remove(w: Workout) {
    try {
      offerUndo(`the workout of ${dayText(w.date)}`, await repo.delete(w.id));
    } catch (error) {
      setErrors([String(error)]);
      return;
    }
    navigate('#/train/history');
  }

  return (
    <article aria-label={`Workout ${dayText(w.date)}`}>
      <PageHeader
        title={`${dayTimeText(w.date, w.startTime)}${w.endTime ? `–${w.endTime}` : ''}`}
        detail={w.source === 'hevy-csv' ? 'Imported from Hevy.' : undefined}
        back={BACK}
      />
      {message && <p role="status">{message}</p>}
      {editing && (
        <p>
          Date <DateField label="Date" value={date} onChange={setDate} />
        </p>
      )}
      {w.entries.map((entry, i) => {
        const ex = byId.get(entry.exerciseId);
        const name = ex?.name ?? entry.exerciseId;
        const loadType = ex?.loadType ?? 'external';
        const inGroup = (entry.supersetGroup ?? null) !== null;
        return (
          <section
            key={`${entry.exerciseId}-${String(i)}`}
            aria-label={name}
            className={inGroup ? 'card superset' : 'card'}
          >
            <h3 className="link-title">
              <a href={`#/train/exercise/${entry.exerciseId}/history/${w.id}`}>{name}</a>
              {inGroup && <span className="detail"> · superset</span>}
            </h3>
            {entry.note && <p className="muted">{entry.note}</p>}
            {editing ? (
              (sets[i] ?? []).map((f, j) => {
                const label = `set ${String(j + 1)}, ${name}`;
                return (
                  <p key={j} className="set-form">
                    <select
                      aria-label={`Type, ${label}`}
                      value={f.type}
                      onChange={(e) => {
                        setField(i, j, { type: e.target.value as SetType });
                      }}
                    >
                      {SET_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {TYPE_TEXT[t]}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label={`Load kg, ${label}`}
                      inputMode="decimal"
                      size={5}
                      value={f.load}
                      onChange={(e) => {
                        setField(i, j, { load: e.target.value });
                      }}
                    />
                    <input
                      aria-label={`Reps, ${label}`}
                      inputMode="numeric"
                      size={3}
                      value={f.reps}
                      onChange={(e) => {
                        setField(i, j, { reps: e.target.value });
                      }}
                    />
                    <select
                      aria-label={`Effort kind, ${label}`}
                      value={f.effortKind}
                      onChange={(e) => {
                        setField(i, j, { effortKind: e.target.value as SetForm['effortKind'] });
                      }}
                    >
                      <option value="">no effort</option>
                      <option value="rir">RIR</option>
                      <option value="rpe">RPE</option>
                    </select>
                    <input
                      aria-label={`Effort, ${label}`}
                      inputMode="decimal"
                      size={3}
                      value={f.effort}
                      onChange={(e) => {
                        setField(i, j, { effort: e.target.value });
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${label}`}
                      onClick={() => {
                        setSets((all) => all.map((list, a) => (a === i ? list.filter((_, b) => b !== j) : list)));
                      }}
                    >
                      Remove
                    </button>
                  </p>
                );
              })
            ) : (
              <table>
                <thead>
                  <tr>
                    <th scope="col">Set</th>
                    <th scope="col">Load</th>
                    <th scope="col">Reps</th>
                    <th scope="col">Effort</th>
                  </tr>
                </thead>
                <tbody>
                  {entry.sets.map((s, j) => (
                    <tr key={j}>
                      <td>{s.type === 'working' ? String(j + 1) : TYPE_TEXT[s.type]}</td>
                      <td>{loadText(loadType, s.loadKg)}</td>
                      <td>{s.reps}</td>
                      <td>{effortText(s.effort)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        );
      })}
      {errors.length > 0 && (
        <ul role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <p className="button-row">
        {editing ? (
          <>
            <button type="button" className="primary" onClick={() => void save(w)}>
              Save changes
            </button>
            <button
              type="button"
              onClick={() => {
                stopEditing(null);
              }}
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setEditing(w);
              setDate(w.date);
              setSets(w.entries.map((e) => e.sets.map(toForm)));
              setMessage(null);
            }}
          >
            Edit
          </button>
        )}
        <button type="button" onClick={() => void remove(w)}>
          Delete workout
        </button>
      </p>
      <ChangedDialog what={`the workout of ${dayText(w.date)}`} question={question} />
    </article>
  );
}

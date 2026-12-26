import { useState } from 'react';
import { navigate } from '../../app/useHashRoute.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createWorkoutRepo } from '../../storage/repos/workoutRepo.ts';
import type { Exercise, Workout } from '../../storage/schema/strength.ts';
import { SET_TYPES, type Effort, type SetType } from '../../types/strength.ts';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { buildEditedWorkout, toForm, type SetForm } from './historyForm.ts';
import { loadText } from './labels.ts';
import { dayTimeText } from '../dateText.ts';

const TYPE_TEXT: Record<SetType, string> = { working: 'Working', warmup: 'Warm-up', drop: 'Drop' };

function effortText(e: Effort): string {
  if (e === null) return '—';
  return `${e.kind.toUpperCase()} ${String(e.value)}`;
}

/** Workouts by date, newest first (M3c plan §1). */
export function History({ workouts, exercises }: { workouts: readonly Workout[]; exercises: readonly Exercise[] }) {
  const names = new Map(exercises.map((e) => [e.id, e.name]));
  const list = [...workouts].reverse();
  return (
    <div>
      <h3>History</h3>
      {list.length === 0 && <p className="muted">No workouts yet.</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {list.map((w) => {
          const sets = w.entries.reduce((n, e) => n + e.sets.filter((s) => s.type !== 'warmup').length, 0);
          return (
            <li key={w.id} style={{ borderBottom: '1px solid var(--grid)', padding: '0.5rem 0' }}>
              <a href={`#/train/history/${w.id}`}>
                <strong>{dayTimeText(w.date, w.startTime)}</strong>
              </a>{' '}
              <span className="muted">
                · {sets} set{sets === 1 ? '' : 's'}
                {w.source === 'hevy-csv' && ' · imported from Hevy'}
              </span>
              <br />
              <span className="muted">{w.entries.map((e) => names.get(e.exerciseId) ?? '?').join(', ')}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface DetailProps {
  db: PoeDb;
  workout: Workout | undefined;
  exercises: readonly Exercise[];
}

/** One workout: view, edit sets, or delete. */
export function WorkoutDetail({ db, workout, exercises }: DetailProps) {
  /** The workout as it was when *Edit* was tapped; null when not editing. */
  const [editing, setEditing] = useState<Workout | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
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
      <p>
        Workout not found. <a href="#/train/history">Back to history</a>
      </p>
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

  return (
    <article aria-label={`Workout ${w.date}`}>
      <h3>
        {dayTimeText(w.date, w.startTime)}
        {w.endTime && `–${w.endTime}`}
      </h3>
      {w.source === 'hevy-csv' && <p className="muted">Imported from Hevy.</p>}
      {message && <p role="status">{message}</p>}
      {editing && (
        <label>
          Date{' '}
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
            }}
          />
        </label>
      )}
      {w.entries.map((entry, i) => {
        const ex = byId.get(entry.exerciseId);
        const name = ex?.name ?? entry.exerciseId;
        const loadType = ex?.loadType ?? 'external';
        const inGroup = (entry.supersetGroup ?? null) !== null;
        return (
          <section key={`${entry.exerciseId}-${String(i)}`} aria-label={name} className={inGroup ? 'superset' : undefined}>
            <h4 style={{ marginBottom: '0.25rem' }}>
              <a href={`#/train/exercise/${entry.exerciseId}`}>{name}</a>
              {inGroup && <span className="muted"> · superset</span>}
            </h4>
            {entry.note && <p className="muted">{entry.note}</p>}
            {editing ? (
              (sets[i] ?? []).map((f, j) => {
                const label = `set ${String(j + 1)}, ${name}`;
                return (
                  <p key={j} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', margin: '0.25rem 0' }}>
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
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
        {editing ? (
          <>
            <button type="button" onClick={() => void save(w)}>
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
        {confirmDelete ? (
          <button
            type="button"
            onClick={() => {
              void repo.delete(w.id).then(() => {
                navigate('#/train/history');
              });
            }}
          >
            Confirm delete
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setConfirmDelete(true);
            }}
          >
            Delete workout
          </button>
        )}
      </p>
      <p>
        <a href="#/train/history">Back to history</a>
      </p>
      <ChangedDialog what={`the workout of ${w.date}`} question={question} />
    </article>
  );
}

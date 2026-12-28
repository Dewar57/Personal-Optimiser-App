import { useState, type SyntheticEvent } from 'react';
import { offerUndo } from '../../app/undo.ts';
import { EVIDENCE, sourcesText } from '../../evidence/rules.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { useExercises } from '../../hooks/useStore.ts';
import type { EditBase } from '../../storage/changedMeanwhile.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createExerciseRepo } from '../../storage/repos/exerciseRepo.ts';
import type { Exercise } from '../../storage/schema/strength.ts';
import { ValidationError } from '../../storage/validation.ts';
import { LOAD_TYPES, MUSCLE_GROUPS, type LoadType, type MuscleGroup } from '../../types/strength.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { LOAD_TYPE_LABELS, MUSCLE_LABELS, newExercise } from './labels.ts';

const errorText = (e: unknown): string =>
  e instanceof ValidationError ? e.issues.map((i) => i.message).join('; ') : String(e);

function muscleText(e: Exercise): string {
  const direct = e.muscles.direct.map((m) => MUSCLE_LABELS[m]).join(', ');
  const indirect = e.muscles.indirect.map((m) => MUSCLE_LABELS[m]).join(', ');
  if (!direct && !indirect) return 'no muscles mapped';
  return indirect ? `${direct || '—'} · also ${indirect}` : direct;
}

interface EditorProps {
  initial: Exercise;
  isNew: boolean;
  onSave: (e: Exercise, edit: EditBase<Exercise>) => Promise<void>;
  /** After saving, or after taking the version from another device. */
  onDone: (message: string) => void;
  onCancel: () => void;
}

/** Add or edit an exercise. Muscle mappings are conventions (M3b Q4), so all are editable. */
export function ExerciseEditor({ initial, isNew, onSave, onDone, onCancel }: EditorProps) {
  const [name, setName] = useState(initial.name);
  const [loadType, setLoadType] = useState<LoadType>(initial.loadType);
  const [direct, setDirect] = useState<MuscleGroup[]>(initial.muscles.direct);
  const [indirect, setIndirect] = useState<MuscleGroup[]>(initial.muscles.indirect);
  const [rest, setRest] = useState(initial.restSec == null ? '' : String(initial.restSec));
  const [error, setError] = useState<string | null>(null);

  const toggle = (m: MuscleGroup, kind: 'direct' | 'indirect') => {
    const [list, setList, other, setOther] =
      kind === 'direct' ? [direct, setDirect, indirect, setIndirect] : [indirect, setIndirect, direct, setDirect];
    if (list.includes(m)) setList(list.filter((x) => x !== m));
    else {
      setList(MUSCLE_GROUPS.filter((x) => x === m || list.includes(x)));
      setOther(other.filter((x) => x !== m));
    }
  };

  const { save, question } = useAskBeforeOverwriting<Exercise, Exercise>({
    write: onSave,
    onSaved: (e) => {
      onDone(`Saved ${e.name}.`);
    },
    onTakeOther: () => {
      onDone(`Nothing saved. The other version of ${initial.name} stays.`);
    },
    onError: (err) => {
      setError(errorText(err));
    },
  });

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    const restSec = rest.trim() === '' ? null : Number(rest.trim());
    if (restSec !== null && !Number.isInteger(restSec)) {
      setError('Rest must be whole seconds, or empty for the default.');
      return;
    }
    await save(
      { ...initial, name: name.trim(), loadType, muscles: { direct, indirect }, restSec },
      isNew ? null : initial,
    );
  }

  return (
    <form
      className="card"
      onSubmit={(e) => void submit(e)}
      aria-label={isNew ? 'New exercise' : `Edit ${initial.name}`}
      noValidate
    >
      <h3>{isNew ? 'New exercise' : `Edit ${initial.name}`}</h3>
      <label style={{ display: 'block', margin: '0.5rem 0' }}>
        Name{' '}
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
          }}
        />
      </label>
      <label style={{ display: 'block', margin: '0.5rem 0' }}>
        Load{' '}
        <select
          value={loadType}
          onChange={(e) => {
            setLoadType(e.target.value as LoadType);
          }}
        >
          {LOAD_TYPES.map((t) => (
            <option key={t} value={t}>
              {LOAD_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </label>
      <label style={{ display: 'block', margin: '0.5rem 0' }}>
        Rest after a set (s){' '}
        <input
          inputMode="numeric"
          size={4}
          placeholder="default"
          value={rest}
          onChange={(e) => {
            setRest(e.target.value);
          }}
        />{' '}
        <span className="muted">Empty uses the default from Settings → Training; a routine can set its own.</span>
      </label>
      <table>
        <thead>
          <tr>
            <th scope="col">Muscle</th>
            <th scope="col">Direct</th>
            <th scope="col">Indirect</th>
          </tr>
        </thead>
        <tbody>
          {MUSCLE_GROUPS.map((m) => (
            <tr key={m}>
              <th scope="row">{MUSCLE_LABELS[m]}</th>
              <td>
                <input
                  type="checkbox"
                  aria-label={`${MUSCLE_LABELS[m]} direct`}
                  checked={direct.includes(m)}
                  onChange={() => {
                    toggle(m, 'direct');
                  }}
                />
              </td>
              <td>
                <input
                  type="checkbox"
                  aria-label={`${MUSCLE_LABELS[m]} indirect`}
                  checked={indirect.includes(m)}
                  onChange={() => {
                    toggle(m, 'indirect');
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        {`${EVIDENCE.volumeCounting.sentence} toward weekly volume (${sourcesText('volumeCounting')}, ${EVIDENCE.volumeCounting.level}).`}
      </p>
      {error && <p role="alert">{error}</p>}
      <p className="button-row">
        <button type="submit" className="primary">
          Save exercise
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </p>
      <ChangedDialog what={`the exercise ${initial.name}`} question={question} />
    </form>
  );
}

interface LibraryProps {
  db: PoeDb;
  newId?: () => string;
}

export function Library({ db, newId = () => crypto.randomUUID() }: LibraryProps) {
  const exercises = useExercises(db);
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState<{ exercise: Exercise; isNew: boolean } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const repo = createExerciseRepo(db);

  if (exercises.status === 'loading') return <p>Loading…</p>;
  if (exercises.status === 'error') return <p role="alert">Could not read the exercises.</p>;

  const q = query.trim().toLocaleLowerCase('en');
  const shown = exercises.value.filter(
    (e) => (showArchived || !e.archived) && (q === '' || e.name.toLocaleLowerCase('en').includes(q)),
  );

  if (editing) {
    return (
      <ExerciseEditor
        initial={editing.exercise}
        isNew={editing.isNew}
        onCancel={() => {
          setEditing(null);
        }}
        onSave={(e, edit) => repo.put(e, edit)}
        onDone={(text) => {
          setEditing(null);
          setMessage(text);
        }}
      />
    );
  }

  async function remove(e: Exercise) {
    try {
      offerUndo(e.name, await repo.delete(e.id));
      setMessage(null);
    } catch (err) {
      setMessage(`${e.name}: ${errorText(err)}`);
    }
  }

  return (
    <>
      <Card label="Find an exercise">
        <p className="button-row">
          <label>
            Search{' '}
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => {
                setShowArchived(e.target.checked);
              }}
            />{' '}
            Show archived
          </label>
          <button
            type="button"
            onClick={() => {
              setEditing({ exercise: newExercise(newId()), isNew: true });
            }}
          >
            Add exercise
          </button>
        </p>
        {message && <p role="status">{message}</p>}
        {shown.length === 0 && <p>No exercises match.</p>}
      </Card>
      <ul className="cards" aria-label="Exercises">
        {shown.map((e) => (
          <li key={e.id} className="card">
            <h3 className="link-title">
              <a href={`#/train/exercise/${e.id}`}>{e.name}</a>
              {e.archived && <span className="detail"> · archived</span>}
            </h3>
            <p className="detail">
              {LOAD_TYPE_LABELS[e.loadType]} · {muscleText(e)}
              {e.restSec != null && ` · rest ${String(e.restSec)} s`}
            </p>
            <p className="button-row">
              <button
                type="button"
                aria-label={`Edit ${e.name}`}
                onClick={() => {
                  setEditing({ exercise: e, isNew: false });
                }}
              >
                Edit
              </button>
              <button
                type="button"
                aria-label={`${e.archived ? 'Unarchive' : 'Archive'} ${e.name}`}
                onClick={() => void repo.setArchived(e.id, !e.archived)}
              >
                {e.archived ? 'Unarchive' : 'Archive'}
              </button>
              <button type="button" aria-label={`Delete ${e.name}`} onClick={() => void remove(e)}>
                Delete
              </button>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

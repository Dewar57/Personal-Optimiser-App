import { useState, type SyntheticEvent } from 'react';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import type { EditBase } from '../../storage/changedMeanwhile.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createRoutineRepo } from '../../storage/repos/routineRepo.ts';
import type { StrengthSettings } from '../../storage/schema/settings.ts';
import { ROUTINE_SCHEMA_VERSION, type Exercise, type Routine } from '../../storage/schema/strength.ts';
import { ValidationError } from '../../storage/validation.ts';
import { ChangedDialog } from '../ChangedDialog.tsx';
import {
  buildRoutine,
  formFromRoutine,
  itemsLeaveSuperset,
  itemsMove,
  itemsSupersetWithNext,
  newItem,
  type ItemForm,
  type RoutineForm,
} from './routineForm.ts';

interface EditorProps {
  initial: Routine;
  isNew: boolean;
  exercises: readonly Exercise[];
  settings: StrengthSettings;
  onSave: (r: Routine, edit: EditBase<Routine>) => Promise<void>;
  /** After saving, or after taking the version from another device. */
  onDone: (message: string) => void;
  onCancel: () => void;
}

const FIELD = { width: '3.5rem' } as const;

function RoutineEditor({ initial, isNew, exercises, settings, onSave, onDone, onCancel }: EditorProps) {
  const [form, setForm] = useState<RoutineForm>(() => formFromRoutine(initial, settings.effortInput));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const names = new Map(exercises.map((e) => [e.id, e.name]));
  const exerciseRest = new Map(exercises.map((e) => [e.id, e.restSec ?? null]));
  const effortLabel = settings.effortInput === 'rpe' ? 'RPE' : 'RIR';

  const setItems = (items: ItemForm[]) => {
    setForm((f) => ({ ...f, items }));
  };
  const setItem = (k: number, patch: Partial<ItemForm>) => {
    setForm((f) => ({ ...f, items: f.items.map((i, j) => (j === k ? { ...i, ...patch } : i)) }));
  };

  const { save, question } = useAskBeforeOverwriting<Routine, Routine>({
    write: onSave,
    onSaved: (r) => {
      onDone(`Saved ${r.name}.`);
    },
    onTakeOther: () => {
      onDone(`Nothing saved. The other version of ${initial.name} stays.`);
    },
    onError: (err) => {
      setErrors({ '': err instanceof ValidationError ? err.issues.map((i) => i.message).join('; ') : String(err) });
    },
  });

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    const result = buildRoutine(form, settings.effortInput);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    await save(result.routine, isNew ? null : initial);
  }

  const q = search.trim().toLocaleLowerCase('en');
  const matches =
    q === '' ? [] : exercises.filter((e) => !e.archived && e.name.toLocaleLowerCase('en').includes(q)).slice(0, 8);
  const err = (key: string) =>
    errors[key] && (
      <span role="alert" style={{ display: 'block', color: 'crimson' }}>
        {errors[key]}
      </span>
    );

  return (
    <form onSubmit={(e) => void submit(e)} aria-label="Routine" noValidate>
      <label style={{ display: 'block', margin: '0.5rem 0' }}>
        Routine name{' '}
        <input
          value={form.name}
          onChange={(e) => {
            setForm((f) => ({ ...f, name: e.target.value }));
          }}
        />
      </label>
      {err('name')}
      {form.items.map((item, k) => {
        const name = names.get(item.exerciseId) ?? item.exerciseId;
        const inGroup = item.supersetGroup !== null;
        const p = `items.${String(k)}`;
        return (
          <fieldset
            key={`${item.exerciseId}-${String(k)}`}
            className={inGroup ? 'superset' : undefined}
            style={{ margin: '0.5rem 0' }}
          >
            <legend>
              {name}
              {inGroup && <span className="muted"> · superset</span>}
            </legend>
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <label>
                Sets{' '}
                <input
                  aria-label={`Sets, ${name}`}
                  inputMode="numeric"
                  style={FIELD}
                  value={item.sets}
                  onChange={(e) => {
                    setItem(k, { sets: e.target.value });
                  }}
                />
              </label>
              <label>
                Reps{' '}
                <input
                  aria-label={`Reps from, ${name}`}
                  inputMode="numeric"
                  style={FIELD}
                  value={item.repsMin}
                  onChange={(e) => {
                    setItem(k, { repsMin: e.target.value });
                  }}
                />
                {' – '}
                <input
                  aria-label={`Reps to, ${name}`}
                  inputMode="numeric"
                  style={FIELD}
                  value={item.repsMax}
                  onChange={(e) => {
                    setItem(k, { repsMax: e.target.value });
                  }}
                />
              </label>
              <label>
                {effortLabel}{' '}
                <input
                  aria-label={`Target ${effortLabel}, ${name}`}
                  inputMode="decimal"
                  style={FIELD}
                  value={item.target}
                  onChange={(e) => {
                    setItem(k, { target: e.target.value });
                  }}
                />
              </label>
              <label>
                Rest s{' '}
                <input
                  aria-label={`Rest seconds, ${name}`}
                  inputMode="numeric"
                  style={FIELD}
                  placeholder={String(exerciseRest.get(item.exerciseId) ?? settings.defaultRestSec)}
                  value={item.restSec}
                  onChange={(e) => {
                    setItem(k, { restSec: e.target.value });
                  }}
                />
              </label>
            </span>
            {err(`${p}.sets`)}
            {err(`${p}.repsMin`)}
            {err(`${p}.repsMax`)}
            {err(`${p}.targetRir`)}
            {err(`${p}.restSec`)}
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginTop: '0.25rem' }}>
              {k + 1 < form.items.length && form.items[k + 1]?.supersetGroup !== (item.supersetGroup ?? -1) && (
                <button
                  type="button"
                  aria-label={`Superset ${name} with next`}
                  onClick={() => {
                    setItems(itemsSupersetWithNext(form.items, k));
                  }}
                >
                  Superset with next
                </button>
              )}
              {inGroup && (
                <button
                  type="button"
                  aria-label={`Leave superset, ${name}`}
                  onClick={() => {
                    setItems(itemsLeaveSuperset(form.items, k));
                  }}
                >
                  Leave superset
                </button>
              )}
              <button
                type="button"
                aria-label={`Move up, ${name}`}
                disabled={k === 0}
                onClick={() => {
                  setItems(itemsMove(form.items, k, -1));
                }}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Move down, ${name}`}
                disabled={k === form.items.length - 1}
                onClick={() => {
                  setItems(itemsMove(form.items, k, 1));
                }}
              >
                ↓
              </button>
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() => {
                  setItems(form.items.filter((_, j) => j !== k));
                }}
              >
                Remove
              </button>
            </span>
          </fieldset>
        );
      })}
      <label>
        Add exercise{' '}
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
          }}
        />
      </label>
      <span style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', margin: '0.25rem 0' }}>
        {matches.map((e) => (
          <button
            key={e.id}
            type="button"
            aria-label={`Add ${e.name}`}
            onClick={() => {
              setItems([...form.items, newItem(e.id)]);
              setSearch('');
            }}
          >
            {e.name}
          </button>
        ))}
      </span>
      {err('')}
      {err('items')}
      <p style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">Save routine</button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </p>
      <ChangedDialog what={`the routine ${initial.name}`} question={question} />
    </form>
  );
}

interface Props {
  db: PoeDb;
  routines: readonly Routine[];
  exercises: readonly Exercise[];
  settings: StrengthSettings;
  newId: () => string;
}

/** Routines (M3c plan §1): ordered exercises with planned sets, reps range, effort target and rest. */
export function Routines({ db, routines, exercises, settings, newId }: Props) {
  const [editing, setEditing] = useState<{ routine: Routine; isNew: boolean } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const repo = createRoutineRepo(db);
  const names = new Map(exercises.map((e) => [e.id, e.name]));

  if (editing) {
    return (
      <RoutineEditor
        initial={editing.routine}
        isNew={editing.isNew}
        exercises={exercises}
        settings={settings}
        onCancel={() => {
          setEditing(null);
        }}
        onSave={(r, edit) => repo.put(r, edit)}
        onDone={(text) => {
          setEditing(null);
          setMessage(text);
        }}
      />
    );
  }

  return (
    <div>
      <h3>Routines</h3>
      <p>
        <button
          type="button"
          onClick={() => {
            const routine: Routine = { id: newId(), name: '', archived: false, items: [], schemaVersion: ROUTINE_SCHEMA_VERSION };
            setEditing({ routine, isNew: true });
          }}
        >
          New routine
        </button>
      </p>
      {message && <p role="status">{message}</p>}
      {routines.length === 0 && <p className="muted">No routines yet.</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {routines.map((r) => (
          <li key={r.id} style={{ borderBottom: '1px solid var(--grid)', padding: '0.5rem 0' }}>
            <strong>{r.name}</strong>
            {r.archived && <span className="muted"> · archived</span>}
            <br />
            <span className="muted">
              {r.items
                .map(
                  (i) =>
                    `${names.get(i.exerciseId) ?? '?'} ${String(i.sets)}×${String(i.repsMin)}–${String(i.repsMax)}`,
                )
                .join(', ')}
            </span>
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.25rem' }}>
              <button
                type="button"
                aria-label={`Edit ${r.name}`}
                onClick={() => {
                  setEditing({ routine: r, isNew: false });
                }}
              >
                Edit
              </button>
              <button
                type="button"
                aria-label={`${r.archived ? 'Unarchive' : 'Archive'} ${r.name}`}
                onClick={() => void repo.put({ ...r, archived: !r.archived })}
              >
                {r.archived ? 'Unarchive' : 'Archive'}
              </button>
              {confirmDelete === r.id ? (
                <button
                  type="button"
                  aria-label={`Confirm delete ${r.name}`}
                  onClick={() => {
                    void repo.delete(r.id).then(() => {
                      setMessage(`Deleted ${r.name}.`);
                    });
                    setConfirmDelete(null);
                  }}
                >
                  Confirm delete
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`Delete ${r.name}`}
                  onClick={() => {
                    setConfirmDelete(r.id);
                  }}
                >
                  Delete
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

import { useState, type ChangeEvent } from 'react';
import { planHevyImport, suggestChoices, type ExerciseChoice, type HevyImportPlan } from '../../adapters/hevy-csv/map.ts';
import { parseHevyCsv, type HevyIssue, type HevyRow } from '../../adapters/hevy-csv/parse.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { applyHevyImport, readHevyNames } from '../../storage/hevyImport.ts';
import { createExerciseRepo } from '../../storage/repos/exerciseRepo.ts';
import { createWorkoutRepo } from '../../storage/repos/workoutRepo.ts';
import type { Exercise } from '../../storage/schema/strength.ts';
import { seedExercisesIfEmpty } from '../../storage/seed/exercises.ts';
import { LOAD_TYPES, type LoadType } from '../../types/strength.ts';
import { Card } from '../Card.tsx';
import { deviceTimeZone } from '../download.ts';
import { dayText } from '../dateText.ts';
import { LOAD_TYPE_LABELS } from '../train/labels.ts';

interface Loaded {
  fileName: string;
  rows: HevyRow[];
  parseIssues: HevyIssue[];
  exercises: Exercise[];
  existingIds: Set<string>;
  choices: Map<string, ExerciseChoice>;
}

const MAX_ISSUES_SHOWN = 50;
const NEW = '__new__';

interface Props {
  db?: PoeDb;
  timeZone?: string;
  newId?: () => string;
  onChanged?: () => void;
}

/** Hevy CSV import (D23, M3c plan §5): parse → preview → map names → import. Nothing is written before Import. */
export function HevyImport({ db = getDb(), timeZone = deviceTimeZone(), newId = () => crypto.randomUUID(), onChanged }: Props) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) return;
    setMessage(null);
    const parsed = parseHevyCsv(await file.text());
    if (!parsed.ok) {
      setLoaded(null);
      setMessage(parsed.reason);
      return;
    }
    await seedExercisesIfEmpty(db);
    const exercises = await createExerciseRepo(db).all();
    const existingIds = new Set((await createWorkoutRepo(db).all()).map((w) => w.id));
    const choices = suggestChoices(parsed.rows, exercises, await readHevyNames(db));
    setLoaded({ fileName: file.name, rows: parsed.rows, parseIssues: parsed.issues, exercises, existingIds, choices });
  }

  // The plan is recomputed from the choices; ids of new exercises are fixed on Import.
  const preview = (l: Loaded): HevyImportPlan =>
    planHevyImport({
      rows: l.rows,
      choices: l.choices,
      exercises: l.exercises,
      existingWorkoutIds: l.existingIds,
      timeZone,
      newId: () => 'preview',
    });

  async function runImport(l: Loaded) {
    const plan = planHevyImport({
      rows: l.rows,
      choices: l.choices,
      exercises: l.exercises,
      existingWorkoutIds: l.existingIds,
      timeZone,
      newId,
    });
    try {
      const done = await applyHevyImport(db, plan);
      setLoaded(null);
      setMessage(
        `Imported ${String(done.workouts)} workouts and ${String(plan.importedSets)} sets; added ${String(done.exercises)} exercises. ` +
          (done.exercises > 0 ? 'Map their muscles in Train → Exercises so they count toward weekly volume.' : ''),
      );
      onChanged?.();
    } catch (e) {
      setMessage(`Nothing was imported: ${String(e)}`);
    }
  }

  const setChoice = (name: string, choice: ExerciseChoice) => {
    setLoaded((l) => (l === null ? l : { ...l, choices: new Map(l.choices).set(name, choice) }));
  };

  const plan = loaded === null ? null : preview(loaded);
  const issues = loaded === null || plan === null ? [] : [...loaded.parseIssues, ...plan.issues];
  const sets = (name: string) => loaded?.rows.filter((r) => r.exerciseTitle === name).length ?? 0;
  const dates = loaded?.rows.map((r) => r.date).sort() ?? [];
  const active = loaded?.exercises.filter((e) => !e.archived) ?? [];

  return (
    <Card label="Hevy import" title="Hevy workouts">
      <p className="muted">
        In Hevy: Profile → Settings → Export &amp; Import Data → Export workouts. The file stays on this device.
      </p>
      <label>
        Hevy CSV file{' '}
        <input type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e)} />
      </label>
      {message && <p role="status">{message}</p>}
      {loaded && plan && (
        <div>
          <h4>Preview: {loaded.fileName}</h4>
          <p>
            {plan.workouts.length} new workouts, {plan.importedSets} sets
            {dates.length > 0 && ` (${dayText(dates[0] ?? '')} to ${dayText(dates.at(-1) ?? '')})`}
            {plan.alreadyImported > 0 && `; ${String(plan.alreadyImported)} already imported, kept as they are`}.
          </p>
          <p className="muted">
            Hevy gives times without a time zone; they are read as {timeZone} (assumed). Workouts logged while travelling
            keep the clock time Hevy shows.
          </p>
          <h5>Exercises</h5>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th scope="col">In Hevy</th>
                  <th scope="col">Sets</th>
                  <th scope="col">Import as</th>
                </tr>
              </thead>
              <tbody>
                {[...loaded.choices.entries()].map(([name, choice]) => (
                  <tr key={name}>
                    <td>{name}</td>
                    <td>{sets(name)}</td>
                    <td style={{ textAlign: 'left', whiteSpace: 'normal' }}>
                      <select
                        aria-label={`Import ${name} as`}
                        value={choice.kind === 'existing' ? choice.exerciseId : NEW}
                        onChange={(e) => {
                          setChoice(
                            name,
                            e.target.value === NEW
                              ? { kind: 'new', name, loadType: 'external' }
                              : { kind: 'existing', exerciseId: e.target.value },
                          );
                        }}
                      >
                        <option value={NEW}>New exercise "{name}"</option>
                        {active.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name}
                          </option>
                        ))}
                      </select>
                      {choice.kind === 'new' && (
                        <select
                          aria-label={`Load type of ${name}`}
                          value={choice.loadType}
                          onChange={(e) => {
                            setChoice(name, { ...choice, loadType: e.target.value as LoadType });
                          }}
                        >
                          {LOAD_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {LOAD_TYPE_LABELS[t]}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">
            Names are matched by their words ("Bench Press (Barbell)" = "Barbell bench press"); your choices are remembered
            for the next import. New exercises start with no muscles mapped.
          </p>
          {issues.length > 0 && (
            <>
              <h5>Not imported or not stored ({issues.length})</h5>
              <ul>
                {issues.slice(0, MAX_ISSUES_SHOWN).map((i, k) => (
                  <li key={k}>
                    {i.row > 0 && `Row ${String(i.row)}: `}
                    {i.reason}
                  </li>
                ))}
              </ul>
              {issues.length > MAX_ISSUES_SHOWN && <p className="muted">…and {issues.length - MAX_ISSUES_SHOWN} more.</p>}
            </>
          )}
          <p style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" disabled={plan.workouts.length === 0} onClick={() => void runImport(loaded)}>
              Import {plan.workouts.length} workouts
            </button>
            <button
              type="button"
              onClick={() => {
                setLoaded(null);
                setMessage('Import cancelled. Nothing was written.');
              }}
            >
              Cancel
            </button>
          </p>
        </div>
      )}
    </Card>
  );
}

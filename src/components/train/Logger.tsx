import { useMemo, useRef, useState } from 'react';
import { E1RM_DEADLIFT_EXERCISE_IDS, E1RM_VALIDATED_EXERCISE_IDS, previousSets } from '../../engines/strength/index.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createDraftRepo } from '../../storage/repos/draftRepo.ts';
import type { StrengthSettings } from '../../storage/schema/settings.ts';
import type { Effort } from '../../types/strength.ts';
import type { DraftSet, Exercise, Routine, Workout, WorkoutDraft } from '../../storage/schema/strength.ts';
import { navigate } from '../../app/useHashRoute.ts';
import { useWakeLock } from '../../hooks/useWakeLock.ts';
import { AreaIcon, Card, Row, RowList } from '../Card.tsx';
import { dayText } from '../dateText.ts';
import { localTime, parseDecimal } from '../parseNumber.ts';
import { fmtKg, loadText } from './labels.ts';
import {
  addExercise,
  addSet,
  byId,
  completeSet,
  cycleSetType,
  draftRecords,
  draftSummary,
  effortChips,
  isRecordSet,
  lastEffort,
  leaveSuperset,
  moveExercise,
  removeExercise,
  restSecFor,
  setLoad,
  setReps,
  stepLoad,
  stepReps,
  supersetWithNext,
  toggleEffort,
  undoSet,
  type DraftSummary,
  type Position,
} from './loggerModel.ts';
import { primeRestAlert } from './restAlert.ts';
import { RestTimer } from './RestTimer.tsx';

interface Props {
  db: PoeDb;
  draft: WorkoutDraft;
  exercises: readonly Exercise[];
  workouts: readonly Workout[];
  routines: readonly Routine[];
  settings: StrengthSettings;
  now: () => Date;
  newId: () => string;
  onFinished: (summary: DraftSummary, workoutId: string) => void;
}

const TYPE_LABEL = { working: '', warmup: 'W', drop: 'D' } as const;
const TYPE_NAME = { working: 'working set', warmup: 'warm-up', drop: 'drop set' } as const;

const effortLabel = (e: NonNullable<Effort>): string => `${e.kind.toUpperCase()} ${String(e.value)}`;

/** Effort of a done set: `?` when it was not tapped, so unknown is visible. Warm-ups need none. */
function effortText(set: DraftSet, input: StrengthSettings['effortInput']): string {
  if (set.effort !== null) return ` @ ${effortLabel(set.effort)}`;
  return set.type === 'warmup' ? '' : ` @ ${input.toUpperCase()} ?`;
}

function planText(routine: Routine | undefined, exerciseId: string, settings: StrengthSettings): string | null {
  const item = routine?.items.find((i) => i.exerciseId === exerciseId);
  if (item === undefined) return null;
  const reps = item.repsMin === item.repsMax ? String(item.repsMin) : `${String(item.repsMin)}–${String(item.repsMax)}`;
  let target = '';
  if (item.targetRir !== null) {
    target =
      settings.effortInput === 'rpe' ? ` @ RPE ${String(10 - item.targetRir)}` : ` @ RIR ${String(item.targetRir)}`;
  }
  return `Plan: ${String(item.sets)} × ${reps}${target}`;
}

/** The logger (M3c plan §1): ≤ 3 edit taps plus ✓ per set; saved after every change. */
export function Logger({ db, draft: initial, exercises, workouts, routines, settings, now, newId, onFinished }: Props) {
  const [draft, setDraft] = useState(initial);
  const [focus, setFocus] = useState<Position | null>(() => firstOpen(initial));
  const [keypad, setKeypad] = useState<{ at: Position; field: 'load' | 'reps'; text: string } | null>(null);
  const [search, setSearch] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const [pendingSaves, setPendingSaves] = useState(0);
  const repo = createDraftRepo(db);
  useWakeLock(true);

  const exerciseById = useMemo(() => byId(exercises), [exercises]);
  const loadTypes = useMemo(() => new Map(exercises.map((e) => [e.id, e.loadType])), [exercises]);
  const routine = routines.find((r) => r.id === draft.routineId);
  const records = useMemo(
    () => draftRecords(draft, workouts, loadTypes, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS),
    [draft, workouts, loadTypes],
  );

  /** Applies a change and saves it, in order, so a reload or a phone lock loses nothing. */
  const update = (next: WorkoutDraft) => {
    setDraft(next);
    setPendingSaves((n) => n + 1);
    saving.current = saving.current
      .then(() => repo.save(next))
      .catch((e: unknown) => {
        setError(`Could not save: ${String(e)}`);
      })
      .finally(() => {
        setPendingSaves((n) => n - 1);
      });
  };

  async function finish() {
    const endTime = localTime(now(), draft.timeZone);
    await saving.current;
    const summary = draftSummary(draft, endTime, records);
    const id = newId();
    try {
      const saved = await repo.finish(id, endTime);
      if (saved === null) {
        setError('No set is ticked yet. Tick at least one set, or discard the workout.');
        return;
      }
      onFinished(summary, id);
    } catch (e) {
      setError(String(e));
    }
  }

  async function discard() {
    await saving.current;
    await repo.discard();
    navigate('#/train');
  }

  const q = search.trim().toLocaleLowerCase('en');
  const matches =
    q === '' ? [] : exercises.filter((e) => !e.archived && e.name.toLocaleLowerCase('en').includes(q)).slice(0, 8);

  const restSec = (exerciseId: string) =>
    restSecFor(routine, exerciseById.get(exerciseId) ?? { id: exerciseId }, settings);

  return (
    <section aria-label="Workout" aria-busy={pendingSaves > 0}>
      <h3>
        Workout · started {draft.startTime}
        {routine && ` · ${routine.name}`}
      </h3>
      <RestTimer
        rest={draft.rest}
        now={now}
        onChange={(rest) => {
          update({ ...draft, rest });
        }}
      />
      {error && <p role="alert">{error}</p>}

      {draft.entries.map((entry, ei) => {
        const exercise = exerciseById.get(entry.exerciseId);
        const name = exercise?.name ?? entry.exerciseId;
        const loadType = exercise?.loadType ?? 'external';
        const prev = previousSets(workouts, entry.exerciseId, draft);
        const plan = planText(routine, entry.exerciseId, settings);
        const inSuperset = (entry.supersetGroup ?? null) !== null;
        const groupStart = inSuperset && (draft.entries[ei - 1]?.supersetGroup ?? null) !== entry.supersetGroup;
        const events = records.get(entry.exerciseId);
        return (
          <article
            key={`${entry.exerciseId}-${String(ei)}`}
            aria-label={name}
            className={inSuperset ? 'card logged superset' : 'card logged'}
          >
            {groupStart && <p className="detail">Superset</p>}
            <h3 className="link-title">
              <a href={`#/train/exercise/${entry.exerciseId}/workout`}>{name}</a>
            </h3>
            <p className="detail">
              {plan && <>{plan} · </>}
              {prev
                ? `Last (${dayText(prev.date)}): ${prev.sets.map((s) => `${loadType === 'bodyweight' ? '' : `${loadText(loadType, s.loadKg)} × `}${String(s.reps)}`).join(', ')}`
                : 'No history yet'}
            </p>
            {entry.note && <p className="muted">{entry.note}</p>}

            {entry.sets.map((set, si) => {
              const at = { entry: ei, set: si };
              const label = `set ${String(si + 1)}, ${name}`;
              const last = lastEffort(prev, si);
              const focused = focus?.entry === ei && focus.set === si;
              return (
                <div
                  key={si}
                  role="group"
                  aria-label={`Set ${String(si + 1)}, ${name}`}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '0.25rem',
                    margin: '0.75rem 0',
                    outline: focused ? '2px solid var(--accent)' : undefined,
                    outlineOffset: '4px',
                    opacity: set.done ? 0.75 : 1,
                  }}
                >
                  <button
                    type="button"
                    className="set-type"
                    aria-label={`Set type of ${label}: ${TYPE_NAME[set.type]}`}
                    onClick={() => {
                      update(cycleSetType(draft, at));
                    }}
                  >
                    {TYPE_LABEL[set.type] || String(si + 1)}
                  </button>

                  {loadType !== 'bodyweight' && (
                    <span className="stepper">
                      {keypad?.field === 'load' && keypad.at.entry === ei && keypad.at.set === si ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const v = parseDecimal(keypad.text);
                            if (typeof v === 'number') update(setLoad(draft, at, v));
                            setKeypad(null);
                          }}
                          style={{ display: 'inline-flex', gap: '0.25rem' }}
                        >
                          <input
                            aria-label={`Load in kg, ${label}`}
                            inputMode="decimal"
                            autoFocus
                            size={5}
                            value={keypad.text}
                            onChange={(e) => {
                              setKeypad({ at, field: 'load', text: e.target.value });
                            }}
                          />
                          <button type="submit">OK</button>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            aria-label={`Load down, ${label}`}
                            onClick={() => {
                              update(stepLoad(draft, at, -1, settings.loadStepKg));
                            }}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            aria-label={`Load ${loadText(loadType, set.loadKg)}, ${label}; tap to type`}
                            onClick={() => {
                              setKeypad({ at, field: 'load', text: fmtKg(set.loadKg) });
                            }}
                          >
                            {loadText(loadType, set.loadKg)}
                          </button>
                          <button
                            type="button"
                            aria-label={`Load up, ${label}`}
                            onClick={() => {
                              update(stepLoad(draft, at, 1, settings.loadStepKg));
                            }}
                          >
                            +
                          </button>
                        </>
                      )}
                    </span>
                  )}

                  <span className="stepper">
                    {keypad?.field === 'reps' && keypad.at.entry === ei && keypad.at.set === si ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const v = Number(keypad.text.trim());
                          if (keypad.text.trim() !== '') update(setReps(draft, at, v));
                          setKeypad(null);
                        }}
                        style={{ display: 'inline-flex', gap: '0.25rem' }}
                      >
                        <input
                          aria-label={`Reps, ${label}`}
                          inputMode="numeric"
                          pattern="[0-9]*"
                          autoFocus
                          size={3}
                          value={keypad.text}
                          onChange={(e) => {
                            setKeypad({ at, field: 'reps', text: e.target.value });
                          }}
                        />
                        <button type="submit">OK</button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-label={`Reps down, ${label}`}
                          onClick={() => {
                            update(stepReps(draft, at, -1));
                          }}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          aria-label={`Reps ${String(set.reps)}, ${label}; tap to type`}
                          style={{ minWidth: '2.5rem' }}
                          onClick={() => {
                            setKeypad({ at, field: 'reps', text: String(set.reps) });
                          }}
                        >
                          {set.reps}{' '}
                          <span className="muted" style={{ fontSize: '0.8rem' }}>
                            reps
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Reps up, ${label}`}
                          onClick={() => {
                            update(stepReps(draft, at, 1));
                          }}
                        >
                          +
                        </button>
                      </>
                    )}
                  </span>

                  <span className="set-line">
                    <span
                      role="group"
                      aria-label={`${settings.effortInput === 'rir' ? 'RIR' : 'RPE'}, ${label}`}
                      style={{ display: 'inline-flex', gap: '0.25rem' }}
                    >
                      {effortChips(settings.effortInput).map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          className="chip"
                          aria-pressed={set.effort?.kind === chip.effort.kind && set.effort.value === chip.effort.value}
                          aria-label={`${chip.effort.kind.toUpperCase()} ${chip.label}, ${label}`}
                          onClick={() => {
                            update(toggleEffort(draft, at, chip.effort));
                          }}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </span>

                    {set.done ? (
                      <button
                        type="button"
                        aria-label={`Undo ${label}`}
                        onClick={() => {
                          update(undoSet(draft, at));
                        }}
                      >
                        ✓ done
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Log ${label}`}
                        style={{ fontWeight: 'bold', minWidth: '56px' }}
                        onClick={() => {
                          primeRestAlert();
                          const r = completeSet(draft, at, now().getTime(), restSec(entry.exerciseId));
                          update(r.draft);
                          setFocus(r.next);
                        }}
                      >
                        ✓
                      </button>
                    )}
                    {isRecordSet(set, events) && <strong aria-label={`Record, ${label}`}>record</strong>}
                    <span className="muted" style={{ fontSize: '0.85rem' }}>
                      {set.done
                        ? `${loadText(loadType, set.loadKg)} × ${String(set.reps)}${effortText(set, settings.effortInput)}`
                        : ''}
                    </span>
                    {last !== null && (
                      <span className="muted" style={{ fontSize: '0.85rem' }}>
                        last {effortLabel(last)}
                      </span>
                    )}
                  </span>
                </div>
              );
            })}

            <p className="button-row">
              <button
                type="button"
                aria-label={`Add set, ${name}`}
                onClick={() => {
                  update(addSet(draft, ei));
                }}
              >
                Add set
              </button>
              {ei + 1 < draft.entries.length &&
                (draft.entries[ei + 1]?.supersetGroup ?? null) !== (entry.supersetGroup ?? -1) && (
                  <button
                    type="button"
                    aria-label={`Superset ${name} with next`}
                    onClick={() => {
                      update(supersetWithNext(draft, ei));
                    }}
                  >
                    Superset with next
                  </button>
                )}
              {inSuperset && (
                <button
                  type="button"
                  aria-label={`Leave superset, ${name}`}
                  onClick={() => {
                    update(leaveSuperset(draft, ei));
                  }}
                >
                  Leave superset
                </button>
              )}
              <button
                type="button"
                aria-label={`Move up, ${name}`}
                disabled={ei === 0}
                onClick={() => {
                  update(moveExercise(draft, ei, -1));
                }}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Move down, ${name}`}
                disabled={ei === draft.entries.length - 1}
                onClick={() => {
                  update(moveExercise(draft, ei, 1));
                }}
              >
                ↓
              </button>
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() => {
                  update(removeExercise(draft, ei));
                }}
              >
                Remove
              </button>
            </p>
          </article>
        );
      })}

      <Card title="Add exercise">
        <label>
          Find exercise{' '}
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
          />
        </label>
        <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
          {matches.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                aria-label={`Add ${e.name}`}
                onClick={() => {
                  const next = addExercise(draft, e.id, workouts);
                  update(next);
                  setSearch('');
                  setFocus({ entry: next.entries.length - 1, set: 0 });
                }}
              >
                {e.name}
              </button>
            </li>
          ))}
        </ul>
        {q !== '' && matches.length === 0 && (
          <p className="muted">
            No match. Add it in <a href="#/train/library">Exercises</a> first.
          </p>
        )}
      </Card>

      <p className="button-row">
        <button type="button" className="primary" onClick={() => void finish()}>
          Finish workout
        </button>
        {confirmDiscard ? (
          <button type="button" onClick={() => void discard()}>
            Confirm discard
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setConfirmDiscard(true);
            }}
          >
            Discard
          </button>
        )}
      </p>
    </section>
  );
}

function firstOpen(draft: WorkoutDraft): Position | null {
  for (let e = 0; e < draft.entries.length; e += 1) {
    const s = draft.entries[e]?.sets.findIndex((x) => !x.done) ?? -1;
    if (s >= 0) return { entry: e, set: s };
  }
  return null;
}

/** Shown after Finish: the workout is saved and the draft is gone. */
export function FinishedView({ summary: s, workoutId }: { summary: DraftSummary; workoutId: string }) {
  return (
    <section aria-label="Workout finished">
      <Card size="lead" title="Workout saved" icon={<AreaIcon name="train" />}>
        <p>
          {s.durationMin} min · {s.exercises} exercise{s.exercises === 1 ? '' : 's'} · {s.doneSets} set
          {s.doneSets === 1 ? '' : 's'} · {s.records} record{s.records === 1 ? '' : 's'} beaten
        </p>
        <RowList>
          <Row title="View workout" href={`#/train/history/${workoutId}`} />
          <Row title="Back to Train" href="#/train" />
        </RowList>
      </Card>
    </section>
  );
}

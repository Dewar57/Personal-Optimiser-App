// Workout logger state changes (M3c plan §1). Pure functions on the draft:
// no React, no Dexie, no clock. The Logger component calls them and saves
// the result after every change.
import { exerciseRecords, previousSets, type HistoryWorkoutInput, type PreviousSets, type PrEvent } from '../../engines/strength/index.ts';
import type { StrengthSettings } from '../../storage/schema/settings.ts';
import {
  DRAFT_ID,
  DRAFT_SCHEMA_VERSION,
  type DraftEntry,
  type DraftSet,
  type Exercise,
  type Routine,
  type RoutineItem,
  normalizeGroups,
  type WorkoutDraft,
} from '../../storage/schema/strength.ts';
import type { Effort, LoadType, SetType } from '../../types/strength.ts';

export { normalizeGroups };

export interface Position {
  entry: number;
  set: number;
}

const blankSet = (): DraftSet => ({ type: 'working', loadKg: 0, reps: 0, effort: null, done: false });

/**
 * Rows for an exercise (M3c Q2): set n is prefilled from set n of the last
 * workout with the exercise (load, reps, type); with no history, from the
 * routine's plan (reps at the bottom of the range, load empty); else empty.
 * Effort is never copied (e-34): not tapped means unknown, so it stays null.
 * A routine fixes the number of rows; otherwise last time's count, or one.
 */
export function prefillSets(
  history: readonly HistoryWorkoutInput[],
  exerciseId: string,
  before: { date: string; startTime: string },
  item?: RoutineItem,
): DraftSet[] {
  const prev = previousSets(history, exerciseId, before);
  const count = item?.sets ?? Math.max(prev?.sets.length ?? 0, 1);
  return Array.from({ length: count }, (_, i): DraftSet => {
    const from = prev?.sets[i] ?? prev?.sets.at(-1);
    if (from !== undefined) return { type: from.type, loadKg: from.loadKg, reps: from.reps, effort: null, done: false };
    if (item !== undefined) return { ...blankSet(), reps: item.repsMin };
    return blankSet();
  });
}

/** Effort of the same set number last time, shown as a hint only; null when there was no such set or it was not logged. */
export function lastEffort(prev: PreviousSets | null, set: number): Effort {
  return prev?.sets[set]?.effort ?? null;
}

interface StartInput {
  date: string;
  startTime: string;
  timeZone: string;
  history: readonly HistoryWorkoutInput[];
  routine?: Routine | undefined;
}

/** A new draft, empty or from a routine (archived exercises included: the routine asked for them). */
export function startDraft({ date, startTime, timeZone, history, routine }: StartInput): WorkoutDraft {
  return {
    id: DRAFT_ID,
    date,
    timeZone,
    startTime,
    source: 'manual',
    routineId: routine?.id ?? null,
    entries: (routine?.items ?? []).map((item) => ({
      exerciseId: item.exerciseId,
      ...(item.note === undefined ? {} : { note: item.note }),
      supersetGroup: item.supersetGroup ?? null,
      sets: prefillSets(history, item.exerciseId, { date, startTime }, item),
    })),
    rest: null,
    schemaVersion: DRAFT_SCHEMA_VERSION,
  };
}

const withEntries = (draft: WorkoutDraft, entries: DraftEntry[]): WorkoutDraft => ({
  ...draft,
  entries: normalizeGroups(entries),
});

const mapSet = (draft: WorkoutDraft, at: Position, f: (s: DraftSet) => DraftSet): WorkoutDraft =>
  withEntries(
    draft,
    draft.entries.map((e, i) => (i === at.entry ? { ...e, sets: e.sets.map((s, j) => (j === at.set ? f(s) : s)) } : e)),
  );

export function addExercise(draft: WorkoutDraft, exerciseId: string, history: readonly HistoryWorkoutInput[]): WorkoutDraft {
  const sets = prefillSets(history, exerciseId, draft);
  return withEntries(draft, [...draft.entries, { exerciseId, supersetGroup: null, sets }]);
}

export function removeExercise(draft: WorkoutDraft, entry: number): WorkoutDraft {
  return withEntries(
    draft,
    draft.entries.filter((_, i) => i !== entry),
  );
}

/** Moves an exercise up (−1) or down (+1); a superset it leaves is ungrouped if needed. */
export function moveExercise(draft: WorkoutDraft, entry: number, dir: -1 | 1): WorkoutDraft {
  const to = entry + dir;
  const moved = draft.entries[entry];
  if (moved === undefined || to < 0 || to >= draft.entries.length) return draft;
  const rest = draft.entries.filter((_, i) => i !== entry);
  rest.splice(to, 0, { ...moved, supersetGroup: null });
  return withEntries(draft, rest);
}

/** "Add set" copies the last set, not yet done and with its effort unknown (e-34). */
export function addSet(draft: WorkoutDraft, entry: number): WorkoutDraft {
  return withEntries(
    draft,
    draft.entries.map((e, i) => {
      if (i !== entry) return e;
      const last = e.sets.at(-1);
      return { ...e, sets: [...e.sets, last === undefined ? blankSet() : { ...last, effort: null, done: false }] };
    }),
  );
}

export function removeSet(draft: WorkoutDraft, at: Position): WorkoutDraft {
  return withEntries(
    draft,
    draft.entries.map((e, i) => (i === at.entry ? { ...e, sets: e.sets.filter((_, j) => j !== at.set) } : e)),
  );
}

const round2 = (v: number): number => Math.round(v * 100) / 100;

/** Load stepper: ± one step (M3c Q8), never below 0 kg. */
export function stepLoad(draft: WorkoutDraft, at: Position, dir: -1 | 1, stepKg: number): WorkoutDraft {
  return mapSet(draft, at, (s) => ({ ...s, loadKg: Math.max(0, round2(s.loadKg + dir * stepKg)) }));
}

/** Keypad entry: any load from 0 to 1000 kg, to 0.25 kg. */
export function setLoad(draft: WorkoutDraft, at: Position, loadKg: number): WorkoutDraft {
  if (!Number.isFinite(loadKg) || loadKg < 0 || loadKg > 1000) return draft;
  return mapSet(draft, at, (s) => ({ ...s, loadKg: Math.round(loadKg * 4) / 4 }));
}

export function stepReps(draft: WorkoutDraft, at: Position, dir: -1 | 1): WorkoutDraft {
  return mapSet(draft, at, (s) => ({ ...s, reps: Math.min(100, Math.max(0, s.reps + dir)) }));
}

/** Keypad entry for reps: a whole number from 0 to 100; anything else is ignored. */
export function setReps(draft: WorkoutDraft, at: Position, reps: number): WorkoutDraft {
  if (!Number.isInteger(reps) || reps < 0 || reps > 100) return draft;
  return mapSet(draft, at, (s) => ({ ...s, reps }));
}

/** Tapping the chosen chip again clears the effort. */
export function toggleEffort(draft: WorkoutDraft, at: Position, effort: NonNullable<Effort>): WorkoutDraft {
  return mapSet(draft, at, (s) => ({
    ...s,
    effort: s.effort?.kind === effort.kind && s.effort.value === effort.value ? null : effort,
  }));
}

const NEXT_TYPE: Record<SetType, SetType> = { working: 'warmup', warmup: 'drop', drop: 'working' };

/** Tap the set number: working → warm-up → drop → working (D27). */
export function cycleSetType(draft: WorkoutDraft, at: Position): WorkoutDraft {
  return mapSet(draft, at, (s) => ({ ...s, type: NEXT_TYPE[s.type] }));
}

/** Effort chips by setting (M3c Q3): RIR 0–5 (5 means 5 or more), or RPE 6–10 in halves. */
export function effortChips(input: StrengthSettings['effortInput']): { label: string; effort: NonNullable<Effort> }[] {
  if (input === 'rir') {
    return [0, 1, 2, 3, 4, 5].map((v) => ({ label: v === 5 ? '5+' : String(v), effort: { kind: 'rir', value: v } }));
  }
  return [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => ({ label: String(v), effort: { kind: 'rpe', value: v } }));
}

/** Entries in the same superset as `entry` (itself included), in order. */
export function supersetMembers(draft: WorkoutDraft, entry: number): number[] {
  const g = draft.entries[entry]?.supersetGroup ?? null;
  if (g === null) return [entry];
  return draft.entries.flatMap((e, i) => ((e.supersetGroup ?? null) === g ? [i] : []));
}

export interface CompleteResult {
  draft: WorkoutDraft;
  /** Where the focus goes next, or null at the end of the exercise or superset. */
  next: Position | null;
}

/**
 * ✓ on a set: marks it done. Outside a superset the rest timer starts and the
 * focus moves to the next set. In a superset the focus moves to the same set
 * of the next exercise; the rest timer starts only after the round's last one.
 */
export function completeSet(draft: WorkoutDraft, at: Position, nowMs: number, restSec: number): CompleteResult {
  const done = mapSet(draft, at, (s) => ({ ...s, done: true }));
  const members = supersetMembers(done, at.entry);
  const k = members.indexOf(at.entry);
  const nextInRound = members[k + 1];
  if (nextInRound !== undefined) {
    const target = done.entries[nextInRound];
    const next = target !== undefined && at.set < target.sets.length ? { entry: nextInRound, set: at.set } : null;
    if (next !== null) return { draft: done, next };
  }
  const withRest = { ...done, rest: { startedAtMs: Math.round(nowMs), durationSec: restSec } };
  // Next round: the first member that still has an undone set at or after this index.
  for (const m of members) {
    const sets = done.entries[m]?.sets ?? [];
    const idx = sets.findIndex((s, j) => !s.done && j >= (members.length > 1 ? at.set + 1 : 0));
    if (idx >= 0) return { draft: withRest, next: { entry: m, set: idx } };
  }
  return { draft: withRest, next: null };
}

/** Un-ticks a set (a mis-tap); the rest timer is left as it is. */
export function undoSet(draft: WorkoutDraft, at: Position): WorkoutDraft {
  return mapSet(draft, at, (s) => ({ ...s, done: false }));
}

/** Joins an exercise with the next one into a superset (or extends the superset either is in). */
export function supersetWithNext(draft: WorkoutDraft, entry: number): WorkoutDraft {
  const a = draft.entries[entry];
  const b = draft.entries[entry + 1];
  if (a === undefined || b === undefined) return draft;
  const used = draft.entries.flatMap((e) => (e.supersetGroup == null ? [] : [e.supersetGroup]));
  const group = a.supersetGroup ?? b.supersetGroup ?? (used.length === 0 ? 0 : Math.max(...used) + 1);
  const other = b.supersetGroup ?? null;
  return withEntries(
    draft,
    draft.entries.map((e, i) => {
      if (i === entry || i === entry + 1) return { ...e, supersetGroup: group };
      if (other !== null && e.supersetGroup === other) return { ...e, supersetGroup: group };
      return e;
    }),
  );
}

/** Removes an exercise from its superset; a superset left with one exercise is ungrouped. */
export function leaveSuperset(draft: WorkoutDraft, entry: number): WorkoutDraft {
  return withEntries(
    draft,
    draft.entries.map((e, i) => (i === entry ? { ...e, supersetGroup: null } : e)),
  );
}

/** Done sets as a workout-shaped input for the strength engines. */
function draftAsHistory(draft: WorkoutDraft): HistoryWorkoutInput {
  return {
    id: DRAFT_ID,
    date: draft.date,
    startTime: draft.startTime,
    entries: draft.entries.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.filter((s) => s.done) })),
  };
}

/** Records the done sets of this workout beat so far, per exercise (M3b records engine). */
export function draftRecords(
  draft: WorkoutDraft,
  history: readonly HistoryWorkoutInput[],
  loadTypes: ReadonlyMap<string, LoadType>,
  e1rmValidatedIds: ReadonlySet<string>,
  e1rmDeadliftIds: ReadonlySet<string>,
): Map<string, PrEvent[]> {
  const all = [...history, draftAsHistory(draft)];
  const out = new Map<string, PrEvent[]>();
  for (const id of new Set(draft.entries.map((e) => e.exerciseId))) {
    const loadType = loadTypes.get(id);
    if (loadType === undefined) continue;
    const events = exerciseRecords(all, id, loadType, e1rmValidatedIds, e1rmDeadliftIds).events.filter((e) => e.workoutId === DRAFT_ID);
    if (events.length > 0) out.set(id, events);
  }
  return out;
}

/** True when the set at `at` is the set a record event names. */
export function isRecordSet(set: DraftSet, events: readonly PrEvent[] | undefined): boolean {
  return set.done && set.type !== 'warmup' && (events ?? []).some((e) => e.loadKg === set.loadKg && e.reps === set.reps);
}

export interface DraftSummary {
  durationMin: number;
  doneSets: number;
  exercises: number;
  records: number;
}

/** Finish summary: minutes from the start time to `endTime` (same or next day). */
export function draftSummary(draft: WorkoutDraft, endTime: string, records: ReadonlyMap<string, readonly PrEvent[]>): DraftSummary {
  const minutes = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  let durationMin = minutes(endTime) - minutes(draft.startTime);
  if (durationMin < 0) durationMin += 24 * 60;
  return {
    durationMin,
    doneSets: draft.entries.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0),
    exercises: draft.entries.filter((e) => e.sets.some((s) => s.done)).length,
    records: [...records.values()].reduce((n, ev) => n + ev.length, 0),
  };
}

/**
 * Rest for an exercise (M3c Q7): the routine item's rest, else the exercise's
 * own rest (e.g. longer for compound lifts), else the default.
 */
export function restSecFor(
  routine: Routine | undefined,
  exercise: Pick<Exercise, 'id' | 'restSec'> | undefined,
  settings: StrengthSettings,
): number {
  const item = exercise === undefined ? undefined : routine?.items.find((i) => i.exerciseId === exercise.id);
  return item?.restSec ?? exercise?.restSec ?? settings.defaultRestSec;
}

/** Exercises by id, for lookups in the logger. */
export const byId = (exercises: readonly Exercise[]): Map<string, Exercise> => new Map(exercises.map((e) => [e.id, e]));

import { describe, expect, it } from 'vitest';
import { E1RM_DEADLIFT_EXERCISE_IDS, E1RM_VALIDATED_EXERCISE_IDS, previousSets, type HistoryWorkoutInput } from '../../engines/strength/index.ts';
import { DEFAULT_STRENGTH_SETTINGS } from '../../storage/schema/settings.ts';
import type { Routine, WorkoutDraft } from '../../storage/schema/strength.ts';
import {
  addExercise,
  addSet,
  completeSet,
  cycleSetType,
  draftRecords,
  draftSummary,
  effortChips,
  lastEffort,
  leaveSuperset,
  moveExercise,
  normalizeGroups,
  prefillSets,
  restSecFor,
  setLoad,
  startDraft,
  stepLoad,
  setReps,
  stepReps,
  supersetWithNext,
  toggleEffort,
} from './loggerModel.ts';

const rir = (value: number) => ({ kind: 'rir' as const, value });
const history: HistoryWorkoutInput[] = [
  {
    id: 'w1',
    date: '2026-12-10',
    startTime: '18:00',
    entries: [
      {
        exerciseId: 'bench',
        sets: [
          { type: 'warmup', loadKg: 60, reps: 8, effort: null },
          { type: 'working', loadKg: 80, reps: 8, effort: rir(2) },
          { type: 'working', loadKg: 80, reps: 7, effort: rir(1) },
        ],
      },
    ],
  },
];

const routine: Routine = {
  id: 'r1',
  name: 'Upper',
  archived: false,
  items: [
    { exerciseId: 'bench', sets: 4, repsMin: 6, repsMax: 10, targetRir: 2, restSec: 180, supersetGroup: null },
    { exerciseId: 'curl', sets: 2, repsMin: 10, repsMax: 15, targetRir: null, restSec: null, supersetGroup: 0 },
    { exerciseId: 'pushdown', sets: 2, repsMin: 10, repsMax: 15, targetRir: null, restSec: null, supersetGroup: 0 },
  ],
  schemaVersion: 1,
};

const start = (r?: Routine): WorkoutDraft =>
  startDraft({ date: '2026-12-16', startTime: '17:00', timeZone: 'Europe/Prague', history, routine: r });

describe('prefill (M3c Q2)', () => {
  it('copies load, reps and type of set n of the last workout, never the effort (e-34)', () => {
    expect(prefillSets(history, 'bench', { date: '2026-12-16', startTime: '17:00' })).toEqual([
      { type: 'warmup', loadKg: 60, reps: 8, effort: null, done: false },
      { type: 'working', loadKg: 80, reps: 8, effort: null, done: false },
      { type: 'working', loadKg: 80, reps: 7, effort: null, done: false },
    ]);
  });

  it('a routine start leaves every effort unknown, also with a target RIR', () => {
    expect(start(routine).entries.flatMap((e) => e.sets.map((s) => s.effort))).toEqual(Array(8).fill(null));
  });

  it('last effort is a hint for the same set number only', () => {
    const prev = previousSets(history, 'bench', { date: '2026-12-16', startTime: '17:00' });
    expect([0, 1, 2, 3].map((i) => lastEffort(prev, i))).toEqual([null, rir(2), rir(1), null]);
    expect(lastEffort(null, 0)).toBeNull();
  });

  it('with a routine: its set count; extra sets repeat the last one; no history uses the plan', () => {
    const d = start(routine);
    expect(d.entries[0]?.sets.map((s) => [s.loadKg, s.reps])).toEqual([
      [60, 8],
      [80, 8],
      [80, 7],
      [80, 7],
    ]);
    expect(d.entries[1]?.sets).toEqual([
      { type: 'working', loadKg: 0, reps: 10, effort: null, done: false },
      { type: 'working', loadKg: 0, reps: 10, effort: null, done: false },
    ]);
    expect(d.entries.map((e) => e.supersetGroup)).toEqual([null, 0, 0]);
    expect(d.routineId).toBe('r1');
  });

  it('a new exercise without history gets one empty row', () => {
    const d = addExercise(start(), 'squat', history);
    expect(d.entries[0]?.sets).toEqual([{ type: 'working', loadKg: 0, reps: 0, effort: null, done: false }]);
  });
});

describe('set edits', () => {
  const at = { entry: 0, set: 1 };
  const d = addExercise(start(), 'bench', history);

  it('load steps by the setting, never below 0; the keypad takes any value to 0.25 kg', () => {
    expect(stepLoad(d, at, 1, 1.25).entries[0]?.sets[1]?.loadKg).toBe(81.25);
    expect(stepLoad(d, at, -1, 2.5).entries[0]?.sets[1]?.loadKg).toBe(77.5);
    expect(stepLoad(setLoad(d, at, 1), at, -1, 2.5).entries[0]?.sets[1]?.loadKg).toBe(0);
    expect(setLoad(d, at, 16.5).entries[0]?.sets[1]?.loadKg).toBe(16.5);
    expect(setLoad(d, at, 16.6).entries[0]?.sets[1]?.loadKg).toBe(16.5);
    expect(setLoad(d, at, -3)).toBe(d);
  });

  it('reps ±1 within 0–100', () => {
    expect(stepReps(d, at, -1).entries[0]?.sets[1]?.reps).toBe(7);
    expect(stepReps(d, at, 1).entries[0]?.sets[1]?.reps).toBe(9);
  });

  it('the reps keypad takes a whole number from 0 to 100 and ignores anything else', () => {
    expect(setReps(d, at, 15).entries[0]?.sets[1]?.reps).toBe(15);
    expect(setReps(d, at, 0).entries[0]?.sets[1]?.reps).toBe(0);
    expect(setReps(d, at, 7.5)).toBe(d);
    expect(setReps(d, at, 101)).toBe(d);
    expect(setReps(d, at, Number.NaN)).toBe(d);
  });

  it('effort chips toggle; RIR 0–5+, or RPE 6–10 in halves', () => {
    expect(toggleEffort(d, at, rir(3)).entries[0]?.sets[1]?.effort).toEqual(rir(3));
    expect(toggleEffort(toggleEffort(d, at, rir(2)), at, rir(2)).entries[0]?.sets[1]?.effort).toBeNull();
    expect(effortChips('rir').map((c) => c.label)).toEqual(['0', '1', '2', '3', '4', '5+']);
    expect(effortChips('rpe').map((c) => c.effort.value)).toEqual([6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10]);
  });

  it('set type cycles working → warm-up → drop → working', () => {
    const once = cycleSetType(d, at);
    const twice = cycleSetType(once, at);
    expect([once, twice, cycleSetType(twice, at)].map((x) => x.entries[0]?.sets[1]?.type)).toEqual(['warmup', 'drop', 'working']);
  });

  it('add set copies the last set, not done and with the effort unknown', () => {
    const done = completeSet(toggleEffort(d, { entry: 0, set: 2 }, rir(1)), { entry: 0, set: 2 }, 0, 120).draft;
    expect(addSet(done, 0).entries[0]?.sets[3]).toEqual({ type: 'working', loadKg: 80, reps: 7, effort: null, done: false });
  });
});

describe('completeSet', () => {
  it('outside a superset: done, rest starts, focus to the next set', () => {
    const d = addExercise(start(), 'bench', history);
    const r = completeSet(d, { entry: 0, set: 0 }, 1_000_000, 150);
    expect(r.draft.entries[0]?.sets[0]?.done).toBe(true);
    expect(r.draft.rest).toEqual({ startedAtMs: 1_000_000, durationSec: 150 });
    expect(r.next).toEqual({ entry: 0, set: 1 });
  });

  it('in a superset: focus moves across, rest starts after the round', () => {
    const d = start(routine);
    const a = completeSet(d, { entry: 1, set: 0 }, 1000, 120);
    expect(a.next).toEqual({ entry: 2, set: 0 });
    expect(a.draft.rest).toBeNull();
    const b = completeSet(a.draft, { entry: 2, set: 0 }, 2000, 120);
    expect(b.draft.rest).toEqual({ startedAtMs: 2000, durationSec: 120 });
    expect(b.next).toEqual({ entry: 1, set: 1 });
    const c = completeSet(completeSet(b.draft, { entry: 1, set: 1 }, 3000, 120).draft, { entry: 2, set: 1 }, 4000, 120);
    expect(c.next).toBeNull();
  });
});

describe('supersets (D27)', () => {
  const three = ['a', 'b', 'c'].reduce((d, id) => addExercise(d, id, []), start());

  it('groups with the next exercise, extends a group, and ungroups', () => {
    const ab = supersetWithNext(three, 0);
    expect(ab.entries.map((e) => e.supersetGroup)).toEqual([0, 0, null]);
    const abc = supersetWithNext(ab, 1);
    expect(abc.entries.map((e) => e.supersetGroup)).toEqual([0, 0, 0]);
    // Leaving from the middle would split the superset, so both halves of one are ungrouped.
    expect(leaveSuperset(abc, 1).entries.map((e) => e.supersetGroup)).toEqual([null, null, null]);
    expect(leaveSuperset(abc, 2).entries.map((e) => e.supersetGroup)).toEqual([0, 0, null]);
    expect(leaveSuperset(ab, 0).entries.map((e) => e.supersetGroup)).toEqual([null, null, null]);
  });

  it('moving an exercise out of a superset ungroups what is left alone', () => {
    const ab = supersetWithNext(three, 0);
    expect(moveExercise(ab, 1, 1).entries.map((e) => [e.exerciseId, e.supersetGroup])).toEqual([
      ['a', null],
      ['c', null],
      ['b', null],
    ]);
  });

  it('normalizeGroups keeps one adjacent run per group of two or more', () => {
    expect(normalizeGroups([{ supersetGroup: 1 }, { supersetGroup: 1 }, { supersetGroup: null }, { supersetGroup: 1 }, { supersetGroup: 2 }]).map((e) => e.supersetGroup)).toEqual([
      1,
      1,
      null,
      null,
      null,
    ]);
  });
});

describe('records and summary', () => {
  it('names records beaten by done sets only', () => {
    let d = addExercise(start(), 'bench', history);
    d = stepReps(d, { entry: 0, set: 1 }, 1); // 80 × 9 beats 80 × 8
    expect(draftRecords(d, history, new Map([['bench', 'external']]), E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS).size).toBe(0);
    d = completeSet(d, { entry: 0, set: 1 }, 0, 120).draft;
    const events = draftRecords(d, history, new Map([['bench', 'external']]), E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS).get('bench');
    expect(events?.some((e) => e.kind === 'repsAtLoad' && e.loadKg === 80 && e.reps === 9)).toBe(true);
  });

  it('summary: duration across midnight, done sets, exercises, records', () => {
    let d = addExercise({ ...start(), startTime: '23:30' }, 'bench', history);
    d = completeSet(d, { entry: 0, set: 0 }, 0, 120).draft;
    expect(draftSummary(d, '00:45', new Map())).toEqual({ durationMin: 75, doneSets: 1, exercises: 1, records: 0 });
  });

  it('rest: the routine item, else the exercise, else the default', () => {
    expect(restSecFor(routine, { id: 'bench', restSec: 240 }, DEFAULT_STRENGTH_SETTINGS)).toBe(180);
    expect(restSecFor(routine, { id: 'curl', restSec: 90 }, DEFAULT_STRENGTH_SETTINGS)).toBe(90);
    expect(restSecFor(routine, { id: 'curl' }, DEFAULT_STRENGTH_SETTINGS)).toBe(120);
    expect(restSecFor(undefined, { id: 'bench', restSec: 240 }, DEFAULT_STRENGTH_SETTINGS)).toBe(240);
    expect(restSecFor(undefined, { id: 'bench', restSec: null }, DEFAULT_STRENGTH_SETTINGS)).toBe(120);
  });
});

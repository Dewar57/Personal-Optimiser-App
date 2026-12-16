import { describe, expect, it } from 'vitest';
import { DEFAULT_STRENGTH_SETTINGS, StrengthSettingsSchema } from './settings.ts';
import { RoutineSchema, supersetIssues, WorkoutDraftSchema, WorkoutSchema, type Routine, type WorkoutDraft } from './strength.ts';

const entry = (exerciseId: string, supersetGroup?: number | null) => ({
  exerciseId,
  ...(supersetGroup === undefined ? {} : { supersetGroup }),
  sets: [{ type: 'working' as const, loadKg: 50, reps: 10, effort: null }],
});

const workout = (entries: ReturnType<typeof entry>[]) => ({
  id: 'w1',
  date: '2026-12-16',
  timeZone: 'Europe/Prague',
  source: 'manual',
  entries,
  schemaVersion: 1,
});

describe('supersets', () => {
  it('accepts adjacent groups of two or more, and entries without a group', () => {
    expect(supersetIssues([{ supersetGroup: 0 }, { supersetGroup: 0 }, {}, { supersetGroup: 1 }, { supersetGroup: 1 }])).toBeNull();
    expect(WorkoutSchema.safeParse(workout([entry('a', 0), entry('b', 0), entry('c', null), entry('d')])).success).toBe(true);
  });

  it('rejects a group with one exercise, or one split by another exercise', () => {
    expect(supersetIssues([{ supersetGroup: 0 }, {}])).toMatch(/only one/);
    expect(supersetIssues([{ supersetGroup: 0 }, { supersetGroup: 0 }, {}, { supersetGroup: 0 }])).toMatch(/split/);
    expect(WorkoutSchema.safeParse(workout([entry('a', 0), entry('b')])).success).toBe(false);
  });
});

describe('RoutineSchema', () => {
  const routine: Routine = {
    id: 'r1',
    name: 'Upper',
    archived: false,
    items: [
      { exerciseId: 'a', sets: 3, repsMin: 6, repsMax: 10, targetRir: 2, restSec: 120, supersetGroup: null },
      { exerciseId: 'b', sets: 3, repsMin: 10, repsMax: 15, targetRir: null, restSec: null, supersetGroup: 0 },
      { exerciseId: 'c', sets: 3, repsMin: 10, repsMax: 15, targetRir: 1.5, restSec: 90, supersetGroup: 0, note: 'slow' },
    ],
    schemaVersion: 1,
  };

  it('accepts a valid routine', () => {
    expect(RoutineSchema.parse(routine)).toEqual(routine);
  });

  it('rejects a descending rep range, zero sets, an empty name and a lone superset', () => {
    const first = routine.items[0];
    if (first === undefined) throw new Error('fixture');
    expect(RoutineSchema.safeParse({ ...routine, items: [{ ...first, repsMin: 12, repsMax: 8 }] }).success).toBe(false);
    expect(RoutineSchema.safeParse({ ...routine, items: [{ ...first, sets: 0 }] }).success).toBe(false);
    expect(RoutineSchema.safeParse({ ...routine, name: ' ' }).success).toBe(false);
    expect(RoutineSchema.safeParse({ ...routine, items: [{ ...first, supersetGroup: 3 }] }).success).toBe(false);
  });
});

describe('WorkoutDraftSchema', () => {
  const draft: WorkoutDraft = {
    id: 'active',
    date: '2026-12-16',
    timeZone: 'Europe/Prague',
    startTime: '17:05',
    source: 'manual',
    routineId: null,
    entries: [{ exerciseId: 'a', sets: [{ type: 'working', loadKg: 50, reps: 10, effort: null, done: true }] }],
    rest: { startedAtMs: 1_765_900_000_000, durationSec: 120 },
    schemaVersion: 1,
  };

  it('accepts a draft with a running rest timer', () => {
    expect(WorkoutDraftSchema.parse(draft)).toEqual(draft);
  });

  it('requires the id "active", a start time and a done flag on every set', () => {
    expect(WorkoutDraftSchema.safeParse({ ...draft, id: 'x' }).success).toBe(false);
    expect(WorkoutDraftSchema.safeParse({ ...draft, startTime: undefined }).success).toBe(false);
    expect(
      WorkoutDraftSchema.safeParse({ ...draft, entries: [{ exerciseId: 'a', sets: [{ type: 'working', loadKg: 50, reps: 10, effort: null }] }] })
        .success,
    ).toBe(false);
  });
});

describe('StrengthSettingsSchema', () => {
  it('defaults: RIR input, hard set ≤ 4 RIR, 2.5 kg step, 2 min rest', () => {
    expect(StrengthSettingsSchema.parse(DEFAULT_STRENGTH_SETTINGS)).toEqual({
      id: 'strength',
      effortInput: 'rir',
      hardSetMaxRir: 4,
      loadStepKg: 2.5,
      defaultRestSec: 120,
      schemaVersion: 1,
    });
  });

  it('allows load steps of 1.25, 2.5 and 5 kg only', () => {
    for (const step of [1.25, 2.5, 5]) {
      expect(StrengthSettingsSchema.safeParse({ ...DEFAULT_STRENGTH_SETTINGS, loadStepKg: step }).success).toBe(true);
    }
    for (const step of [0.5, 1, 2, 10]) {
      expect(StrengthSettingsSchema.safeParse({ ...DEFAULT_STRENGTH_SETTINGS, loadStepKg: step }).success).toBe(false);
    }
  });
});

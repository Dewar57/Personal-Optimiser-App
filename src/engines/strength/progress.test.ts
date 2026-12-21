import { describe, expect, it } from 'vitest';
import { E1RM_DEADLIFT_EXERCISE_IDS, E1RM_VALIDATED_EXERCISE_IDS } from './e1rm.ts';
import type { RecordWorkoutInput } from './records.ts';
import { progressFlag } from './progress.ts';

const w = (id: string, date: string, loadKg: number, reps: number): RecordWorkoutInput => ({
  id,
  date,
  entries: [{ exerciseId: 'squat', sets: [{ type: 'working', loadKg, reps, effort: { kind: 'rir', value: 2 } }] }],
});

const TODAY = '2026-12-13';

describe('progressFlag (stall-v1)', () => {
  it('progressing when a record was beaten inside the window', () => {
    const f = progressFlag([w('a', '2026-11-01', 140, 5), w('b', '2026-11-20', 140, 5), w('c', '2026-12-10', 140, 6)], 'squat', 'external', TODAY, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS);
    expect(f).toMatchObject({ status: 'progressing', evidence: 'low', algorithmVersion: 'stall-v1', windowStart: '2026-11-16' });
    expect(f.basis).toContain('new record on 2026-12-10');
    expect(f.basis).toContain('low evidence');
  });

  it('flat with at least 3 sessions in 4 weeks and no record', () => {
    const f = progressFlag(
      [w('a', '2026-11-01', 140, 6), w('b', '2026-11-20', 140, 5), w('c', '2026-11-27', 140, 6), w('d', '2026-12-04', 140, 5)],
      'squat',
      'external',
      TODAY,
      E1RM_VALIDATED_EXERCISE_IDS,
      E1RM_DEADLIFT_EXERCISE_IDS,
    );
    expect(f.status).toBe('flat');
    expect(f.sessionsInWindow).toBe(3);
  });

  it('not enough data below the session minimum; an old record does not count', () => {
    const f = progressFlag([w('a', '2026-10-01', 130, 5), w('b', '2026-10-20', 140, 5), w('c', '2026-12-01', 140, 5)], 'squat', 'external', TODAY, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS);
    expect(f.status).toBe('notEnoughData');
    expect(f.basis).toContain('1 session in 4 weeks');
  });

  it('ignores workouts after today and honours a custom window', () => {
    const workouts = [w('a', '2026-11-01', 140, 5), w('b', '2026-12-20', 150, 5)];
    expect(progressFlag(workouts, 'squat', 'external', TODAY, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS).status).toBe('notEnoughData');
    const f = progressFlag([w('a', '2026-11-01', 140, 5), w('b', '2026-11-03', 145, 5)], 'squat', 'external', TODAY, E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS, {
      windowWeeks: 8,
      minSessions: 2,
    });
    expect([f.status, f.windowStart]).toEqual(['progressing', '2026-10-19']);
  });
});

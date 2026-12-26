import { describe, expect, it } from 'vitest';
import { MISSING, type Reading } from '../../types/quality.ts';
import { TRAINING_DAY_VERSION, trainingDay, type TrainingDayInput } from './trainingDay.ts';

const TODAY = '2026-12-21';
const FIRST = '2026-12-10';
const logged: Reading<boolean> = { value: true, quality: 'measured', source: 'workout-log' };
const marked = (value: boolean): Reading<boolean> => ({ value, quality: 'measured', source: 'manual' });
const assumedRest: Reading<boolean> = { value: false, quality: 'assumed', source: 'default' };

const dayType = (over: Partial<TrainingDayInput> = {}): Reading<boolean> =>
  trainingDay({ date: '2026-12-15', currentDate: TODAY, hasWorkout: false, mark: null, firstWorkoutDate: FIRST, ...over });

describe('trainingDay (training-day-v1)', () => {
  it('has a version', () => {
    expect(TRAINING_DAY_VERSION).toBe('training-day-v1');
  });

  it('is training with a logged workout, on a past day and today; no mark undoes it (rule 1)', () => {
    for (const date of ['2026-12-15', TODAY]) {
      for (const mark of [null, true, false]) expect(dayType({ date, hasWorkout: true, mark })).toEqual(logged);
    }
  });

  it('is as marked without a workout, on any day (rule 2)', () => {
    for (const date of ['2026-12-01', '2026-12-15', TODAY]) {
      for (const mark of [true, false]) expect(dayType({ date, mark })).toEqual(marked(mark));
    }
    expect(dayType({ mark: true, firstWorkoutDate: null })).toEqual(marked(true));
  });

  it('is not known on the current day, or on a later one, without either (rule 3)', () => {
    expect(dayType({ date: TODAY })).toEqual(MISSING);
    // Logged further east, then flown back: the stored day is ahead of the local date.
    expect(dayType({ date: '2026-12-22' })).toEqual(MISSING);
  });

  it('is an assumed rest day once the day is over (rule 4)', () => {
    expect(dayType({ date: TODAY, currentDate: '2026-12-22' })).toEqual(assumedRest);
    expect(dayType()).toEqual(assumedRest);
  });

  it('starts assuming rest on the day of the first workout, not before (rules 4 and 5)', () => {
    // The first day has a workout, so rule 4 starts to matter the day after; the boundary itself is inclusive.
    expect(dayType({ date: FIRST })).toEqual(assumedRest);
    expect(dayType({ date: '2026-12-09' })).toEqual(MISSING);
  });

  it('is not known without any logged workout (rule 5)', () => {
    expect(dayType({ firstWorkoutDate: null })).toEqual(MISSING);
  });
});

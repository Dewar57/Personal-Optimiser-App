import { describe, expect, it } from 'vitest';
import type { DayLog } from '../storage/schema/dayLog.ts';
import { MISSING } from '../types/quality.ts';
import { DAY_MARK_AREAS, dayMarks } from './day-marks.ts';

const DAY = '2026-12-31';
const empty: DayLog = { date: DAY, timeZone: 'Europe/Prague', weightKg: MISSING, intakeKcal: MISSING, isTrainingDay: null, schemaVersion: 1 };
const marksOf = (input: Partial<Parameters<typeof dayMarks>[0]>) =>
  dayMarks({ dates: [DAY], logs: [], foodDates: [], workoutDates: [], measuredDates: [], ...input }).get(DAY);

describe('dayMarks', () => {
  it('has three steps, food at the base, until the first night', () => {
    expect(DAY_MARK_AREAS).toEqual(['food', 'training', 'body']);
  });

  it('marks what is logged, each area by itself', () => {
    const none = { food: false, training: false, body: false };
    expect(marksOf({})).toEqual(none);
    expect(marksOf({ foodDates: [DAY] })).toEqual({ ...none, food: true });
    expect(marksOf({ logs: [{ ...empty, intakeKcal: { value: 2500, quality: 'estimated', source: 'manual' } }] })).toEqual({ ...none, food: true });
    expect(marksOf({ workoutDates: [DAY] })).toEqual({ ...none, training: true });
    expect(marksOf({ logs: [{ ...empty, weightKg: { value: 80, quality: 'measured', source: 'manual' } }] })).toEqual({ ...none, body: true });
    expect(marksOf({ measuredDates: [DAY] })).toEqual({ ...none, body: true });
  });

  it('does not count a training mark, flags or old sleep values', () => {
    const log: DayLog = { ...empty, isTrainingDay: true, flags: { sick: true }, sleep: { onset: '23:00', wake: '07:00' } };
    expect(marksOf({ logs: [log] })).toEqual({ food: false, training: false, body: false });
  });

  it('keeps the days apart over New Year', () => {
    const marks = dayMarks({ dates: [DAY, '2027-01-01'], logs: [], foodDates: [DAY], workoutDates: ['2027-01-01'], measuredDates: [] });
    expect([...marks]).toEqual([
      [DAY, { food: true, training: false, body: false }],
      ['2027-01-01', { food: false, training: true, body: false }],
    ]);
  });
});

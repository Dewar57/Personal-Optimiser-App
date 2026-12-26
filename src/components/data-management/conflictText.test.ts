import { describe, expect, it } from 'vitest';
import type { SyncConflict } from '../../storage/schema/sync.ts';
import { conflictDiff, conflictExplanation, conflictTitle } from './conflictText.ts';

const conflict = (patch: Partial<SyncConflict>): SyncConflict => ({
  id: 'c1',
  table: 'dayLogs',
  key: '2026-12-19',
  local: null,
  remote: null,
  kept: 'remote',
  reason: 'concurrentEdit',
  detectedAt: 0,
  resolvedAt: null,
  ...patch,
});

describe('conflictDiff', () => {
  it('lists only the fields that differ, readings as their values', () => {
    const local = { date: 'd', weightKg: { value: 80, quality: 'measured', source: 'manual' }, intakeKcal: { value: null, source: 'missing' }, schemaVersion: 1 };
    const remote = { date: 'd', weightKg: { value: null, source: 'missing' }, intakeKcal: { value: null, source: 'missing' }, caffeine: [{ time: '08:30', mg: 120 }], schemaVersion: 1 };
    expect(conflictDiff(local, remote)).toEqual([
      { field: 'weightKg', local: '80', remote: '—' },
      { field: 'caffeine', local: '—', remote: '[{"time":"08:30","mg":120}]' },
    ]);
  });

  it('a deleted side, and long values cut short', () => {
    expect(conflictDiff(null, { a: 1 })).toEqual([{ field: 'record', local: 'deleted', remote: 'present' }]);
    const [d] = conflictDiff({ entries: [] }, { entries: Array.from({ length: 50 }, (_, i) => i) });
    expect(d?.remote).toHaveLength(120);
    expect(d?.remote.endsWith('…')).toBe(true);
  });
});

describe('conflictTitle and explanation', () => {
  it('names the record in plain words', () => {
    expect(conflictTitle(conflict({}))).toBe('Day 2026-12-19');
    expect(conflictTitle(conflict({ table: 'exercises', key: 'e1', remote: { name: 'Fly' } }))).toBe('Exercise "Fly"');
    expect(conflictTitle(conflict({ table: 'workouts', key: 'w1', local: { date: '2026-12-18' } }))).toBe('Workout on 2026-12-18');
    expect(conflictTitle(conflict({ table: 'settings', key: 'energy' }))).toBe('Energy settings');
    expect(conflictTitle(conflict({ table: 'foods', key: 'f1', local: { name: 'Mléko' } }))).toBe('Food "Mléko"');
    expect(conflictTitle(conflict({ table: 'foodEntries', key: 'x', remote: { name: 'Mléko', date: '2026-12-20' } }))).toBe('Food entry "Mléko" on 2026-12-20');
    expect(conflictTitle(conflict({ table: 'foodDays' }))).toBe('Food log status of 2026-12-19');
    expect(conflictTitle(conflict({ table: 'energyGoals' }))).toBe('Goal from 2026-12-19');
    expect(conflictTitle(conflict({ table: 'bodyMeasurements' }))).toBe('Measurements of 2026-12-19');
    expect(conflictTitle(conflict({ table: 'supplements', key: 's1', local: { name: 'Kreatin' } }))).toBe('Supplement "Kreatin"');
    expect(conflictTitle(conflict({ table: 'supplementEntries', key: 'x', remote: { name: 'Kreatin', date: '2026-12-20' } }))).toBe('Supplement entry "Kreatin" on 2026-12-20');
    expect(conflictExplanation(conflict({ table: 'supplements', reason: 'referencedDelete' }))).toMatch(/log entries here use it/);
    expect(conflictExplanation(conflict({ table: 'foods', reason: 'referencedDelete' }))).toMatch(/log entries or recipes here use it/);
    expect(conflictExplanation(conflict({ table: 'exercises', reason: 'referencedDelete' }))).toMatch(/workouts or routines here use it/);
    expect(conflictExplanation(conflict({ local: { a: 1 } }))).toMatch(/^Deleted on one device/);
    expect(conflictExplanation(conflict({ reason: 'nameClash' }))).toMatch(/Both are kept/);
  });
});

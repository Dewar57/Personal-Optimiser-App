import { describe, expect, expectTypeOf, it } from 'vitest';
import type { Reading } from '../../types/quality.ts';
import { DayLogSchema, DayLogV1Schema, WeightKgSchema, type DayLog } from './dayLog.ts';
import { IsoDateSchema, LocalTimeSchema, TimeZoneSchema } from './primitives.ts';
import { ReadingSchema } from './reading.ts';
import { DEFAULT_ENERGY_SETTINGS, EnergySettingsSchema } from './settings.ts';

const validDay: DayLog = {
  date: '2026-03-02',
  timeZone: 'Europe/Prague',
  weightKg: { value: 80.4, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: true,
  schemaVersion: 1,
};

const issuesOf = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }): string[] =>
  r.error?.issues.map((i) => i.path.join('.')) ?? [];

describe('primitives', () => {
  it('accepts only real ISO calendar dates', () => {
    expect(IsoDateSchema.safeParse('2028-02-29').success).toBe(true);
    for (const bad of ['2026-02-29', '2026-02-30', '2026-13-01', '2026-1-05', '05/01/2026', '']) {
      expect(IsoDateSchema.safeParse(bad).success, bad).toBe(false);
    }
  });

  it('accepts HH:mm local times', () => {
    expect(LocalTimeSchema.safeParse('00:00').success).toBe(true);
    expect(LocalTimeSchema.safeParse('23:59').success).toBe(true);
    for (const bad of ['24:00', '7:30', '07:60', '07:30:00']) expect(LocalTimeSchema.safeParse(bad).success).toBe(false);
  });

  it('accepts IANA zones only', () => {
    expect(TimeZoneSchema.safeParse('Europe/Prague').success).toBe(true);
    expect(TimeZoneSchema.safeParse('UTC').success).toBe(true);
    expect(TimeZoneSchema.safeParse('Mars/Olympus').success).toBe(false);
  });
});

describe('ReadingSchema', () => {
  const R = ReadingSchema(WeightKgSchema);

  it('matches the Reading<T> type', () => {
    expectTypeOf<DayLog['weightKg']>().toExtend<Reading<number>>();
  });

  it('rejects a quality on a missing reading (C7)', () => {
    expect(R.safeParse({ value: null, source: 'missing' }).success).toBe(true);
    expect(R.safeParse({ value: null, quality: 'assumed', source: 'missing' }).success).toBe(false);
  });

  it('requires a quality and a non-missing source on a present reading', () => {
    expect(R.safeParse({ value: 80, source: 'manual' }).success).toBe(false);
    expect(R.safeParse({ value: 80, quality: 'measured', source: 'missing' }).success).toBe(false);
    expect(R.safeParse({ value: null, quality: 'measured', source: 'manual' }).success).toBe(false);
  });

  it('forbids measured imputed values', () => {
    expect(R.safeParse({ value: 80, quality: 'measured', source: 'imputed' }).success).toBe(false);
    expect(R.safeParse({ value: 80, quality: 'estimated', source: 'imputed' }).success).toBe(true);
  });
});

describe('DayLogSchema', () => {
  it('accepts a minimal valid day', () => {
    expect(DayLogSchema.parse(validDay)).toEqual(validDay);
  });

  it('accepts a full day with later-milestone fields', () => {
    const full: DayLog = {
      ...validDay,
      sleep: { onset: '23:10', wake: '06:45', quality: 4 },
      waistCm: { value: 85, quality: 'measured', source: 'manual' },
      training: [{ durationMin: 60, type: 'strength', rpe: 8 }],
      goalMode: 'cut',
      caffeine: [{ time: '07:30', mg: 95 }],
      meals: { first: '08:00', last: '19:30' },
      light: { morningOutdoorMin: 20, evening: 'filtered' },
      flags: { sick: false, alcoholUnits: 0 },
      measured: { restingHr: 52, hrvMs: 61 },
    };
    expect(DayLogSchema.safeParse(full).success).toBe(true);
  });

  it('rejects out-of-bound values with the field path', () => {
    const r = DayLogSchema.safeParse({
      ...validDay,
      weightKg: { value: 800, quality: 'measured', source: 'manual' },
      intakeKcal: { value: -5, quality: 'estimated', source: 'manual' },
    });
    expect(r.success).toBe(false);
    expect(issuesOf(r)).toEqual(expect.arrayContaining(['weightKg.value', 'intakeKcal.value']));
  });

  it('no longer holds strength; schema v1 day logs did (M3b Q7)', () => {
    const legacy = { ...validDay, strength: [{ exercise: 'Squat', sets: [{ loadKg: 100, reps: 5, rir: 2 }] }] };
    expect(DayLogSchema.safeParse(legacy).success).toBe(false);
    expect(DayLogV1Schema.safeParse(legacy).success).toBe(true);
    expect(DayLogV1Schema.safeParse({ ...legacy, mood: 3 }).success).toBe(false);
  });

  it('rejects unknown keys and wrong schema versions', () => {
    expect(DayLogSchema.safeParse({ ...validDay, mood: 3 }).success).toBe(false);
    expect(DayLogSchema.safeParse({ ...validDay, schemaVersion: 2 }).success).toBe(false);
  });

  it('allows 0 kcal as a real logged value', () => {
    const r = DayLogSchema.safeParse({ ...validDay, intakeKcal: { value: 0, quality: 'estimated', source: 'manual' } });
    expect(r.success).toBe(true);
  });
});

describe('EnergySettingsSchema', () => {
  it('accepts the defaults', () => {
    expect(EnergySettingsSchema.parse(DEFAULT_ENERGY_SETTINGS)).toEqual(DEFAULT_ENERGY_SETTINGS);
  });

  it('rejects a descending protein range and an unknown override', () => {
    expect(EnergySettingsSchema.safeParse({ ...DEFAULT_ENERGY_SETTINGS, proteinGPerKgRange: [2.0, 1.6] }).success).toBe(false);
    expect(
      EnergySettingsSchema.safeParse({ ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { weekendShift: 0.2 } }).success,
    ).toBe(false);
  });

  it('requires an integer kcal floor override', () => {
    expect(
      EnergySettingsSchema.safeParse({ ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { calFloor: 1500.5 } }).success,
    ).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { isEmptyDay, newDay, withValues } from '../../storage/dayValues.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { MISSING } from '../../types/quality.ts';
import { localDate, parseDecimal } from '../parseNumber.ts';
import { buildWeightPatch, goneText, weightText } from './dayForm.ts';

const TZ = 'Europe/Prague';
const imported: DayLog = {
  date: '2026-01-05',
  timeZone: 'Europe/London',
  weightKg: { value: 80.1, quality: 'measured', source: 'csv-import' },
  waistCm: { value: 85, quality: 'measured', source: 'csv-import' },
  intakeKcal: { value: 2500, quality: 'estimated', source: 'csv-import' },
  isTrainingDay: true,
  sleep: { onset: '23:00', wake: '07:00' },
  schemaVersion: 1,
};

/** The day after a save of this weight. */
function saved(text: string, log: DayLog | null): DayLog {
  const r = buildWeightPatch(text, log);
  if (!r.ok) throw new Error('expected ok');
  return withValues(log ?? newDay('2026-01-06', TZ), r.patch);
}

describe('parseDecimal / localDate', () => {
  it('accepts comma and dot decimals', () => {
    expect(parseDecimal('80,4')).toBe(80.4);
    expect(parseDecimal(' 80.4 ')).toBe(80.4);
    expect(parseDecimal('2 100')).toBe(2100);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('80kg')).toBe('invalid');
    expect(parseDecimal('-5')).toBe('invalid');
  });

  it('gives the local date in a zone', () => {
    expect(localDate(new Date('2026-12-12T23:30:00Z'), 'Europe/Prague')).toBe('2026-12-13');
    expect(localDate(new Date('2026-12-12T23:30:00Z'), 'UTC')).toBe('2026-12-12');
  });
});

describe('buildWeightPatch', () => {
  it('creates a manual day with explicit quality', () => {
    expect(saved('80,4', null)).toEqual({
      date: '2026-01-06',
      timeZone: TZ,
      weightKg: { value: 80.4, quality: 'measured', source: 'manual' },
      intakeKcal: MISSING,
      isTrainingDay: null,
      schemaVersion: 1,
    });
  });

  it('holds only the weight, so every other stored field stays', () => {
    const stored: DayLog = {
      ...imported,
      training: [{ durationMin: 60, type: 'strength', rpe: 8 }],
      caffeine: [{ time: '08:00', mg: 63 }],
      light: { evening: 'filtered' },
      flags: { sick: true, alcoholUnits: 1.5 },
    };
    const weightKg = { value: 80.5, quality: 'measured', source: 'manual' } as const;
    expect(buildWeightPatch('80.5', stored)).toEqual({ ok: true, patch: { weightKg } });
    // Intake, the old waist, sleep, sessions, caffeine and old alcohol units survive the edit (D33).
    expect(saved('80.5', stored)).toEqual({ ...stored, weightKg });
  });

  it('keeps the reading of a value that is the same as before', () => {
    expect(saved(weightText(imported), imported)).toEqual(imported);
  });

  it('reports unparseable and out-of-range input', () => {
    expect(buildWeightPatch('abc', null)).toEqual({ ok: false, error: 'Enter a number, e.g. 80.4' });
    expect(buildWeightPatch('800', null)).toEqual({ ok: false, error: expect.stringMatching(/at most 300 kg/) as string });
  });

  it('does not take an empty weight: its own button deletes it', () => {
    expect(buildWeightPatch(' ', imported)).toEqual({ ok: false, error: 'Enter a number, e.g. 80.4' });
  });
});

describe('weightText', () => {
  it('shows the stored weight, and nothing on a day without one', () => {
    expect(weightText(imported)).toBe('80.1');
    expect(weightText(newDay('2026-01-06', TZ))).toBe('');
    expect(weightText(null)).toBe('');
  });
});

describe('flags', () => {
  it('writes only the flags that are set, and removes those that are cleared', () => {
    expect(withValues(newDay('2026-01-06', TZ), { sick: true }).flags).toEqual({ sick: true });
    expect('flags' in saved('80', null)).toBe(false);
    expect('flags' in withValues({ ...imported, flags: { travel: true } }, { travel: false })).toBe(false);
  });

  it('keep old alcohol units, also when the last other flag goes', () => {
    const drank: DayLog = { ...imported, flags: { travel: true, alcoholUnits: 2 } };
    expect(withValues(drank, { travel: false, sick: false }).flags).toEqual({ alcoholUnits: 2 });
    expect(isEmptyDay({ ...newDay('2026-01-06', TZ), flags: { alcoholUnits: 0 } })).toBe(false);
  });
});

describe('goneText', () => {
  it('names what a save took away, and nothing else', () => {
    expect(goneText(imported, { weightKg: MISSING })).toBe('weight 80.1 kg, 05.01.2026');
    expect(goneText(imported, { weightKg: MISSING, waistCm: MISSING })).toBe('weight 80.1 kg and waist 85 cm, 05.01.2026');
    expect(goneText(imported, { isTrainingDay: null, sick: false })).toBeNull();
  });
});

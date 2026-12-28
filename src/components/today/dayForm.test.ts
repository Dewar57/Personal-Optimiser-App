import { describe, expect, it } from 'vitest';
import { newDay, withValues } from '../../storage/dayValues.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { MISSING } from '../../types/quality.ts';
import { localDate, parseDecimal } from '../parseNumber.ts';
import { alcoholText, buildPatch, buildWeightPatch, formFromLog, goneText, type DayForm } from './dayForm.ts';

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

/** The day after a save of these fields. */
function saved(fields: Partial<DayForm>, log: DayLog | null): DayLog {
  const r = buildPatch(fields, log);
  if (!r.ok) throw new Error('expected ok');
  return withValues(log ?? newDay('2026-01-06', TZ), r.patch);
}
const errorsOf = (fields: Partial<DayForm>) => {
  const r = buildPatch(fields, null);
  return r.ok ? {} : r.errors;
};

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

describe('buildPatch', () => {
  it('creates a manual day with explicit quality', () => {
    expect(saved({ weightKg: '80,4' }, null)).toEqual({
      date: '2026-01-06',
      timeZone: TZ,
      weightKg: { value: 80.4, quality: 'measured', source: 'manual' },
      intakeKcal: MISSING,
      isTrainingDay: null,
      schemaVersion: 1,
    });
  });

  it('holds only the fields it was given, so every other stored field stays', () => {
    const stored: DayLog = {
      ...imported,
      training: [{ durationMin: 60, type: 'strength', rpe: 8 }],
      caffeine: [{ time: '08:00', mg: 63 }],
      light: { evening: 'filtered' },
    };
    const r = buildPatch({ weightKg: '80.5' }, stored);
    expect(r).toEqual({ ok: true, patch: { weightKg: { value: 80.5, quality: 'measured', source: 'manual' } } });
    // Only the weight changed: intake, sleep, sessions and caffeine survive the edit (D33).
    expect(saved({ weightKg: '80.5' }, stored)).toEqual({ ...stored, weightKg: { value: 80.5, quality: 'measured', source: 'manual' } });
  });

  it('keeps the reading of a value that is the same as before', () => {
    expect(saved(formFromLog(imported), imported)).toEqual(imported);
  });

  it('keeps an old waist, which is shown in the measuring form', () => {
    expect(saved({ weightKg: '80.5', alcoholUnits: '1' }, imported).waistCm).toEqual(imported.waistCm);
  });

  it('reports unparseable and out-of-range input per field', () => {
    expect(buildPatch({ weightKg: 'abc' }, null)).toEqual({ ok: false, errors: { weightKg: 'Enter a number, e.g. 80.4' } });
    const errors = errorsOf({ weightKg: '800' });
    expect(errors.weightKg).toMatch(/at most 300 kg/);
  });

  it('reports a bad alcohol value', () => {
    expect(errorsOf({ alcoholUnits: 'lots' }).alcoholUnits).toBe('Enter a number');
    expect(errorsOf({ alcoholUnits: '99' }).alcoholUnits).toMatch(/at most 50/);
    expect(errorsOf({ alcoholUnits: '-1' }).alcoholUnits).toBe('Enter a number');
  });

  it('allows a day without weight', () => {
    expect(saved({ alcoholUnits: '1' }, null)).toMatchObject({ weightKg: MISSING, flags: { alcoholUnits: 1 } });
  });

  it('does not take an empty weight: its own button deletes it', () => {
    expect(buildWeightPatch(' ', imported)).toEqual({ ok: false, errors: { weightKg: 'Enter a number, e.g. 80.4' } });
    expect(buildWeightPatch('80,4', null)).toMatchObject({ ok: true, patch: { weightKg: { value: 80.4 } } });
  });
});

describe('formFromLog', () => {
  it('shows stored values, and nothing on a new day', () => {
    expect(formFromLog(imported)).toEqual({ weightKg: '80.1', alcoholUnits: '' });
    expect(formFromLog(null)).toEqual({ weightKg: '', alcoholUnits: '' });
    // Zero units is a value, not an empty field.
    expect(formFromLog({ ...imported, flags: { alcoholUnits: 0 } }).alcoholUnits).toBe('0');
  });
});

describe('flags', () => {
  it('writes only the flags that are set', () => {
    const day = withValues(newDay('2026-01-06', TZ), { sick: true, alcoholUnits: 1.5 });
    expect(day.flags).toEqual({ sick: true, alcoholUnits: 1.5 });
    expect(saved({ alcoholUnits: '1,5' }, null).flags).toEqual({ alcoholUnits: 1.5 });
    expect('flags' in saved({ weightKg: '80' }, null)).toBe(false);
  });

  it('removes flags the user cleared, and keeps the others', () => {
    const stored: DayLog = { ...imported, flags: { travel: true } };
    expect('flags' in withValues(stored, { travel: false })).toBe(false);
    expect(withValues({ ...stored, flags: { travel: true, alcoholUnits: 2 } }, { alcoholUnits: null }).flags).toEqual({ travel: true });
  });
});

describe('the words for the values of a day', () => {
  const drank: DayLog = { ...imported, flags: { alcoholUnits: 1 } };

  it('names the units that are logged', () => {
    expect(alcoholText(drank)).toBe('1 unit');
    expect(alcoholText({ ...drank, flags: { alcoholUnits: 0 } })).toBe('0 units');
    expect(alcoholText(null)).toBe('');
  });

  it('names what a save took away, and nothing else', () => {
    expect(goneText(drank, { weightKg: MISSING })).toBe('weight 80.1 kg, 05.01.2026');
    expect(goneText(drank, { waistCm: MISSING, alcoholUnits: null })).toBe('waist 85 cm and 1 unit of alcohol, 05.01.2026');
    expect(goneText(drank, { isTrainingDay: null, sick: false })).toBeNull();
    expect(goneText(imported, { alcoholUnits: null })).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { MISSING } from '../../types/quality.ts';
import { buildDayLog, EMPTY_FLAGS, formFromLog, suggestTrainingDay, type CoreForm } from './formModel.ts';
import { localDate, parseDecimal } from './parseNumber.ts';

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
const empty: CoreForm = { date: '2026-01-06', weight: '', waist: '', isTrainingDay: null, flags: EMPTY_FLAGS };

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

describe('buildDayLog', () => {
  it('creates a manual day with explicit quality', () => {
    const r = buildDayLog({ ...empty, weight: '80,4', isTrainingDay: false }, undefined, TZ);
    expect(r).toEqual({
      ok: true,
      warnings: [],
      log: {
        date: '2026-01-06',
        timeZone: TZ,
        weightKg: { value: 80.4, quality: 'measured', source: 'manual' },
        intakeKcal: MISSING,
        isTrainingDay: false,
        schemaVersion: 1,
      },
    });
  });

  it('keeps every stored field the form does not show, and unchanged imported readings', () => {
    const stored: DayLog = {
      ...imported,
      training: [{ durationMin: 60, type: 'strength', rpe: 8 }],
      caffeine: [{ time: '08:00', mg: 63 }],
      light: { evening: 'filtered' },
    };
    const r = buildDayLog({ ...formFromLog('2026-01-05', stored, null), weight: '80.5' }, stored, TZ);
    if (!r.ok) throw new Error('expected ok');
    // Only the weight changed: intake, sleep, sessions and caffeine survive the edit (D33).
    expect(r.log).toEqual({ ...stored, weightKg: { value: 80.5, quality: 'measured', source: 'manual' } });
  });

  it('removes waist when the field is cleared', () => {
    const r = buildDayLog({ ...formFromLog('2026-01-05', imported, null), waist: '' }, imported, TZ);
    expect(r.ok && 'waistCm' in r.log).toBe(false);
  });

  it('reports unparseable and out-of-range input per field', () => {
    expect(buildDayLog({ ...empty, weight: 'abc' }, undefined, TZ)).toEqual({
      ok: false,
      errors: { weight: 'Enter a number, e.g. 80.4' },
    });
    const r = buildDayLog({ ...empty, weight: '800', waist: '999' }, undefined, TZ);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.weight).toMatch(/at most 300 kg/);
      expect(r.errors.waist).toMatch(/at most 200 cm/);
    }
  });

  it('allows a day without weight, with a warning', () => {
    const r = buildDayLog({ ...empty, waist: '85' }, undefined, TZ);
    expect(r.ok && r.warnings).toEqual(['No weight: this day is not used by the energy engine.']);
  });
});

describe('formFromLog / suggestTrainingDay', () => {
  it('shows stored values and suggests training from a week earlier', () => {
    expect(formFromLog('2026-01-05', imported, false)).toEqual({
      date: '2026-01-05',
      weight: '80.1',
      waist: '85',
      isTrainingDay: true,
      flags: EMPTY_FLAGS,
    });
    expect(suggestTrainingDay([imported], '2026-01-12')).toBe(true);
    expect(suggestTrainingDay([imported], '2026-01-13')).toBeNull();
    expect(formFromLog('2026-01-12', undefined, true).isTrainingDay).toBe(true);
  });
});

describe('flags', () => {
  const withFlags = (flags: Partial<CoreForm['flags']>): CoreForm => ({ ...empty, weight: '80', flags: { ...EMPTY_FLAGS, ...flags } });

  it('writes only the flags that are set', () => {
    const r = buildDayLog(withFlags({ sick: true, alcoholUnits: '1,5' }), undefined, TZ);
    expect(r.ok && r.log.flags).toEqual({ sick: true, alcoholUnits: 1.5 });
    const none = buildDayLog(withFlags({}), undefined, TZ);
    expect(none.ok && 'flags' in none.log).toBe(false);
  });

  it('removes flags the user cleared', () => {
    const stored: DayLog = { ...imported, flags: { travel: true } };
    const form = formFromLog('2026-01-05', stored, null);
    expect(form.flags.travel).toBe(true);
    const r = buildDayLog({ ...form, flags: EMPTY_FLAGS }, stored, TZ);
    expect(r.ok && 'flags' in r.log).toBe(false);
  });

  it('reports a bad alcohol value', () => {
    const errorOf = (alcoholUnits: string) => {
      const r = buildDayLog(withFlags({ alcoholUnits }), undefined, TZ);
      return r.ok ? undefined : r.errors['flags.alcoholUnits'];
    };
    expect(errorOf('lots')).toBe('Enter a number');
    expect(errorOf('99')).toMatch(/at most 50/);
  });
});

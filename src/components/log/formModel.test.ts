import { describe, expect, it } from 'vitest';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { buildDayLog, EMPTY_MORE, formFromLog, hasMore, suggestTrainingDay, type CoreForm } from './formModel.ts';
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
const empty: CoreForm = { date: '2026-01-06', weight: '', intake: '', waist: '', isTrainingDay: null, more: EMPTY_MORE };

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
    const r = buildDayLog({ ...empty, weight: '80,4', intake: '2100', isTrainingDay: false }, undefined, TZ);
    expect(r).toEqual({
      ok: true,
      warnings: [],
      log: {
        date: '2026-01-06',
        timeZone: TZ,
        weightKg: { value: 80.4, quality: 'measured', source: 'manual' },
        intakeKcal: { value: 2100, quality: 'estimated', source: 'manual' },
        isTrainingDay: false,
        schemaVersion: 1,
      },
    });
  });

  it('stores empty intake as missing, never filled in', () => {
    const r = buildDayLog({ ...empty, weight: '80' }, undefined, TZ);
    expect(r.ok && r.log.intakeKcal).toEqual({ value: null, source: 'missing' });
  });

  it('keeps unchanged imported readings and other fields when editing', () => {
    const r = buildDayLog({ ...formFromLog('2026-01-05', imported, null), intake: '2400' }, imported, TZ);
    if (!r.ok) throw new Error('expected ok');
    expect(r.log.weightKg).toEqual(imported.weightKg);
    expect(r.log.waistCm).toEqual(imported.waistCm);
    expect(r.log.intakeKcal).toEqual({ value: 2400, quality: 'estimated', source: 'manual' });
    expect(r.log.sleep).toEqual(imported.sleep);
    expect(r.log.timeZone).toBe('Europe/London');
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
    const r = buildDayLog({ ...empty, weight: '800', intake: '99999' }, undefined, TZ);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.weight).toMatch(/at most 300 kg/);
      expect(r.errors.intake).toMatch(/at most 15000 kcal/);
    }
  });

  it('allows a day without weight, with a warning', () => {
    const r = buildDayLog({ ...empty, intake: '2000' }, undefined, TZ);
    expect(r.ok && r.warnings).toEqual(['No weight: this day is not used by the energy engine.']);
  });
});

describe('formFromLog / suggestTrainingDay', () => {
  it('shows stored values and suggests training from a week earlier', () => {
    expect(formFromLog('2026-01-05', imported, false)).toEqual({
      date: '2026-01-05',
      weight: '80.1',
      intake: '2500',
      waist: '85',
      isTrainingDay: true,
      more: { ...EMPTY_MORE, sleepOnset: '23:00', sleepWake: '07:00' },
    });
    expect(suggestTrainingDay([imported], '2026-01-12')).toBe(true);
    expect(suggestTrainingDay([imported], '2026-01-13')).toBeNull();
    expect(formFromLog('2026-01-12', undefined, true).isTrainingDay).toBe(true);
  });
});

describe('optional sections', () => {
  const withMore = (more: Partial<CoreForm['more']>): CoreForm => ({ ...empty, weight: '80', more: { ...EMPTY_MORE, ...more } });

  it('writes sleep, sessions, caffeine and flags', () => {
    const r = buildDayLog(
      withMore({
        sleepOnset: '23:15',
        sleepWake: '06:45',
        sleepQuality: '4',
        sessions: [
          { durationMin: '60', type: 'strength', rpe: '8' },
          { durationMin: '', type: 'cardio', rpe: '' },
        ],
        caffeine: [
          { time: '07:30', mg: '95' },
          { time: '13:00', mg: '' },
        ],
        sick: true,
        alcoholUnits: '1,5',
      }),
      undefined,
      TZ,
    );
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(r.log.sleep).toEqual({ onset: '23:15', wake: '06:45', quality: 4 });
    expect(r.log.training).toEqual([{ durationMin: 60, type: 'strength', rpe: 8 }]);
    expect(r.log.caffeine).toEqual([{ time: '07:30', mg: 95 }]);
    expect(r.log.flags).toEqual({ sick: true, alcoholUnits: 1.5 });
  });

  it('leaves optional sections out when empty', () => {
    const r = buildDayLog(withMore({}), undefined, TZ);
    if (!r.ok) throw new Error('expected ok');
    for (const key of ['sleep', 'training', 'caffeine', 'flags']) expect(key in r.log).toBe(false);
  });

  it('removes a section the user cleared, keeps untouched fields', () => {
    const stored: DayLog = { ...imported, light: { evening: 'filtered' }, caffeine: [{ time: '08:00', mg: 63 }] };
    const form = formFromLog('2026-01-05', stored, null);
    const r = buildDayLog({ ...form, more: { ...form.more, caffeine: [], sleepOnset: '', sleepWake: '' } }, stored, TZ);
    if (!r.ok) throw new Error('expected ok');
    expect('caffeine' in r.log).toBe(false);
    expect('sleep' in r.log).toBe(false);
    expect(r.log.light).toEqual({ evening: 'filtered' });
  });

  it('reports errors by path', () => {
    const r = buildDayLog(
      withMore({
        sleepOnset: '23:00',
        sessions: [{ durationMin: '45', type: 'cardio', rpe: '12' }],
        caffeine: [{ time: '07:00', mg: 'lots' }],
      }),
      undefined,
      TZ,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors['sleep']).toMatch(/both/);
      expect(r.errors['caffeine.0.mg']).toBe('Enter a number');
    }
    const rpe = buildDayLog(withMore({ sessions: [{ durationMin: '45', type: 'cardio', rpe: '12' }] }), undefined, TZ);
    expect(!rpe.ok && rpe.errors['training.0.rpe']).toMatch(/at most 10/);
  });

  it('knows when the section has content', () => {
    expect(hasMore(EMPTY_MORE)).toBe(false);
    expect(hasMore({ ...EMPTY_MORE, travel: true })).toBe(true);
  });
});

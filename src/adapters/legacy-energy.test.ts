import { describe, expect, it } from 'vitest';
import { LEGACY_DEFAULT_CONFIG } from '../engines/energy/legacy-ewma-v0/config.ts';
import { processEwma } from '../engines/energy/legacy-ewma-v0/processEwma.ts';
import { DayLogSchema, type DayLog } from '../storage/schema/dayLog.ts';
import { expectClose, loadGolden } from '../test/golden.ts';
import { MISSING } from '../types/quality.ts';
import { toLegacyLogs } from './legacy-energy.ts';

const golden = loadGolden();
const FIELDS = ['effectiveCal', 'trendWt', 'trendCal', 'trendWaist', 'tdee'] as const;

/** A golden scenario as stored days. Validated, as every stored record is. */
function scenarioAsDayLogs(input: (typeof golden.processEWMA)[string]['input']): DayLog[] {
  return input.map((r) =>
    DayLogSchema.parse({
      date: r.date,
      timeZone: 'Europe/Prague',
      weightKg: { value: r.wt, quality: 'measured', source: 'csv-import' },
      intakeKcal: r.cal ? { value: r.cal, quality: 'estimated', source: 'csv-import' } : MISSING,
      ...(r.waist ? { waistCm: { value: r.waist, quality: 'measured', source: 'csv-import' } } : {}),
      isTrainingDay: Boolean(r.training),
      schemaVersion: 1,
    }),
  );
}

describe('DayLog → LegacyLog → processEwma', () => {
  for (const [name, scenario] of Object.entries(golden.processEWMA)) {
    it(`reproduces golden ${name} within 1e-6`, () => {
      const { logs, skippedDates } = toLegacyLogs(scenarioAsDayLogs(scenario.input));
      expect(skippedDates).toEqual([]);
      const out = processEwma(logs, LEGACY_DEFAULT_CONFIG);
      scenario.output.forEach((expected, i) => {
        for (const f of FIELDS) expectClose(out[i]?.[f] ?? null, expected[f], `${name}[${i}] ${f}`);
      });
    });
  }
});

describe('toLegacyLogs', () => {
  const base: DayLog = {
    date: '2026-01-05',
    timeZone: 'Europe/Prague',
    weightKg: { value: 80, quality: 'measured', source: 'manual' },
    intakeKcal: MISSING,
    isTrainingDay: null,
    schemaVersion: 1,
  };

  it('maps fields and keeps missing intake as null', () => {
    expect(toLegacyLogs([base]).logs).toEqual([{ date: '2026-01-05', wt: 80, cal: null, waist: null, training: false }]);
  });

  it('skips days without a weight', () => {
    const out = toLegacyLogs([{ ...base, weightKg: MISSING }, { ...base, date: '2026-01-06' }]);
    expect(out.skippedDates).toEqual(['2026-01-05']);
    expect(out.logs.map((l) => l.date)).toEqual(['2026-01-06']);
  });
});

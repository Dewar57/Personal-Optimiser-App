import { describe, expect, it } from 'vitest';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { MISSING } from '../../types/quality.ts';
import { loadLegacyCsvImport } from '../../test/legacyReference.ts';
import { exportTrendaCsv, trendaCsvFileName } from './export.ts';
import { parseTrendaCsv } from './parse.ts';

const TZ = 'Europe/Prague';
const day = (date: string, over: Partial<DayLog> = {}): DayLog => ({
  date,
  timeZone: TZ,
  weightKg: { value: 80.4, quality: 'measured', source: 'csv-import' },
  intakeKcal: { value: 2100, quality: 'estimated', source: 'csv-import' },
  isTrainingDay: true,
  schemaVersion: 1,
  ...over,
});

const logs: DayLog[] = [
  day('2026-01-07', { intakeKcal: { value: 0, quality: 'estimated', source: 'csv-import' }, isTrainingDay: null }),
  day('2026-01-05', { waistCm: { value: 85.5, quality: 'measured', source: 'csv-import' } }),
  day('2026-01-06', { intakeKcal: MISSING, isTrainingDay: false }),
];

describe('exportTrendaCsv', () => {
  it('writes the Trenda header and rows sorted by date', () => {
    expect(exportTrendaCsv(logs).text).toBe(
      'Date,Weight,Calories,Waist,Training\n' +
        '2026-01-05,80.4,2100,85.5,Yes\n' +
        '2026-01-06,80.4,,,No\n' +
        '2026-01-07,80.4,0,,\n',
    );
  });

  it('round-trips through parseTrendaCsv', () => {
    const { rows, issues } = parseTrendaCsv(exportTrendaCsv(logs).text, { timeZone: TZ });
    expect(issues).toEqual([]);
    expect(rows).toEqual([...logs].sort((a, b) => a.date.localeCompare(b.date)));
  });

  it('is readable by Trenda itself', () => {
    const legacy = loadLegacyCsvImport()(exportTrendaCsv(logs).text);
    // An empty Training cell becomes "" in Trenda, which it treats as No.
    expect(legacy.map((r) => [r.date, r.wt, r.cal, r.waist, Boolean(r.training)])).toEqual([
      ['2026-01-05', 80.4, 2100, 85.5, true],
      ['2026-01-06', 80.4, null, null, false],
      ['2026-01-07', 80.4, 0, null, false],
    ]);
  });

  it('skips and reports days without a weight', () => {
    const out = exportTrendaCsv([day('2026-01-05', { weightKg: MISSING }), day('2026-01-06')]);
    expect(out.skippedDates).toEqual(['2026-01-05']);
    expect(out.text.trim().split('\n')).toHaveLength(2);
  });

  it('names files trenda-YYYY-MM-DD.csv', () => {
    expect(trendaCsvFileName(new Date('2026-12-09T10:00:00Z'))).toBe('trenda-2026-12-09.csv');
  });
});

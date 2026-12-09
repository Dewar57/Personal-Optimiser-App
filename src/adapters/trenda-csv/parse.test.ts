import { describe, expect, it } from 'vitest';
import { loadLegacyCsvImport } from '../../test/legacyReference.ts';
import { parseTrendaCsv } from './parse.ts';

const TZ = { timeZone: 'Europe/Prague' };
const BOM = '﻿';
const HEADER = 'Date,Weight,Calories,Waist,Training';

/** One line exactly as Trenda's exportCSV writes it. */
const trendaLine = (r: { date: string; wt: number; cal: number | null; waist: number | null; training: boolean }): string =>
  `${r.date},${r.wt},${r.cal || ''},${r.waist || ''},${r.training ? 'Yes' : 'No'}`;

const csv = (...lines: string[]): string => [HEADER, ...lines].join('\n') + '\n';

describe('parseTrendaCsv: valid input', () => {
  it('maps a Trenda export to DayLogs with explicit quality and source', () => {
    const { rows, issues } = parseTrendaCsv(csv('2026-01-05,80.1,2500,85,Yes', '2026-01-06,79.6,,,No'), TZ);
    expect(issues).toEqual([]);
    expect(rows).toEqual([
      {
        date: '2026-01-05',
        timeZone: 'Europe/Prague',
        weightKg: { value: 80.1, quality: 'measured', source: 'csv-import' },
        waistCm: { value: 85, quality: 'measured', source: 'csv-import' },
        intakeKcal: { value: 2500, quality: 'estimated', source: 'csv-import' },
        isTrainingDay: true,
        schemaVersion: 1,
      },
      {
        date: '2026-01-06',
        timeZone: 'Europe/Prague',
        weightKg: { value: 79.6, quality: 'measured', source: 'csv-import' },
        intakeKcal: { value: null, source: 'missing' },
        isTrainingDay: false,
        schemaVersion: 1,
      },
    ]);
  });

  it('keeps a literal 0 kcal as a logged value', () => {
    const { rows } = parseTrendaCsv(csv('2026-01-05,80,0,,No'), TZ);
    expect(rows[0]?.intakeKcal).toEqual({ value: 0, quality: 'estimated', source: 'csv-import' });
  });

  it('accepts yes/no in any case and an empty or absent Training column', () => {
    const { rows, issues } = parseTrendaCsv(
      csv('2026-01-05,80,2000,,YES', '2026-01-06,80,2000,,no', '2026-01-07,80,2000,,', '2026-01-08,80'),
      TZ,
    );
    expect(issues).toEqual([]);
    expect(rows.map((r) => r.isTrainingDay)).toEqual([true, false, null, null]);
  });

  it('handles BOM, CRLF, blank lines and a header in any case', () => {
    const text = `${BOM}date,WEIGHT,calories,waist,training\r\n2026-01-05,80,2000,,Yes\r\n\r\n2026-01-06,80.2,2100,,No\r\n`;
    const { rows, issues } = parseTrendaCsv(text, TZ);
    expect(issues).toEqual([]);
    expect(rows.map((r) => r.date)).toEqual(['2026-01-05', '2026-01-06']);
  });

  it('reads Excel-style semicolons with decimal commas', () => {
    const { rows, issues, format } = parseTrendaCsv(
      'Date;Weight;Calories;Waist;Training\n2026-01-05;80,4;2100;85,5;Yes\n2026-01-06;80,1;;;No\n',
      TZ,
    );
    expect(format).toEqual({ delimiter: ';', decimalComma: true });
    expect(issues).toEqual([]);
    expect(rows[0]?.weightKg.value).toBe(80.4);
    expect(rows[0]?.waistCm?.value).toBe(85.5);
  });

  it('warns about extra columns but imports the rows', () => {
    const { rows, issues } = parseTrendaCsv('Date,Weight,Calories,Waist,Training,Notes\n2026-01-05,80,2000,,Yes,ok\n', TZ);
    expect(rows).toHaveLength(1);
    expect(issues).toEqual([{ line: 1, severity: 'warning', reason: 'extra columns ignored: Notes' }]);
  });
});

describe('parseTrendaCsv: problems are reported, never dropped silently', () => {
  it('rejects a file without the Trenda header', () => {
    const { rows, issues } = parseTrendaCsv('Day,Kg\n2026-01-05,80\n', TZ);
    expect(rows).toEqual([]);
    expect(issues[0]).toMatchObject({ line: 1, severity: 'error' });
  });

  it('reports each bad row with its line and column', () => {
    const { rows, issues } = parseTrendaCsv(
      csv(
        '2026-01-05,80,2000,,Yes', // line 2 ok
        '2026-02-30,80,2000,,Yes', // line 3 impossible date
        '2026-01-07,,2000,,Yes', // line 4 no weight
        '2026-01-08,80kg,2000,,Yes', // line 5 not a number
        '2026-01-09,800,2000,,Yes', // line 6 out of bounds
        '2026-01-10,80,lots,,Yes', // line 7 bad kcal
        '2026-01-11,80,2000,,Maybe', // line 8 bad training
        '05/01/2026,80,2000,,Yes', // line 9 non-ISO date
      ),
      TZ,
    );
    expect(rows.map((r) => r.date)).toEqual(['2026-01-05']);
    expect(issues.map((i) => [i.line, i.column, i.severity])).toEqual([
      [3, 'Date', 'error'],
      [4, 'Weight', 'error'],
      [5, 'Weight', 'error'],
      [6, 'Weight', 'error'],
      [7, 'Calories', 'error'],
      [8, 'Training', 'error'],
      [9, 'Date', 'error'],
    ]);
  });

  it('imports neither row of a duplicated date and reports both', () => {
    const { rows, issues } = parseTrendaCsv(
      csv('2026-01-05,80,2000,,Yes', '2026-01-06,80,2000,,No', '2026-01-05,81,2100,,Yes'),
      TZ,
    );
    expect(rows.map((r) => r.date)).toEqual(['2026-01-06']);
    expect(issues.map((i) => i.line)).toEqual([2, 4]);
    expect(issues[0]?.reason).toMatch(/appears on lines 2, 4/);
  });

  it('rejects an unknown time zone option', () => {
    expect(() => parseTrendaCsv(csv(), { timeZone: 'Nowhere/Land' })).toThrow();
  });
});

describe('parseTrendaCsv: differential test against Trenda importCSV', () => {
  const legacyImport = loadLegacyCsvImport();

  // Deterministic synthetic rows (mulberry32), written as Trenda's exportCSV does.
  const rnd = ((seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  })(42);
  const records = Array.from({ length: 200 }, (_, i) => {
    const d = new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10);
    return {
      date: d,
      wt: Math.round((70 + rnd() * 30) * 10) / 10,
      cal: rnd() < 0.15 ? null : Math.round(1500 + rnd() * 2000),
      waist: rnd() < 0.8 ? null : Math.round((75 + rnd() * 20) * 10) / 10,
      training: rnd() < 0.5,
    };
  });
  const text = csv(...records.map(trendaLine));

  it('agrees with Trenda on every row', () => {
    const expected = legacyImport(text);
    const { rows, issues } = parseTrendaCsv(text, TZ);
    expect(issues).toEqual([]);
    expect(rows).toHaveLength(expected.length);
    rows.forEach((row, i) => {
      const e = expected[i];
      expect(row.date).toBe(e?.date);
      expect(row.weightKg.value).toBe(e?.wt);
      expect(row.intakeKcal.value).toBe(e?.cal);
      expect(row.waistCm?.value ?? null).toBe(e?.waist);
      expect(row.isTrainingDay).toBe(e?.training);
    });
  });

  it('reports what Trenda silently dropped', () => {
    const first = records[0];
    if (!first) throw new Error('no records');
    const withBad = csv(trendaLine(first), '2026-01-09,,2000,,Yes');
    expect(legacyImport(withBad)).toHaveLength(1);
    const { rows, issues } = parseTrendaCsv(withBad, TZ);
    expect(rows).toHaveLength(1);
    expect(issues).toHaveLength(1);
  });
});

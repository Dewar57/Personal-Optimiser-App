import { describe, expect, it } from 'vitest';
import { parseTrendaCsv } from '../adapters/trenda-csv/parse.ts';
import { freshDb } from '../test/db.ts';
import { applyImport, planImport } from './importPlan.ts';
import { createDayLogRepo } from './repos/dayLogRepo.ts';
import type { DayLog } from './schema/dayLog.ts';

const TZ = { timeZone: 'Europe/Prague' };
const rowsOf = (...lines: string[]): DayLog[] =>
  parseTrendaCsv(['Date,Weight,Calories,Waist,Training', ...lines].join('\n'), TZ).rows;

const manual = (date: string, extra: Partial<DayLog> = {}): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: 80, quality: 'measured', source: 'manual' },
  intakeKcal: { value: 2000, quality: 'estimated', source: 'manual' },
  isTrainingDay: true,
  schemaVersion: 1,
  ...extra,
});

describe('planImport', () => {
  it('sorts rows into new, identical and conflicting', () => {
    const plan = planImport(
      [manual('2026-01-05'), manual('2026-01-06')],
      rowsOf('2026-01-05,80,2000,,Yes', '2026-01-06,80.4,2000,,No', '2026-01-07,79.9,1900,,No'),
    );
    expect(plan.add.map((r) => r.date)).toEqual(['2026-01-07']);
    expect(plan.identical).toEqual(['2026-01-05']);
    expect(plan.conflicts.map((c) => [c.date, c.diffs])).toEqual([
      [
        '2026-01-06',
        [
          { field: 'weightKg', existing: 80, incoming: 80.4 },
          { field: 'isTrainingDay', existing: true, incoming: false },
        ],
      ],
    ]);
  });

  it('treats empty CSV cells as no information, not as conflicts', () => {
    const existing = manual('2026-01-05', { waistCm: { value: 85, quality: 'measured', source: 'manual' } });
    const plan = planImport([existing], rowsOf('2026-01-05,80,,,'));
    expect(plan.identical).toEqual(['2026-01-05']);
  });

  it('merges conflicts without dropping fields the CSV does not carry', () => {
    const existing = manual('2026-01-05', { sleep: { onset: '23:00', wake: '07:00' } });
    const plan = planImport([existing], rowsOf('2026-01-05,81,2100,86,Yes'));
    const merged = plan.conflicts[0]?.merged;
    expect(merged?.sleep).toEqual({ onset: '23:00', wake: '07:00' });
    expect(merged?.weightKg).toEqual({ value: 81, quality: 'measured', source: 'csv-import' });
    expect(merged?.waistCm?.value).toBe(86);
    expect(merged?.timeZone).toBe('Europe/Prague');
  });
});

describe('applyImport', () => {
  const seed = async () => {
    const db = freshDb();
    const repo = createDayLogRepo(db);
    await repo.putMany([manual('2026-01-05'), manual('2026-01-06')]);
    return { db, repo };
  };
  const incoming = rowsOf('2026-01-05,80,2000,,Yes', '2026-01-06,81,2000,,Yes', '2026-01-07,79,1900,,No');

  it('keep-existing adds new rows only', async () => {
    const { db, repo } = await seed();
    const out = await applyImport(db, planImport(await repo.all(), incoming), 'keep-existing');
    expect(out).toEqual({ written: 1, removed: 0 });
    expect((await repo.get('2026-01-06'))?.weightKg.value).toBe(80);
    expect(await repo.count()).toBe(3);
  });

  it('overwrite-conflicts also writes merged conflicts', async () => {
    const { db, repo } = await seed();
    const out = await applyImport(db, planImport(await repo.all(), incoming), 'overwrite-conflicts');
    expect(out).toEqual({ written: 2, removed: 0 });
    expect((await repo.get('2026-01-06'))?.weightKg.value).toBe(81);
  });

  it('replace-all clears first, as Trenda did', async () => {
    const { db, repo } = await seed();
    const out = await applyImport(db, planImport(await repo.all(), rowsOf('2026-02-01,78,1800,,No')), 'replace-all');
    expect(out).toEqual({ written: 1, removed: 1 });
    expect((await repo.all()).map((d) => d.date)).toEqual(['2026-02-01']);
  });

  it('is idempotent: a second import of the same file changes nothing', async () => {
    const { db, repo } = await seed();
    await applyImport(db, planImport(await repo.all(), incoming), 'overwrite-conflicts');
    const snapshot = await repo.all();
    const second = planImport(snapshot, incoming);
    expect(second.add).toEqual([]);
    expect(second.conflicts).toEqual([]);
    expect(await applyImport(db, second, 'overwrite-conflicts')).toEqual({ written: 0, removed: 0 });
    expect(await repo.all()).toEqual(snapshot);
  });

  it('rolls back replace-all when a row is invalid', async () => {
    const { db, repo } = await seed();
    const bad = { ...manual('2026-03-01'), weightKg: { value: 999, quality: 'measured', source: 'manual' } } as DayLog;
    const plan = planImport(await repo.all(), [bad]);
    await expect(applyImport(db, plan, 'replace-all')).rejects.toThrow();
    expect(await repo.count()).toBe(2);
  });
});

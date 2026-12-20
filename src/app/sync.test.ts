import { describe, expect, it } from 'vitest';
import { createDayLogRepo } from '../storage/repos/dayLogRepo.ts';
import type { DayLog } from '../storage/schema/dayLog.ts';
import { freshDb } from '../test/db.ts';
import { watchLocalWrites } from './sync.ts';

const day = (date: string, kg: number): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: kg, quality: 'measured', source: 'manual' },
  intakeKcal: { value: null, source: 'missing' },
  isTrainingDay: false,
  schemaVersion: 1,
});

const settled = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('watchLocalWrites', () => {
  it('fires for local writes, not for a sync emptying the outbox', async () => {
    const db = freshDb();
    await createDayLogRepo(db).put(day('2026-12-18', 80));
    let calls = 0;
    const stop = watchLocalWrites(db, () => {
      calls += 1;
    });
    await settled();
    expect(calls).toBe(0); // what was queued before is no new write
    await createDayLogRepo(db).put(day('2026-12-19', 80));
    await settled();
    expect(calls).toBe(1);
    await createDayLogRepo(db).put(day('2026-12-19', 79));
    await settled();
    expect(calls).toBe(2);
    await db.outbox.clear();
    await settled();
    expect(calls).toBe(2);
    stop();
    await createDayLogRepo(db).put(day('2026-12-20', 79));
    await settled();
    expect(calls).toBe(2);
  });
});

import { describe, expect, it } from 'vitest';
import { freshDb } from '../../test/db.ts';
import { labelMilk, milkEntry, quickAdd } from '../../test/foodFixtures.ts';
import { ValidationError } from '../validation.ts';
import { createFoodDayRepo } from './foodDayRepo.ts';
import { createFoodEntryRepo } from './foodEntryRepo.ts';

describe('foodEntryRepo', () => {
  it('saves, replaces and deletes entries, and queues each for sync', async () => {
    const db = freshDb();
    await db.foods.put(labelMilk);
    const repo = createFoodEntryRepo(db);
    await repo.put(milkEntry);
    await repo.put({ ...quickAdd, date: '2026-12-19' });
    await repo.put({ ...milkEntry, time: '08:00' });
    expect((await repo.all()).map((e) => [e.id, e.time])).toEqual([
      [quickAdd.id, null],
      [milkEntry.id, '08:00'],
    ]);
    await repo.delete(quickAdd.id);
    expect(await repo.all()).toEqual([{ ...milkEntry, time: '08:00' }]);
    expect(await db.outbox.where('table').equals('foodEntries').count()).toBe(2);
    expect((await db.syncMeta.get(['foodEntries', quickAdd.id]))?.deleted).toBe(true);
  });

  it('rejects an invalid entry and one of an unknown food, writing nothing', async () => {
    const db = freshDb();
    const repo = createFoodEntryRepo(db);
    await expect(repo.put({ ...quickAdd, quality: 'measured' })).rejects.toThrow(ValidationError);
    await expect(repo.put(milkEntry)).rejects.toThrow(/unknown food milk-1/);
    expect(await repo.all()).toEqual([]);
    expect(await db.outbox.count()).toBe(0);
  });

  it('keeps an entry editable when its food is gone (Q16), but not moved to another missing food', async () => {
    const db = freshDb();
    await db.foodEntries.put(milkEntry); // as a backup import leaves it
    const repo = createFoodEntryRepo(db);
    await repo.put({ ...milkEntry, meal: 'snacks' });
    expect((await repo.all())[0]?.meal).toBe('snacks');
    await expect(repo.put({ ...milkEntry, foodId: 'gone' })).rejects.toThrow(/unknown food gone/);
  });
});

describe('foodDayRepo', () => {
  it('marks, re-marks and clears a day', async () => {
    const db = freshDb();
    const repo = createFoodDayRepo(db);
    await repo.setStatus('2026-12-19', 'incomplete');
    await repo.setStatus('2026-12-19', 'complete');
    expect(await repo.all()).toEqual([{ date: '2026-12-19', status: 'complete', schemaVersion: 1 }]);
    await repo.setStatus('2026-12-19', null);
    expect(await repo.all()).toEqual([]);
    expect((await db.syncMeta.get(['foodDays', '2026-12-19']))?.deleted).toBe(true);
    await expect(repo.setStatus('2026-02-30', 'complete')).rejects.toThrow(ValidationError);
  });
});

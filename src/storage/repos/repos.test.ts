import { describe, expect, it } from 'vitest';
import { freshDb } from '../../test/db.ts';
import type { DayLog } from '../schema/dayLog.ts';
import { DEFAULT_FOOD_SETTINGS } from '../schema/food.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../schema/settings.ts';
import { ValidationError } from '../validation.ts';
import { createDayLogRepo } from './dayLogRepo.ts';
import { createSettingsRepo } from './settingsRepo.ts';

const day = (date: string, weightKg = 80): DayLog => ({
  date,
  timeZone: 'Europe/Prague',
  weightKg: { value: weightKg, quality: 'measured', source: 'manual' },
  intakeKcal: { value: 2100, quality: 'estimated', source: 'manual' },
  isTrainingDay: false,
  schemaVersion: 1,
});

describe('dayLogRepo', () => {
  it('stores, replaces by date and lists ascending', async () => {
    const repo = createDayLogRepo(freshDb());
    await repo.put(day('2026-01-07'));
    await repo.put(day('2026-01-05'));
    await repo.put(day('2026-01-07', 79.5));
    expect(await repo.count()).toBe(2);
    expect((await repo.all()).map((d) => d.date)).toEqual(['2026-01-05', '2026-01-07']);
    expect((await repo.get('2026-01-07'))?.weightKg.value).toBe(79.5);
  });

  it('returns an inclusive date range', async () => {
    const repo = createDayLogRepo(freshDb());
    await repo.putMany(['2026-01-04', '2026-01-05', '2026-01-06', '2026-01-07'].map((d) => day(d)));
    expect((await repo.range('2026-01-05', '2026-01-06')).map((d) => d.date)).toEqual(['2026-01-05', '2026-01-06']);
  });

  it('rejects an invalid log and writes nothing', async () => {
    const repo = createDayLogRepo(freshDb());
    await expect(repo.put(day('2026-01-05', 900))).rejects.toThrow(ValidationError);
    await expect(repo.put(day('2026-01-05', 900))).rejects.toThrow(/weightKg\.value/);
    expect(await repo.count()).toBe(0);
  });

  it('putMany is all or nothing', async () => {
    const repo = createDayLogRepo(freshDb());
    await expect(repo.putMany([day('2026-01-05'), day('2026-02-30')])).rejects.toThrow(ValidationError);
    expect(await repo.count()).toBe(0);
  });

  it('deletes by date', async () => {
    const repo = createDayLogRepo(freshDb());
    await repo.put(day('2026-01-05'));
    await repo.delete('2026-01-05');
    expect(await repo.get('2026-01-05')).toBeUndefined();
  });
});

describe('settingsRepo', () => {
  it('returns defaults until settings are saved', async () => {
    const repo = createSettingsRepo(freshDb());
    expect(await repo.getEnergy()).toEqual(DEFAULT_ENERGY_SETTINGS);
    await repo.saveEnergy({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: 300 });
    expect((await repo.getEnergy()).goalOffsetKcal).toBe(300);
  });

  it('does not hand out the shared defaults object', async () => {
    const repo = createSettingsRepo(freshDb());
    const s = await repo.getEnergy();
    s.goalOffsetKcal = 0;
    expect(DEFAULT_ENERGY_SETTINGS.goalOffsetKcal).toBe(-550);
  });

  it('rejects invalid settings', async () => {
    const repo = createSettingsRepo(freshDb());
    await expect(repo.saveEnergy({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: 5000 })).rejects.toThrow(ValidationError);
  });
});

describe('settingsRepo: food (M3d)', () => {
  it('returns the defaults until saved, then the saved settings', async () => {
    const repo = createSettingsRepo(freshDb());
    expect(await repo.getFood()).toEqual(DEFAULT_FOOD_SETTINGS);
    const meals = DEFAULT_FOOD_SETTINGS.meals.map((m) => (m.id === 'snacks' ? { ...m, name: 'Svačiny' } : m));
    await repo.saveFood({ ...DEFAULT_FOOD_SETTINGS, meals, defaultMealId: 'lunch' });
    const stored = await repo.getFood();
    expect(stored.defaultMealId).toBe('lunch');
    expect(stored.meals.map((m) => m.name)).toEqual(['Breakfast', 'Lunch', 'Dinner', 'Svačiny']);
  });

  it('does not hand out the shared defaults object', async () => {
    const repo = createSettingsRepo(freshDb());
    (await repo.getFood()).meals.pop();
    expect(DEFAULT_FOOD_SETTINGS.meals).toHaveLength(4);
  });

  it('rejects invalid food settings and keeps the stored ones', async () => {
    const repo = createSettingsRepo(freshDb());
    await expect(repo.saveFood({ ...DEFAULT_FOOD_SETTINGS, defaultMealId: 'brunch' })).rejects.toThrow(ValidationError);
    expect(await repo.getFood()).toEqual(DEFAULT_FOOD_SETTINGS);
  });
});

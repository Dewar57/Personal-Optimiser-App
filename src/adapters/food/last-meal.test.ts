import { describe, expect, it } from 'vitest';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { fdcOats, labelMilk, milkEntry, quickAdd } from '../../test/foodFixtures.ts';
import { lastMealBefore } from './last-meal.ts';

const on = (date: string, over: Partial<FoodEntry> = {}): FoodEntry => ({ ...milkEntry, id: `${date}-${over.id ?? 'milk'}`, date, ...over });
const last = (entries: FoodEntry[], date = '2026-12-21', foods = [labelMilk]) => lastMealBefore({ foods, entries, meal: 'breakfast', date });

describe('the last such meal (design step 2, §3)', () => {
  it('is the latest day before the picked one with food in this meal, also over a gap', () => {
    const entries = [
      on('2026-12-10'),
      on('2026-12-14'),
      { ...quickAdd, id: 'quick', date: '2026-12-14', meal: 'breakfast' },
      on('2026-12-14', { id: 'other', meal: 'lunch' }),
      on('2026-12-20', { id: 'later', meal: 'lunch' }),
      on('2026-12-21'),
      on('2026-12-22'),
    ];
    expect(last(entries)).toMatchObject({ date: '2026-12-14', entries: [entries[1], entries[2]], kcal: { value: 367.5, quality: 'assumed' } });
    expect(last(entries, '2026-12-14')?.date).toBe('2026-12-10');
    expect(last(entries, '2026-12-10')).toBeNull();
    expect(last([])).toBeNull();
  });

  it('has the kcal that the copy logs: those of the food now, else as logged (Q55, Q65)', () => {
    const dearer = { ...labelMilk, nutrients: { ...labelMilk.nutrients, kcal: 60 }, revision: 3 };
    expect(last([milkEntry], undefined, [dearer])).toMatchObject({ entries: [milkEntry], kcal: { value: 150, quality: 'estimated' } });
    expect(last([milkEntry], undefined, [])?.kcal).toMatchObject({ value: 117.5 });
    expect(last([milkEntry], undefined, [{ ...fdcOats, id: labelMilk.id }])?.kcal).toMatchObject({ value: 117.5 });
  });
});

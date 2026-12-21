import { describe, expect, it } from 'vitest';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { fdcOats, labelMilk, milkEntry, porridge, quickAdd } from '../../test/foodFixtures.ts';
import { buildAddLists, MAX_RECENT_FOODS } from './add-lists.ts';

const TODAY = '2026-12-21';
const food = (id: string, over: Partial<Food> = {}): Food => ({ ...fdcOats, id, name: id, ...over });
const entry = (foodId: string, meal: string, date: string, time: string | null = '12:00'): FoodEntry => ({
  ...milkEntry,
  id: `${foodId}-${meal}-${date}`,
  foodId,
  meal,
  date,
  time,
});
const lists = (foods: Food[], entries: FoodEntry[], meal = 'lunch') => buildAddLists({ foods, entries, meal, today: TODAY });
const recentIds = (...args: Parameters<typeof lists>) => lists(...args).recent.map((f) => f.id);

describe('recent foods (Q41)', () => {
  it('lists foods of this meal first, last logged first, then those of other meals, each once', () => {
    const foods = ['a', 'b', 'c', 'd', 'never'].map((id) => food(id));
    const entries = [
      entry('a', 'lunch', '2026-12-01'),
      entry('b', 'lunch', '2026-12-10'),
      entry('c', 'breakfast', '2026-12-19'),
      entry('d', 'breakfast', '2026-12-20'),
      // Logged later in another meal: still ranked by its last lunch.
      entry('a', 'breakfast', '2026-12-21'),
      quickAdd,
    ];
    expect(recentIds(foods, entries)).toEqual(['b', 'a', 'd', 'c']);
    expect(recentIds(foods, entries, 'breakfast')).toEqual(['a', 'd', 'c', 'b']);
  });

  it('leaves out archived and missing foods before counting to the limit', () => {
    const foods = Array.from({ length: 12 }, (_, i) => food(`f${String(i)}`, { archived: i === 0 }));
    const entries = [entry('gone', 'lunch', TODAY), ...foods.map((f) => entry(f.id, 'lunch', '2026-12-20'))];
    const recent = recentIds(foods, entries);
    expect(recent).toHaveLength(MAX_RECENT_FOODS);
    expect(recent).not.toContain('f0');
    expect(recent).not.toContain('gone');
  });
});

describe('favourites and recipes', () => {
  it('are sorted by Czech name, without archived foods', () => {
    const foods = [
      food('z', { name: 'Zelí', favourite: true }),
      food('c', { name: 'Čočka', favourite: true }),
      food('d', { name: 'Cuketa', favourite: true }),
      food('x', { name: 'Avokádo', favourite: true, archived: true }),
      labelMilk,
      porridge,
      { ...porridge, id: 'old-recipe', archived: true },
    ];
    const { recent, favourites, recipes } = lists(foods, []);
    expect(recent).toEqual([]);
    expect(favourites.map((f) => f.name)).toEqual(['Cuketa', 'Čočka', 'Mléko polotučné', 'Zelí']);
    expect(recipes).toEqual([porridge]);
  });
});

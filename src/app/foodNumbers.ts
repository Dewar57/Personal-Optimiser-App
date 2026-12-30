import { useSyncExternalStore } from 'react';

/** Kept on each device, not in the database (design step 2, §8). */
export const FOOD_NUMBERS_KEY = 'poe.foodNumbers';

/** What the numbers of the Food day say today: what was eaten, or what is left up to the targets. */
export type FoodNumbers = 'eaten' | 'left';

let numbers: FoodNumbers = 'eaten';
const listeners = new Set<() => void>();

function currentNumbers(): FoodNumbers {
  try {
    numbers = localStorage.getItem(FOOD_NUMBERS_KEY) === 'left' ? 'left' : 'eaten';
  } catch {
    // Storage is blocked: what was chosen since the start stays.
  }
  return numbers;
}

/** Shows the other numbers at once and keeps the choice on this device. */
export function changeFoodNumbers(next: FoodNumbers): void {
  numbers = next;
  try {
    localStorage.setItem(FOOD_NUMBERS_KEY, next);
  } catch {
    // Storage is blocked: the choice stays until the app is closed.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab of the app changed it.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export const useFoodNumbers = (): FoodNumbers => useSyncExternalStore(subscribe, currentNumbers);

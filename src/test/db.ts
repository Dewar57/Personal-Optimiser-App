import { PoeDb } from '../storage/db.ts';

let counter = 0;

/** A fresh, uniquely named database per test. */
export function freshDb(): PoeDb {
  counter += 1;
  return new PoeDb(`poe-test-${counter}-${Math.random().toString(36).slice(2)}`);
}

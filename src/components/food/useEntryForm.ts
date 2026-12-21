import { useState, type SyntheticEvent } from 'react';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodEntryRepo } from '../../storage/repos/foodEntryRepo.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';

export type EntryResult = { ok: true; entry: FoodEntry } | { ok: false; errors: string[] };

interface Options<Form> {
  db: PoeDb;
  /** The entry's id, new or already logged. */
  id: string;
  initial: Form;
  /** The entry the form makes, or why it cannot be saved. */
  build: (form: Form) => EntryResult;
  /** After saving or deleting. */
  onDone: () => void;
}

export interface EntryForm<Form> {
  form: Form;
  change: (next: Form) => void;
  errors: readonly string[];
  save: (event: SyntheticEvent) => void;
  remove: () => void;
}

/** State, save and delete of one food entry's form: the amount picker and the quick add. */
export function useEntryForm<Form>({ db, id, initial, build, onDone }: Options<Form>): EntryForm<Form> {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<string[]>([]);

  async function write(action: () => Promise<void>) {
    try {
      await action();
    } catch (error) {
      setErrors([error instanceof Error ? error.message : String(error)]);
      return;
    }
    onDone();
  }

  return {
    form,
    change: (next) => {
      setForm(next);
      setErrors([]);
    },
    errors,
    save: (event) => {
      event.preventDefault();
      const result = build(form);
      if (result.ok) void write(() => createFoodEntryRepo(db).put(result.entry));
      else setErrors(result.errors);
    },
    remove: () => {
      void write(() => createFoodEntryRepo(db).delete(id));
    },
  };
}

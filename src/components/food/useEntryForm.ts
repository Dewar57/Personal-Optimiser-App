import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { offerUndo, offerUndoOfLog } from '../../app/undo.ts';
import { useAskBeforeOverwriting, type OverwriteQuestion } from '../../hooks/useAskBeforeOverwriting.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodEntryRepo } from '../../storage/repos/foodEntryRepo.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { amountText, LOGGED_TICK_MS } from './format.ts';

export type EntryResult = { ok: true; entry: FoodEntry } | { ok: false; errors: string[] };

interface Options<Form> {
  db: PoeDb;
  /** The entry's id, new or already logged. */
  id: string;
  /** The logged entry as the form was opened; null for a new one. */
  logged: FoodEntry | null;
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
  /** For `ChangedDialog`: the entry changed while the form was open (`y-1`). */
  question: OverwriteQuestion | null;
  save: (event: SyntheticEvent) => void;
  /**
   * Logs a new entry once, however often it is tapped, with Undo like `+` on Add food (design step 2, Q18).
   * `goOn` leaves the page after a short tick: the second tap of a double tap must not land on the next page.
   */
  log: (goOn: (entry: FoodEntry) => void) => Promise<void>;
  /** The new entry is logged, and the page is about to go. */
  isLogged: boolean;
  remove: () => void;
}

/** State, save and delete of one food entry's form: the amount picker and the quick add. */
export function useEntryForm<Form>({ db, id, logged, initial, build, onDone }: Options<Form>): EntryForm<Form> {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const [isLogged, setIsLogged] = useState(false);
  const isLogging = useRef(false);
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const onError = (error: unknown) => {
    setErrors([error instanceof Error ? error.message : String(error)]);
  };
  const { save, question } = useAskBeforeOverwriting<FoodEntry, FoodEntry>({
    write: (entry, edit) => createFoodEntryRepo(db).put(entry, edit),
    onSaved: onDone,
    onTakeOther: onDone,
    onError,
  });

  return {
    form,
    change: (next) => {
      setForm(next);
      setErrors([]);
    },
    errors,
    question,
    save: (event) => {
      event.preventDefault();
      const result = build(form);
      if (result.ok) void save(result.entry, logged);
      else setErrors(result.errors);
    },
    log: async (goOn) => {
      if (isLogging.current) return;
      const result = build(form);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      const { entry } = result;
      isLogging.current = true;
      const tick = new Promise((resolve) => setTimeout(resolve, LOGGED_TICK_MS));
      try {
        offerUndoOfLog([entry.name, amountText(entry)].filter((part) => part !== null).join(', '), await createFoodEntryRepo(db).log(entry));
      } catch (error) {
        isLogging.current = false;
        onError(error);
        return;
      }
      setIsLogged(true);
      await tick;
      // Left meanwhile by another way: the page there stays.
      if (isOpen.current) goOn(entry);
    },
    isLogged,
    remove: () => {
      createFoodEntryRepo(db)
        .delete(id)
        .then((deleted) => {
          if (deleted !== null) offerUndo(deleted.record.name, deleted);
          onDone();
        }, onError);
    },
  };
}

import { useSyncExternalStore } from 'react';
import type { Deleted } from '../storage/undo.ts';
import { ValidationError } from '../storage/validation.ts';

// The one line that says what was deleted and takes it back (design step 1, §6).
// It lives outside the screens, so it stays when the page changes.

/** How long a line stays, ms. */
export const UNDO_MS = 8000;

export interface UndoLineState {
  text: string;
  /** Null once it was tapped, or when there is nothing to take back. */
  undo: (() => void) | null;
}

let line: UndoLineState | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function show(next: UndoLineState | null): void {
  line = next;
  clearTimeout(timer);
  if (next !== null) {
    timer = setTimeout(() => {
      show(null);
    }, UNDO_MS);
  }
  for (const listener of listeners) listener();
}

const reasonOf = (error: unknown): string =>
  error instanceof ValidationError ? error.issues.map((i) => i.message).join('; ') : String(error);

/**
 * Shows "Deleted: Banana" with Undo; a new delete replaces the line. `deleted`
 * comes from the repository. Null, as after a double tap, changes nothing.
 */
export function offerUndo(what: string, deleted: Deleted | null): void {
  if (deleted === null) return;
  const text = `${deleted.how === 'archived' ? 'Archived, still in use' : 'Deleted'}: ${what}`;
  const undo = async () => {
    const waiting: UndoLineState = { text, undo: null };
    show(waiting);
    let result: string;
    // The reason first: a long name is cut at its end.
    try {
      result = (await deleted.undo()) === 'restored' ? 'Back again' : 'It exists again, so nothing was changed';
    } catch (error) {
      result = `Not undone, ${reasonOf(error)}`;
    }
    // Another delete may have taken the line meanwhile.
    if (line === waiting) show({ text: `${result}: ${what}`, undo: null });
  };
  show({ text, undo: () => void undo() });
}

/** Takes the line away. For tests: one must not see the line of another. */
export function clearUndoLine(): void {
  show(null);
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export const useUndoLine = (): UndoLineState | null => useSyncExternalStore(subscribe, () => line);

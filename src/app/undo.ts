import { useSyncExternalStore } from 'react';
import type { Deleted, Logged, LoggedTogether, UnlogResult } from '../storage/undo.ts';
import { ValidationError } from '../storage/validation.ts';

// The one line that says what was deleted, or logged with one tap, and takes it back (design step 1, §6; step 2, §3).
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

/** Shows "<done>: <what>" with Undo. `takeBack` gives the words for what came of it. */
function offer(done: string, what: string, takeBack: () => Promise<string>): void {
  const text = `${done}: ${what}`;
  const undo = async () => {
    const waiting: UndoLineState = { text, undo: null };
    show(waiting);
    let result: string;
    // The reason first: a long name is cut at its end.
    try {
      result = await takeBack();
    } catch (error) {
      result = `Not undone, ${reasonOf(error)}`;
    }
    // Another delete or log may have taken the line meanwhile.
    if (line === waiting) show({ text: `${result}: ${what}`, undo: null });
  };
  show({ text, undo: () => void undo() });
}

/**
 * Shows "Deleted: Banana" with Undo; a new delete replaces the line. `deleted`
 * comes from the repository. Null, as after a double tap, changes nothing.
 */
export function offerUndo(what: string, deleted: Deleted | null): void {
  if (deleted === null) return;
  offer(deleted.how === 'archived' ? 'Archived, still in use' : 'Deleted', what, async () =>
    (await deleted.undo()) === 'restored' ? 'Back again' : 'It exists again, so nothing was changed',
  );
}

const UNLOGGED: Readonly<Record<UnlogResult, string>> = {
  removed: 'Removed again',
  changed: 'It was changed meanwhile, so it stays',
  gone: 'It is deleted already',
};

/** Shows "Logged: Banana, 120 g" with Undo; the entry before it stays logged. */
export function offerUndoOfLog(what: string, logged: Logged): void {
  offer('Logged', what, async () => UNLOGGED[await logged.undo()]);
}

/** What came of taking back several entries. One that was deleted meanwhile is where Undo wanted it, so only the changed ones are named. */
function unloggedText(results: readonly UnlogResult[]): string {
  const [only] = results;
  if (only !== undefined && results.length === 1) return UNLOGGED[only];
  const changed = results.filter((r) => r === 'changed').length;
  if (changed === 0) return results.includes('removed') ? UNLOGGED.removed : 'They are deleted already';
  if (changed === results.length) return 'They were changed meanwhile, so they stay';
  return `Removed again, but ${String(changed)} ${changed === 1 ? 'was changed meanwhile and stays' : 'were changed meanwhile and stay'}`;
}

/** Shows "Logged: Breakfast, 4 foods" with one Undo for all of them (design step 2, §3). */
export function offerUndoOfCopy(what: string, copied: LoggedTogether): void {
  offer('Logged', what, async () => unloggedText(await copied.undo()));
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

// A form holds a copy of its record, and sync (or a second tab) can change the
// record while the form is open. Saving then would drop the other version
// without a word, so a form passes the version it was opened with, and the
// repository refuses when another one is stored now (roadmap `y-1`, D28). The
// form asks; "Save mine" keeps the other version in the conflict list.
import type { PoeDb } from './db.ts';
import type { SyncedTable } from './schema/sync.ts';
import { sameRecord } from './sync/records.ts';
import { ValidationError } from './validation.ts';

/** What an edit was made on. Writes that come from no form leave it out. */
export interface EditBase<T extends object> {
  /** The version the owner has seen: as opened, or the other one once the form has asked. Null: there was none. */
  basedOn: T | null;
  /** "Save mine": `basedOn` is the other version, and goes to the conflict list. */
  keepOther?: boolean;
}

/** The record is no longer the one the edit was based on; nothing was written. */
export class ChangedMeanwhileError extends ValidationError {
  /** The version that was to be saved. */
  readonly mine: object;
  /** The version stored now; null when it was deleted. */
  readonly other: object | null;

  constructor(what: string, message: string, mine: object, other: object | null) {
    super(what, [{ path: '', message }]);
    this.name = 'ChangedMeanwhileError';
    this.mine = mine;
    this.other = other;
  }
}

/** Puts the version that `mine` replaces in the conflict list; null: deleted. Needs `syncConflicts` in the transaction. */
export async function keepReplaced(db: PoeDb, table: SyncedTable, key: string, mine: object | null, other: object | null): Promise<void> {
  await db.syncConflicts.add({
    id: crypto.randomUUID(),
    table,
    key,
    local: mine,
    remote: other,
    kept: 'local',
    reason: 'concurrentEdit',
    detectedAt: db.nowMs(),
    resolvedAt: null,
  });
}

/**
 * Checks an edit against the version stored now, inside the transaction that
 * writes it (with `syncConflicts`). Throws when the owner has not seen that
 * version; saving what is stored already (a double tap) is fine.
 */
export async function checkEdit<T extends object>(
  db: PoeDb,
  table: SyncedTable,
  key: string,
  { mine, stored, edit }: { mine: T; stored: T | undefined; edit: EditBase<T> | undefined },
): Promise<void> {
  if (edit === undefined || sameRecord(stored, mine)) return;
  if (!sameRecord(stored, edit.basedOn)) {
    const happened = stored === undefined ? 'deleted' : 'changed';
    throw new ChangedMeanwhileError(`${table} ${key}`, `it was ${happened} while you were editing it`, mine, stored ?? null);
  }
  if (edit.keepOther === true) await keepReplaced(db, table, key, mine, stored ?? null);
}

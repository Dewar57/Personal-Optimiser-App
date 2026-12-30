// Every delete can be taken back for a few seconds (design step 1, §6), so a
// repository gives back what it deleted together with the way to write it back.
// Both the delete and the Undo are edits like any other: the capture
// middleware queues them for sync (D28). A record logged with one tap (Add food,
// design step 2 §3) can be taken back in the same way.
import type { Table } from 'dexie';
import type { PoeDb } from './db.ts';
import type { SyncedTable } from './schema/sync.ts';
import { sameRecord, syncedTable } from './sync/records.ts';

/** `exists`: there is a record again (a sync, another tab), and nothing was written. */
export type UndoResult = 'restored' | 'exists';

export interface Deleted<T extends object = object> {
  /** The record as it was stored, which can be newer than the one on the screen. */
  record: T;
  /** `archived`: it is still used, so it only left the library. */
  how: 'deleted' | 'archived';
  undo: () => Promise<UndoResult>;
}

/** `changed`: it is no longer as it was logged, so it stays. `gone`: it was deleted already. Nothing is written for either. */
export type UnlogResult = 'removed' | 'changed' | 'gone';

export interface Logged {
  undo: () => Promise<UnlogResult>;
}

/** Takes back a new record, unless a form, another tab or a sync changed it since. */
export function undoOfLogged(db: PoeDb, table: SyncedTable, key: string, logged: object): Logged {
  const store = syncedTable(db, table);
  return {
    undo: () =>
      db.transaction('rw', store, async (): Promise<UnlogResult> => {
        const stored = await store.get(key);
        if (stored === undefined) return 'gone';
        if (!sameRecord(stored, logged)) return 'changed';
        await store.delete(key);
        return 'removed';
      }),
  };
}

/** Records logged together with one tap, such as a copied meal: what came of each when they were taken back. */
export interface LoggedTogether {
  undo: () => Promise<UnlogResult[]>;
}

/** Takes back every record that is still as it was logged, in one step; a changed one stays, the others go (design step 2, Q10). */
export function undoOfAllLogged(db: PoeDb, table: SyncedTable, records: readonly { id: string }[]): LoggedTogether {
  const all = records.map((r) => undoOfLogged(db, table, r.id, r));
  return {
    undo: () =>
      db.transaction('rw', syncedTable(db, table), async () => {
        const results: UnlogResult[] = [];
        for (const one of all) results.push(await one.undo());
        return results;
      }),
  };
}

interface PutBack<T> {
  /** Writes the record through its repository, so it is checked like any other save. */
  putBack: (record: T) => Promise<unknown>;
  /** The other tables that `putBack` uses. */
  uses: readonly Table[];
}

/** Deletes a record and says how to take that back; null when there was none. */
export function deleteWithUndo<T extends object>(db: PoeDb, table: SyncedTable, key: string, { putBack, uses }: PutBack<T>): Promise<Deleted<T> | null> {
  const store = syncedTable(db, table);
  return db.transaction('rw', store, async () => {
    const record = (await store.get(key)) as T | undefined;
    if (record === undefined) return null;
    await store.delete(key);
    const undo = () =>
      db.transaction('rw', [store, ...uses], async (): Promise<UndoResult> => {
        if ((await store.get(key)) !== undefined) return 'exists';
        await putBack(record);
        return 'restored';
      });
    return { record, how: 'deleted', undo };
  });
}

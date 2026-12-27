import { ChangedMeanwhileError, checkEdit, keepReplaced, type EditBase } from '../changedMeanwhile.ts';
import { dayValues, hasValue, isEmptyDay, keysOf, newDay, sameValue, withValues, type DayPatch } from '../dayValues.ts';
import type { PoeDb } from '../db.ts';
import { DayLogSchema, type DayLog } from '../schema/dayLog.ts';
import { deleteWithUndo, type Deleted, type UndoResult } from '../undo.ts';
import { parseOrThrow } from '../validation.ts';

export interface DayLogRepo {
  get(date: string): Promise<DayLog | undefined>;
  /** All logs, ascending by date. */
  all(): Promise<DayLog[]>;
  /** Logs with from ≤ date ≤ to, ascending. */
  range(from: string, to: string): Promise<DayLog[]>;
  count(): Promise<number>;
  /** Validates, then inserts or replaces the log for its date. With `edit`, fails when the record is no longer the one edited (`ChangedMeanwhileError`). */
  put(log: DayLog, edit?: EditBase<DayLog>): Promise<void>;
  /** Validates every log first; writes all or nothing. */
  putMany(logs: readonly DayLog[]): Promise<void>;
  /**
   * Writes only the values in `patch` into the day (design step 1, §7). All
   * else stays as it is stored now, whoever wrote it. With `edit`, fails when
   * one of these values is no longer the one edited (`ChangedMeanwhileError`).
   * A day on which nothing is left is deleted. `timeZone` is for a new day.
   * Returns how to take back the values that went; null when none did.
   */
  saveValues(date: string, patch: DayPatch, options: { timeZone: string; edit?: EditBase<DayLog> | undefined }): Promise<Deleted<DayLog> | null>;
  /** Deletes the whole day; null when there is none. */
  delete(date: string): Promise<Deleted<DayLog> | null>;
}

export function createDayLogRepo(db: PoeDb): DayLogRepo {
  const validate = (log: unknown): DayLog =>
    parseOrThrow(DayLogSchema, log, `Day log ${typeof log === 'object' && log && 'date' in log ? String(log.date) : ''}`.trim());

  /** Writes the day, or deletes it when nothing is left on it. */
  const store = async (log: DayLog): Promise<void> => {
    if (isEmptyDay(log)) await db.dayLogs.delete(log.date);
    else await db.dayLogs.put(log);
  };

  const repo: DayLogRepo = {
    get: (date) => db.dayLogs.get(date),
    all: () => db.dayLogs.orderBy('date').toArray(),
    range: (from, to) => db.dayLogs.where('date').between(from, to, true, true).toArray(),
    count: () => db.dayLogs.count(),
    put: async (log, edit) => {
      const valid = validate(log);
      await db.transaction('rw', db.dayLogs, db.syncConflicts, async () => {
        await checkEdit(db, 'dayLogs', valid.date, { mine: valid, stored: await db.dayLogs.get(valid.date), edit });
        await db.dayLogs.put(valid);
      });
    },
    putMany: async (logs) => {
      const valid = logs.map(validate);
      await db.transaction('rw', db.dayLogs, async () => {
        await db.dayLogs.bulkPut(valid);
      });
    },
    saveValues: (date, patch, { timeZone, edit }) =>
      db.transaction('rw', db.dayLogs, db.syncConflicts, async () => {
        const stored = await db.dayLogs.get(date);
        const now = dayValues(stored);
        // What is stored already is no change: a double tap, or the same value from another device.
        const changed = keysOf(patch).filter((key) => !sameValue(key, patch, now));
        if (changed.length === 0) return null;
        const day = stored ?? newDay(date, timeZone);
        const mine = validate(withValues(day, patch));
        if (edit !== undefined) {
          const seen = dayValues(edit.basedOn);
          if (changed.some((key) => !sameValue(key, seen, now))) {
            const happened = stored === undefined ? 'deleted' : 'changed';
            throw new ChangedMeanwhileError(`dayLogs ${date}`, `it was ${happened} while you were editing it`, mine, stored ?? null);
          }
          if (edit.keepOther === true) await keepReplaced(db, 'dayLogs', date, isEmptyDay(mine) ? null : mine, stored ?? null);
        }
        await store(mine);

        const gone = changed.filter((key) => !hasValue(key, patch));
        if (stored === undefined || gone.length === 0) return null;
        const undo = () =>
          db.transaction('rw', db.dayLogs, async (): Promise<UndoResult> => {
            const present = await db.dayLogs.get(date);
            const values = dayValues(present);
            if (gone.some((key) => hasValue(key, values))) return 'exists';
            const before = Object.fromEntries(gone.map((key) => [key, now[key]])) as DayPatch;
            await store(validate(withValues(present ?? newDay(date, stored.timeZone), before)));
            return 'restored';
          });
        return { record: stored, how: 'deleted', undo };
      }),
    delete: (date) => deleteWithUndo<DayLog>(db, 'dayLogs', date, { putBack: (record) => repo.put(record), uses: [db.syncConflicts] }),
  };
  return repo;
}

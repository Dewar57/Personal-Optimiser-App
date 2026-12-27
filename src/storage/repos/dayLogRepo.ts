import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { DayLogSchema, type DayLog } from '../schema/dayLog.ts';
import { deleteWithUndo, type Deleted } from '../undo.ts';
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
  /** Deletes the whole day; null when there is none. */
  delete(date: string): Promise<Deleted<DayLog> | null>;
}

export function createDayLogRepo(db: PoeDb): DayLogRepo {
  const validate = (log: unknown): DayLog =>
    parseOrThrow(DayLogSchema, log, `Day log ${typeof log === 'object' && log && 'date' in log ? String(log.date) : ''}`.trim());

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
    delete: (date) => deleteWithUndo<DayLog>(db, 'dayLogs', date, { putBack: (record) => repo.put(record), uses: [db.syncConflicts] }),
  };
  return repo;
}

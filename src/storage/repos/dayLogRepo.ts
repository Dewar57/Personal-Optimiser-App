import type { PoeDb } from '../db.ts';
import { DayLogSchema, type DayLog } from '../schema/dayLog.ts';
import { parseOrThrow } from '../validation.ts';

export interface DayLogRepo {
  get(date: string): Promise<DayLog | undefined>;
  /** All logs, ascending by date. */
  all(): Promise<DayLog[]>;
  /** Logs with from ≤ date ≤ to, ascending. */
  range(from: string, to: string): Promise<DayLog[]>;
  count(): Promise<number>;
  /** Validates, then inserts or replaces the log for its date. */
  put(log: DayLog): Promise<void>;
  /** Validates every log first; writes all or nothing. */
  putMany(logs: readonly DayLog[]): Promise<void>;
  delete(date: string): Promise<void>;
}

export function createDayLogRepo(db: PoeDb): DayLogRepo {
  const validate = (log: unknown): DayLog =>
    parseOrThrow(DayLogSchema, log, `Day log ${typeof log === 'object' && log && 'date' in log ? String(log.date) : ''}`.trim());

  return {
    get: (date) => db.dayLogs.get(date),
    all: () => db.dayLogs.orderBy('date').toArray(),
    range: (from, to) => db.dayLogs.where('date').between(from, to, true, true).toArray(),
    count: () => db.dayLogs.count(),
    put: async (log) => {
      await db.dayLogs.put(validate(log));
    },
    putMany: async (logs) => {
      const valid = logs.map(validate);
      await db.transaction('rw', db.dayLogs, async () => {
        await db.dayLogs.bulkPut(valid);
      });
    },
    delete: (date) => db.dayLogs.delete(date),
  };
}

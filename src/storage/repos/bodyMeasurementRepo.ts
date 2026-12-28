import { ChangedMeanwhileError, checkEdit, keepReplaced, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { BodyMeasurementSchema, type BodyMeasurement } from '../schema/body.ts';
import { sameRecord } from '../sync/records.ts';
import { deleteWithUndo, type Deleted } from '../undo.ts';
import { parseOrThrow } from '../validation.ts';

export interface BodyMeasurementRepo {
  get(date: string): Promise<BodyMeasurement | undefined>;
  /** All measuring days, ascending by date. */
  all(): Promise<BodyMeasurement[]>;
  /** The measuring days with from ≤ date ≤ to, ascending. */
  dates(from: string, to: string): Promise<string[]>;
  /** Validates, then inserts or replaces the record of its day. With `edit`, fails when it is no longer the one edited (`ChangedMeanwhileError`). */
  put(measurement: BodyMeasurement, edit?: EditBase<BodyMeasurement>): Promise<void>;
  /** Null when the day has none. With `edit`, fails like `put`: the form was emptied and saved. */
  delete(date: string, edit?: EditBase<BodyMeasurement>): Promise<Deleted<BodyMeasurement> | null>;
}

export function createBodyMeasurementRepo(db: PoeDb): BodyMeasurementRepo {
  const repo: BodyMeasurementRepo = {
    get: (date) => db.bodyMeasurements.get(date),
    all: () => db.bodyMeasurements.orderBy('date').toArray(),
    dates: (from, to) => db.bodyMeasurements.where('date').between(from, to, true, true).primaryKeys(),
    put: async (measurement, edit) => {
      const valid = parseOrThrow(BodyMeasurementSchema, measurement, `Measurements of ${measurement.date}`);
      await db.transaction('rw', db.bodyMeasurements, db.syncConflicts, async () => {
        await checkEdit(db, 'bodyMeasurements', valid.date, { mine: valid, stored: await db.bodyMeasurements.get(valid.date), edit });
        await db.bodyMeasurements.put(valid);
      });
    },
    delete: (date, edit) =>
      db.transaction('rw', db.bodyMeasurements, db.syncConflicts, async () => {
        const stored = await db.bodyMeasurements.get(date);
        if (stored !== undefined && edit !== undefined) {
          if (!sameRecord(stored, edit.basedOn)) {
            throw new ChangedMeanwhileError(`bodyMeasurements ${date}`, 'it was changed while you were editing it', { date }, stored);
          }
          if (edit.keepOther === true) await keepReplaced(db, 'bodyMeasurements', date, null, stored);
        }
        return deleteWithUndo<BodyMeasurement>(db, 'bodyMeasurements', date, { putBack: (record) => repo.put(record), uses: [db.syncConflicts] });
      }),
  };
  return repo;
}

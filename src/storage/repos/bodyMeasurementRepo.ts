import { checkEdit, type EditBase } from '../changedMeanwhile.ts';
import type { PoeDb } from '../db.ts';
import { BodyMeasurementSchema, type BodyMeasurement } from '../schema/body.ts';
import { parseOrThrow } from '../validation.ts';

export interface BodyMeasurementRepo {
  get(date: string): Promise<BodyMeasurement | undefined>;
  /** All measuring days, ascending by date. */
  all(): Promise<BodyMeasurement[]>;
  /** Validates, then inserts or replaces the record of its day. With `edit`, fails when it is no longer the one edited (`ChangedMeanwhileError`). */
  put(measurement: BodyMeasurement, edit?: EditBase<BodyMeasurement>): Promise<void>;
  delete(date: string): Promise<void>;
}

export function createBodyMeasurementRepo(db: PoeDb): BodyMeasurementRepo {
  return {
    get: (date) => db.bodyMeasurements.get(date),
    all: () => db.bodyMeasurements.orderBy('date').toArray(),
    put: async (measurement, edit) => {
      const valid = parseOrThrow(BodyMeasurementSchema, measurement, `Measurements of ${measurement.date}`);
      await db.transaction('rw', db.bodyMeasurements, db.syncConflicts, async () => {
        await checkEdit(db, 'bodyMeasurements', valid.date, { mine: valid, stored: await db.bodyMeasurements.get(valid.date), edit });
        await db.bodyMeasurements.put(valid);
      });
    },
    delete: (date) => db.bodyMeasurements.delete(date),
  };
}

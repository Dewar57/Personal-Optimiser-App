import { Dexie, type EntityTable, type Table } from 'dexie';
import { SCHEMA_STEPS, type SchemaStep } from './migrations.ts';
import type { BodyMeasurement } from './schema/body.ts';
import type { DayLog } from './schema/dayLog.ts';
import type { EnergyGoal } from './schema/energyGoal.ts';
import type { Food, FoodDay, FoodEntry } from './schema/food.ts';
import type { AnySettings } from './schema/settings.ts';
import type { Exercise, Routine, Workout, WorkoutDraft } from './schema/strength.ts';
import type { Supplement, SupplementEntry } from './schema/supplement.ts';
import type { OutboxItem, SyncConflict, SyncedTable, SyncMeta, SyncState } from './schema/sync.ts';
import { createCaptureMiddleware, type CaptureOptions } from './sync/capture.ts';

export const DB_NAME = 'poe';

/** Primary key of `syncMeta` and `outbox`. */
export type SyncKey = [table: SyncedTable, key: string];

/** The app database. Data lives in this browser's IndexedDB (D22), optionally synced (D28). */
export class PoeDb extends Dexie {
  declare readonly dayLogs: EntityTable<DayLog, 'date'>;
  declare readonly settings: EntityTable<AnySettings, 'id'>;
  declare readonly exercises: EntityTable<Exercise, 'id'>;
  declare readonly workouts: EntityTable<Workout, 'id'>;
  declare readonly routines: EntityTable<Routine, 'id'>;
  declare readonly drafts: EntityTable<WorkoutDraft, 'id'>;
  declare readonly foods: EntityTable<Food, 'id'>;
  declare readonly foodEntries: EntityTable<FoodEntry, 'id'>;
  declare readonly foodDays: EntityTable<FoodDay, 'date'>;
  declare readonly energyGoals: EntityTable<EnergyGoal, 'date'>;
  declare readonly bodyMeasurements: EntityTable<BodyMeasurement, 'date'>;
  declare readonly supplements: EntityTable<Supplement, 'id'>;
  declare readonly supplementEntries: EntityTable<SupplementEntry, 'id'>;
  declare readonly syncMeta: Table<SyncMeta, SyncKey>;
  declare readonly outbox: Table<OutboxItem, SyncKey>;
  declare readonly syncConflicts: EntityTable<SyncConflict, 'id'>;
  declare readonly syncState: EntityTable<SyncState, 'id'>;
  /** Wall clock for sync stamps, ms (injected in tests). */
  readonly nowMs: () => number;
  /** Makes this device's id, once. */
  readonly newDeviceId: () => string;

  constructor(name: string = DB_NAME, steps: readonly SchemaStep[] = SCHEMA_STEPS, capture: CaptureOptions = {}) {
    super(name);
    for (const step of steps) {
      const version = this.version(step.version).stores(step.stores);
      if (step.upgrade) version.upgrade(step.upgrade);
    }
    this.nowMs = capture.nowMs ?? (() => Date.now());
    this.newDeviceId = capture.newDeviceId ?? (() => crypto.randomUUID());
    // Every write to a synced table records sync meta and an outbox row (D28).
    this.use(createCaptureMiddleware({ nowMs: this.nowMs, newDeviceId: this.newDeviceId }));
  }
}

let instance: PoeDb | undefined;

/** The shared database for the app. Tests create their own PoeDb instead. */
export function getDb(): PoeDb {
  instance ??= new PoeDb();
  return instance;
}

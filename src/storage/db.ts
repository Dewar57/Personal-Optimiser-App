import { Dexie, type EntityTable, type Table } from 'dexie';
import { SCHEMA_STEPS, type SchemaStep } from './migrations.ts';
import type { DayLog } from './schema/dayLog.ts';
import type { AnySettings } from './schema/settings.ts';
import type { Exercise, Routine, Workout, WorkoutDraft } from './schema/strength.ts';
import type { OutboxItem, SyncConflict, SyncedTable, SyncMeta, SyncState } from './schema/sync.ts';
import { createChangeCapture, type ChangeCaptureOptions } from './sync/capture.ts';

export const DB_NAME = 'poe';

const DEFAULT_CAPTURE: ChangeCaptureOptions = {
  now: () => Date.now(),
  newDeviceId: () => crypto.randomUUID(),
};

/**
 * The app database. IndexedDB is the primary store on every device (D22);
 * writes to synced tables are captured for the optional sync server (D28).
 */
export class PoeDb extends Dexie {
  declare readonly dayLogs: EntityTable<DayLog, 'date'>;
  declare readonly settings: EntityTable<AnySettings, 'id'>;
  declare readonly exercises: EntityTable<Exercise, 'id'>;
  declare readonly workouts: EntityTable<Workout, 'id'>;
  declare readonly routines: EntityTable<Routine, 'id'>;
  declare readonly drafts: EntityTable<WorkoutDraft, 'id'>;
  // Sync side tables (D28); keyed [table+key] where per record.
  declare readonly syncMeta: Table<SyncMeta, [SyncedTable, string]>;
  declare readonly outbox: Table<OutboxItem, [SyncedTable, string]>;
  declare readonly syncConflicts: EntityTable<SyncConflict, 'id'>;
  declare readonly syncState: EntityTable<SyncState, 'id'>;
  /** Wall clock and device id source of change capture; sync apply stamps its own local writes with them. */
  readonly syncClock: ChangeCaptureOptions;

  constructor(
    name: string = DB_NAME,
    steps: readonly SchemaStep[] = SCHEMA_STEPS,
    capture: Partial<ChangeCaptureOptions> = {},
  ) {
    super(name);
    this.syncClock = { ...DEFAULT_CAPTURE, ...capture };
    this.use(createChangeCapture(this.syncClock));
    for (const step of steps) {
      const version = this.version(step.version).stores(step.stores);
      if (step.upgrade) version.upgrade(step.upgrade);
    }
  }
}

let instance: PoeDb | undefined;

/** The shared database for the app. Tests create their own PoeDb instead. */
export function getDb(): PoeDb {
  instance ??= new PoeDb();
  return instance;
}

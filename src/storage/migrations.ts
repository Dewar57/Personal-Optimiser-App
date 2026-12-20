// Dexie schema history. Append a new entry for every schema change, never edit
// a released one; each bump needs a migration test (AGENTS rule 9).
import type { Transaction } from 'dexie';
import { splitLegacyStrength } from './legacyStrength.ts';
import type { DayLogV1 } from './schema/dayLog.ts';

export interface SchemaStep {
  version: number;
  /** Dexie store definitions: primary key first, then indexes. */
  stores: Record<string, string | null>;
  upgrade?: (tx: Transaction) => Promise<void> | void;
}

export const SCHEMA_STEPS: readonly SchemaStep[] = [
  {
    version: 1,
    stores: {
      // One log per local day, keyed by its ISO date (range queries by date).
      dayLogs: 'date',
      // Settings documents keyed by id ('energy').
      settings: 'id',
    },
  },
  {
    version: 2,
    stores: {
      // Exercise library (M3b); names are unique case-insensitively (repo).
      exercises: 'id, name',
      // Workouts, by date for weekly views.
      workouts: 'id, date',
    },
    upgrade: async (tx) => {
      // Move any DayLog.strength into the new tables (M3b Q7).
      const logs = (await tx.table('dayLogs').toArray()) as DayLogV1[];
      const withStrength = logs.filter((log) => log.strength !== undefined);
      if (withStrength.length === 0) return;
      const split = splitLegacyStrength(withStrength, [], () => crypto.randomUUID());
      await tx.table('exercises').bulkAdd(split.exercises);
      await tx.table('workouts').bulkAdd(split.workouts);
      await tx.table('dayLogs').bulkPut(split.dayLogs);
    },
  },
  {
    version: 3,
    stores: {
      // Routines (M3c), listed by name.
      routines: 'id, name',
      // The workout being logged; one row, id 'active' (M3c).
      drafts: 'id',
    },
    // No data changes: `supersetGroup` is optional on stored workouts, and
    // strength settings are a new document in `settings`.
  },
  {
    version: 4,
    stores: {
      // Sync side tables (M3s, D28); the domain tables are unchanged.
      // One row per synced record ever seen, with its clock and tombstone.
      syncMeta: '[table+key]',
      // Local changes the server has not accepted yet; one row per record.
      outbox: '[table+key]',
      // Losing sides of conflicts; open ones have resolvedAt null, which
      // IndexedDB does not index.
      syncConflicts: 'id, resolvedAt',
      // Device-local sync settings; one row, id 'sync'.
      syncState: 'id',
    },
    // No data changes: existing records get sync metadata on the first sync.
  },
];

export const DB_SCHEMA_VERSION = SCHEMA_STEPS.at(-1)?.version ?? 0;

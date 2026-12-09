// Dexie schema history. Append a new entry for every schema change, never edit
// a released one; each bump needs a migration test (AGENTS rule 9).
import type { Transaction } from 'dexie';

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
];

export const DB_SCHEMA_VERSION = SCHEMA_STEPS.at(-1)?.version ?? 0;

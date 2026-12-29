// Dexie schema history. Append a new entry for every schema change, never edit
// a released one; each bump needs a migration test (AGENTS rule 9).
import type { Transaction } from 'dexie';
import { splitLegacyStrength } from './legacyStrength.ts';
import type { DayLogV1 } from './schema/dayLog.ts';
import type { Food } from './schema/food.ts';
import { SYNC_STATE_ID, type OutboxItem, type SyncedTable, type SyncMeta, type SyncState } from './schema/sync.ts';
import { upgradeLibrary } from './seed/foodsV11.ts';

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
      // Sync side tables (M3s, D28). Device-local; domain tables unchanged.
      // One meta row per synced record ever seen, tombstones included.
      syncMeta: '[table+key]',
      // Local changes the server has not accepted yet, one per record.
      outbox: '[table+key]',
      // Losing sides of conflicts, for Settings → Sync.
      syncConflicts: 'id, resolvedAt',
      // One row, id 'sync': server, token, cursor, device id, clock.
      syncState: 'id',
    },
    // No data changes: meta for records stored before sync is written by the
    // first sync (updatedAt 0, plan §4).
  },
  {
    version: 5,
    stores: {
      // Food log (M3d, D32; plan `2026-12-18-m3d.md` §2). Foods and recipes,
      // by name for the library, by barcode for scans, by updatedAt for recents.
      foods: 'id, name, barcode, updatedAt',
      // Logged items, by date for the day view and by food for "used in N entries".
      foodEntries: 'id, date, foodId',
      // Per-day food-log status; a row exists only once a day is marked (Q3).
      foodDays: 'date',
    },
    // No data changes: new tables only, and food settings are a new document
    // in `settings`.
  },
  {
    version: 6,
    // No table or index changes. Foods and food entries may carry `caffeineMg`
    // and `alcoholG` (M3d commit 2a, D33); the bump marks backups that an older
    // app cannot read.
    stores: {},
    // No data changes: both fields are optional, and on stored records they
    // stay absent (not known), never filled with 0 (AGENTS rule 3).
  },
  {
    version: 7,
    // No table or index changes. The food tables join sync (M3d commit 3, D28).
    // An app at schema 6 skips food records it pulls and notes its version in
    // `skippedAtSchema`; the bump makes it pull them again after the update.
    stores: {},
    upgrade: async (tx) => {
      // Food records stored before (only a restored backup could) were not
      // captured. On a device already set up for sync they would never be
      // sent, so queue them like other data from before sync: stamp 0.
      const state = (await tx.table('syncState').get(SYNC_STATE_ID)) as SyncState | undefined;
      if (state === undefined) return;
      const tables: SyncedTable[] = ['foods', 'foodEntries', 'foodDays'];
      for (const table of tables) {
        const keys = (await tx.table(table).toCollection().primaryKeys()) as string[];
        const metas = keys.map((key): SyncMeta => ({ table, key, updatedAt: 0, deviceId: state.deviceId, deleted: false }));
        const outbox = keys.map((key): OutboxItem => ({ table, key, updatedAt: 0, base: null }));
        await tx.table('syncMeta').bulkPut(metas);
        await tx.table('outbox').bulkPut(outbox);
      }
    },
  },
  {
    version: 8,
    // No table or index changes. Foods may carry a `note` (M3d commit 9a, Q45).
    // An app at schema 7 skips foods with one, from sync or in a backup; the
    // bump makes it pull them again after the update.
    stores: {},
    // No data changes: the field is optional and stays absent on stored foods.
  },
  {
    version: 9,
    // No table or index changes. A recipe's `rawTotalG` may be `null`, not known
    // (M3d commit 9b, Q52). An app at schema 8 skips such a recipe, from sync or
    // in a backup; the bump makes it pull it again after the update. The same goes
    // for a recipe whose sugars exceed its carbohydrate by rounding, valid since 9,
    // and for a drink with a `densityQuality` (Q60); a density without one counts as assumed.
    stores: {},
    // No data changes: stored recipes keep their raw total.
  },
  {
    version: 10,
    // No table or index changes. A food may have up to 902 kcal per 100 g, was
    // 900 (M3d commit 11a, Q71). An app at schema 9 skips lard from sync, and the
    // bump makes it pull the food again after the update. A backup made at schema
    // 10 it refuses as a whole.
    stores: {},
    // No data changes: every stored value is within the new limit.
  },
  {
    version: 11,
    // No table or index changes. USDA's stated 0 mg of caffeine and three clearer
    // names in the starter foods already here, and the caffeine of the recipes
    // made with them (M3d commit 11b, Q80, Q81). A value or name that the owner
    // changed stays.
    stores: {},
    upgrade: async (tx) => {
      const library = (await tx.table('foods').toArray()) as Food[];
      const changed = upgradeLibrary(library).filter((food, i) => food !== library[i]);
      // Sync meta and outbox stay as they are: see `foodsV11.ts`.
      await tx.table('foods').bulkPut(changed);
    },
  },
  {
    version: 12,
    // No table or index changes. The device's sync state lists the server records
    // it could not read (M3g commit 5a, `y-2`). A state that had skipped some knows
    // only that; the bump makes the next sync pull everything again, which lists
    // those still not readable.
    stores: {},
    upgrade: async (tx) => {
      await tx
        .table('syncState')
        .toCollection()
        .modify((state: SyncState) => {
          state.unread = [];
        });
    },
  },
  {
    version: 13,
    stores: {
      // Goal changes, one per day on which the goal changed (M3g commit 6). The
      // goal before the first change stays in the energy settings.
      energyGoals: 'date',
      // Tape readings, one record per day.
      bodyMeasurements: 'date',
      // Supplements, by name for the library, and their log: by date for a day,
      // by supplement for "is it used".
      supplements: 'id, name',
      supplementEntries: 'id, date, supplementId',
    },
    // No data changes: new tables only. An app at schema 12 skips their records
    // from sync, and the bump makes it pull them again after the update.
  },
  {
    version: 14,
    // No table or index changes. A food may carry `caffeineMgPerG`, and an entry
    // `drunkOverMin`, both for yerba mate (M3g commit 9, D36). An app at schema 13
    // skips such records from sync, and the bump makes it pull them again after
    // the update. A backup made at schema 14 it refuses as a whole.
    stores: {},
    // No data changes: both fields are optional and stay absent on stored
    // records. The generic drinks come with the first visit to the Food tab, like
    // the starter foods (`seed/drinks.ts`).
  },
];

export const DB_SCHEMA_VERSION = SCHEMA_STEPS.at(-1)?.version ?? 0;

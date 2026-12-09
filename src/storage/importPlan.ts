// Planning and applying an import of day logs (decision C4). Planning is pure;
// applying writes in one transaction. Re-importing the same file changes nothing.
import type { PoeDb } from './db.ts';
import { createDayLogRepo } from './repos/dayLogRepo.ts';
import type { DayLog } from './schema/dayLog.ts';

/** Fields an import may carry. Absent or missing incoming values never erase data. */
const IMPORTED_FIELDS = ['weightKg', 'intakeKcal', 'waistCm', 'isTrainingDay'] as const;
type ImportedField = (typeof IMPORTED_FIELDS)[number];

export interface FieldDiff {
  field: ImportedField;
  existing: number | boolean | null;
  incoming: number | boolean | null;
}

export interface ImportConflict {
  date: string;
  diffs: FieldDiff[];
  /** The existing log with the incoming values written over it. */
  merged: DayLog;
}

export interface ImportPlan {
  add: DayLog[];
  identical: string[];
  conflicts: ImportConflict[];
  /** Every incoming row, for replace-all. */
  incoming: DayLog[];
}

export type ImportMode = 'keep-existing' | 'overwrite-conflicts' | 'replace-all';

/** The incoming value for a field, or undefined if the import says nothing about it. */
function incomingValue(log: DayLog, field: ImportedField): number | boolean | undefined {
  if (field === 'isTrainingDay') return log.isTrainingDay ?? undefined;
  const reading = log[field];
  return reading?.value ?? undefined;
}

function existingValue(log: DayLog, field: ImportedField): number | boolean | null {
  if (field === 'isTrainingDay') return log.isTrainingDay;
  return log[field]?.value ?? null;
}

export function planImport(existing: readonly DayLog[], incoming: readonly DayLog[]): ImportPlan {
  const byDate = new Map(existing.map((l) => [l.date, l]));
  const plan: ImportPlan = { add: [], identical: [], conflicts: [], incoming: [...incoming] };

  for (const row of incoming) {
    const current = byDate.get(row.date);
    if (!current) {
      plan.add.push(row);
      continue;
    }
    const diffs: FieldDiff[] = [];
    const merged: DayLog = { ...current };
    for (const field of IMPORTED_FIELDS) {
      const value = incomingValue(row, field);
      if (value === undefined) continue;
      const before = existingValue(current, field);
      if (before === value) continue;
      diffs.push({ field, existing: before, incoming: value });
      if (field === 'isTrainingDay') merged.isTrainingDay = row.isTrainingDay;
      else if (field === 'waistCm' && row.waistCm) merged.waistCm = row.waistCm;
      else if (field === 'weightKg') merged.weightKg = row.weightKg;
      else if (field === 'intakeKcal') merged.intakeKcal = row.intakeKcal;
    }
    if (diffs.length === 0) plan.identical.push(row.date);
    else plan.conflicts.push({ date: row.date, diffs, merged });
  }
  return plan;
}

export interface ImportOutcome {
  written: number;
  removed: number;
}

/** Applies a plan atomically; on any validation error nothing changes. */
export async function applyImport(db: PoeDb, plan: ImportPlan, mode: ImportMode): Promise<ImportOutcome> {
  const repo = createDayLogRepo(db);
  return db.transaction('rw', db.dayLogs, async () => {
    if (mode === 'replace-all') {
      const before = await db.dayLogs.count();
      await db.dayLogs.clear();
      await repo.putMany(plan.incoming);
      return { written: plan.incoming.length, removed: Math.max(0, before - plan.incoming.length) };
    }
    const rows = mode === 'overwrite-conflicts' ? [...plan.add, ...plan.conflicts.map((c) => c.merged)] : plan.add;
    await repo.putMany(rows);
    return { written: rows.length, removed: 0 };
  });
}

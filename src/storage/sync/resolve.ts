// Resolving a sync conflict (M3s plan §4, "keep this one"). Keeping the
// version that sync kept just closes the conflict. Keeping the one it set
// aside writes that version back as a new local edit (captured, so it is
// stamped newer and reaches the other devices), under the same rules as any
// edit: valid record, unique exercise names, exercises that exist, and an
// exercise, food or supplement in use is never deleted. A food entry or recipe
// whose food is gone can be kept: it holds its own nutrients (M3d Q16, Q20). So
// can a supplement entry, which holds its own dose. Keeping
// another version of a food recomputes the recipes that use it (M3d Q49), and
// keeping a version of a recipe recomputes that recipe from its foods here.
// Recomputing alone is no edit, so a recipe edit from another device wins (Q62).
import type { Transaction } from 'dexie';
import type { PoeDb } from '../db.ts';
import { exerciseNameKey } from '../repos/exerciseRepo.ts';
import { recipesAfterChange, recomputeRecipe } from '../recipeUpdate.ts';
import type { Food } from '../schema/food.ts';
import type { Exercise, Routine, Workout } from '../schema/strength.ts';
import { SYNCED_TABLES, type SyncConflict, type SyncedTable } from '../schema/sync.ts';
import { writeAs } from './capture.ts';
import { checkRecord, sameRecord, syncedTable, upgradeRecord } from './records.ts';

export type ResolveResult = { ok: true } | { ok: false; message: string };

/** Closes a conflict without changing any data. */
export async function dismissConflict(db: PoeDb, id: string): Promise<void> {
  await db.syncConflicts.update(id, { resolvedAt: db.nowMs() });
}

/** Keeps one side of a conflict and closes it. */
export async function keepVersion(db: PoeDb, id: string, side: 'local' | 'remote'): Promise<ResolveResult> {
  const tables = [...SYNCED_TABLES.map((t) => syncedTable(db, t)), db.drafts, db.syncConflicts];
  return db.transaction('rw', tables, async (tx): Promise<ResolveResult> => {
    const conflict = await db.syncConflicts.get(id);
    if (conflict === undefined) return { ok: false, message: 'This conflict no longer exists.' };
    if (conflict.resolvedAt !== null) return { ok: true };
    const version = conflict[side];
    // Set aside by an older app, maybe: that alone is no difference.
    const chosen = version === null ? null : upgradeRecord(conflict.table, version as object);
    const current = (await syncedTable(db, conflict.table).get(conflict.key)) ?? null;
    if (!sameRecord(current, chosen)) {
      const problem = await writeBack(db, tx, conflict, chosen, current);
      if (problem !== null) return { ok: false, message: problem };
    } else if (conflict.table === 'foods' && current !== null) {
      // The version in use can always be kept, so one that cannot take the values stays as it is.
      const recomputed = await recomputeRecipe(db, current as Food);
      if (recomputed.ok && recomputed.food !== current) await writeAs(tx, 'recompute', () => db.foods.put(recomputed.food));
    }
    await db.syncConflicts.update(id, { resolvedAt: db.nowMs() });
    return { ok: true };
  });
}

async function exerciseUsed(db: PoeDb, id: string): Promise<boolean> {
  const uses = (e: { exerciseId: string }) => e.exerciseId === id;
  return (
    (await db.workouts.filter((w) => w.entries.some(uses)).count()) > 0 ||
    (await db.routines.filter((r) => r.items.some(uses)).count()) > 0 ||
    (await db.drafts.filter((d) => d.entries.some(uses)).count()) > 0
  );
}

async function foodUsed(db: PoeDb, id: string): Promise<boolean> {
  return (
    (await db.foodEntries.where('foodId').equals(id).count()) > 0 ||
    (await db.foods.filter((f) => f.recipe?.ingredients.some((i) => i.foodId === id) === true).count()) > 0
  );
}

async function missingExercises(db: PoeDb, ids: readonly string[]): Promise<string[]> {
  const unique = [...new Set(ids)];
  const found = await db.exercises.bulkGet(unique);
  return unique.filter((_, i) => found[i] === undefined);
}

/** Writes `chosen` (null: deletes) over `current` as a local edit; returns why it cannot, or null. */
async function writeBack(
  db: PoeDb,
  tx: Transaction,
  { table, key }: SyncConflict,
  chosen: unknown,
  current: object | null,
): Promise<string | null> {
  const store = syncedTable(db, table);
  if (chosen === null) {
    if (table === 'exercises' && (await exerciseUsed(db, key))) {
      return 'This exercise is used by workouts or routines here, so it cannot be deleted. Archive it instead.';
    }
    if (table === 'foods' && (await foodUsed(db, key))) {
      return 'This food is used by log entries or recipes here, so it cannot be deleted. Archive it instead.';
    }
    if (table === 'supplements' && (await db.supplementEntries.where('supplementId').equals(key).count()) > 0) {
      return 'This supplement is used by log entries here, so it cannot be deleted. Archive it instead.';
    }
    await store.delete(key);
    return null;
  }
  const checked = checkRecord(table, key, chosen);
  if (!checked.ok) return `This version cannot be stored: ${checked.reason}.`;
  const problem = await referenceProblem(db, table, checked.value);
  if (problem !== null) return problem;
  if (table === 'foods') {
    const aboveRevision = (current as Food | null)?.revision;
    const recomputed = await recomputeRecipe(db, checked.value as Food, aboveRevision === undefined ? {} : { aboveRevision });
    if (!recomputed.ok) return `This version cannot be kept: ${recomputed.problem}.`;
    const recipes = await recipesAfterChange(db, recomputed.food);
    if (recipes.problem !== null) return `This version cannot be kept: ${recipes.problem}.`;
    await db.foods.put(recomputed.food);
    await writeAs(tx, 'recompute', () => db.foods.bulkPut(recipes.changed));
    return null;
  }
  await store.put(checked.value);
  return null;
}

async function referenceProblem(db: PoeDb, table: SyncedTable, record: object): Promise<string | null> {
  if (table === 'exercises') {
    const exercise = record as Exercise;
    const nameKey = exerciseNameKey(exercise.name);
    const clash = await db.exercises.filter((e) => e.id !== exercise.id && exerciseNameKey(e.name) === nameKey).first();
    return clash === undefined ? null : `Another exercise is already called "${clash.name}". Rename one of them first.`;
  }
  const ids =
    table === 'workouts'
      ? (record as Workout).entries.map((e) => e.exerciseId)
      : table === 'routines'
        ? (record as Routine).items.map((i) => i.exerciseId)
        : [];
  const missing = await missingExercises(db, ids);
  return missing.length === 0 ? null : `This version uses exercises no longer here (${missing.join(', ')}).`;
}

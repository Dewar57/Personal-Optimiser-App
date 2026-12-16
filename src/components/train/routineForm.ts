// Routine editor form: text fields in, a Routine (or field errors) out.
import { ROUTINE_SCHEMA_VERSION, RoutineSchema, type Routine } from '../../storage/schema/strength.ts';
import { toIssues } from '../../storage/validation.ts';
import { parseDecimal } from '../log/parseNumber.ts';
import { normalizeGroups } from './loggerModel.ts';

export interface ItemForm {
  exerciseId: string;
  sets: string;
  repsMin: string;
  repsMax: string;
  /** RIR, or RPE when the effort input is RPE; '' for none. */
  target: string;
  /** Seconds; '' uses the default. */
  restSec: string;
  supersetGroup: number | null;
  note: string;
}

export interface RoutineForm {
  id: string;
  name: string;
  archived: boolean;
  items: ItemForm[];
}

export function formFromRoutine(r: Routine, effortInput: 'rir' | 'rpe'): RoutineForm {
  return {
    id: r.id,
    name: r.name,
    archived: r.archived,
    items: r.items.map((i) => ({
      exerciseId: i.exerciseId,
      sets: String(i.sets),
      repsMin: String(i.repsMin),
      repsMax: String(i.repsMax),
      target: i.targetRir === null ? '' : String(effortInput === 'rpe' ? 10 - i.targetRir : i.targetRir),
      restSec: i.restSec === null ? '' : String(i.restSec),
      supersetGroup: i.supersetGroup ?? null,
      note: i.note ?? '',
    })),
  };
}

export function newItem(exerciseId: string): ItemForm {
  return { exerciseId, sets: '3', repsMin: '8', repsMax: '12', target: '', restSec: '', supersetGroup: null, note: '' };
}

const num = (s: string): number | null | 'invalid' => parseDecimal(s);

export type BuildResult = { ok: true; routine: Routine } | { ok: false; errors: Record<string, string> };

/** Validates with RoutineSchema; errors keyed like `items.0.repsMax`. */
export function buildRoutine(form: RoutineForm, effortInput: 'rir' | 'rpe'): BuildResult {
  const errors: Record<string, string> = {};
  const value = (s: string, key: string): number | null => {
    const v = num(s);
    if (v === 'invalid') {
      errors[key] = 'not a number';
      return null;
    }
    return v;
  };
  const items = normalizeGroups(form.items).map((i, k) => {
    const target = value(i.target, `items.${String(k)}.targetRir`);
    return {
      exerciseId: i.exerciseId,
      sets: value(i.sets, `items.${String(k)}.sets`),
      repsMin: value(i.repsMin, `items.${String(k)}.repsMin`),
      repsMax: value(i.repsMax, `items.${String(k)}.repsMax`),
      targetRir: target === null ? null : effortInput === 'rpe' ? 10 - target : target,
      restSec: value(i.restSec, `items.${String(k)}.restSec`),
      supersetGroup: i.supersetGroup,
      ...(i.note.trim() === '' ? {} : { note: i.note.trim() }),
    };
  });
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const result = RoutineSchema.safeParse({
    id: form.id,
    name: form.name,
    archived: form.archived,
    items,
    schemaVersion: ROUTINE_SCHEMA_VERSION,
  });
  if (result.success) return { ok: true, routine: result.data };
  for (const issue of toIssues(result.error)) errors[issue.path] ??= issue.message;
  return { ok: false, errors };
}

/** Joins item `k` with the next one into a superset. */
export function itemsSupersetWithNext(items: readonly ItemForm[], k: number): ItemForm[] {
  const a = items[k];
  const b = items[k + 1];
  if (a === undefined || b === undefined) return [...items];
  const used = items.flatMap((i) => (i.supersetGroup === null ? [] : [i.supersetGroup]));
  const group = a.supersetGroup ?? b.supersetGroup ?? (used.length === 0 ? 0 : Math.max(...used) + 1);
  const other = b.supersetGroup;
  return normalizeGroups(
    items.map((i, j) => (j === k || j === k + 1 || (other !== null && i.supersetGroup === other) ? { ...i, supersetGroup: group } : i)),
  );
}

export function itemsLeaveSuperset(items: readonly ItemForm[], k: number): ItemForm[] {
  return normalizeGroups(items.map((i, j) => (j === k ? { ...i, supersetGroup: null } : i)));
}

export function itemsMove(items: readonly ItemForm[], k: number, dir: -1 | 1): ItemForm[] {
  const to = k + dir;
  const moved = items[k];
  if (moved === undefined || to < 0 || to >= items.length) return [...items];
  const rest = items.filter((_, j) => j !== k);
  rest.splice(to, 0, { ...moved, supersetGroup: null });
  return normalizeGroups(rest);
}

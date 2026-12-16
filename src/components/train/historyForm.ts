// Edit form for a saved workout (History).
import { WorkoutSchema, type StrengthSet, type Workout } from '../../storage/schema/strength.ts';
import { toIssues } from '../../storage/validation.ts';
import type { Effort, SetType } from '../../types/strength.ts';
import { parseDecimal } from '../log/parseNumber.ts';

export interface SetForm {
  type: SetType;
  load: string;
  reps: string;
  effortKind: 'rir' | 'rpe' | '';
  effort: string;
}

export const toForm = (s: StrengthSet): SetForm => ({
  type: s.type,
  load: String(s.loadKg),
  reps: String(s.reps),
  effortKind: s.effort?.kind ?? '',
  effort: s.effort === null ? '' : String(s.effort.value),
});

/** Form → workout, validated with WorkoutSchema; field errors by path. */
export function buildEditedWorkout(
  w: Workout,
  date: string,
  sets: readonly (readonly SetForm[])[],
): { ok: true; workout: Workout } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const num = (text: string, what: string): number => {
    const v = parseDecimal(text);
    if (typeof v !== 'number') errors.push(`${what}: not a number`);
    return typeof v === 'number' ? v : 0;
  };
  const entries = w.entries
    .map((e, i) => ({
      ...e,
      sets: (sets[i] ?? []).map((f, j): StrengthSet => {
        const where = `exercise ${String(i + 1)}, set ${String(j + 1)}`;
        const effort: Effort =
          f.effortKind === '' || f.effort.trim() === '' ? null : { kind: f.effortKind, value: num(f.effort, `${where} effort`) };
        return { type: f.type, loadKg: num(f.load, `${where} load`), reps: num(f.reps, `${where} reps`), effort };
      }),
    }))
    .filter((e) => e.sets.length > 0);
  if (errors.length > 0) return { ok: false, errors };
  const result = WorkoutSchema.safeParse({ ...w, date, entries });
  if (!result.success) return { ok: false, errors: toIssues(result.error).map((i) => `${i.path}: ${i.message}`) };
  return { ok: true, workout: result.data };
}


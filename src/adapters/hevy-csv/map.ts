// Hevy rows → workouts in the app's strength model (D23, M3c plan §5). Pure.
import {
  EXERCISE_SCHEMA_VERSION,
  normalizeGroups,
  WORKOUT_SCHEMA_VERSION,
  type Exercise,
  type StrengthSet,
  type Workout,
  type WorkoutEntry,
} from '../../storage/schema/strength.ts';
import type { Effort, LoadType, SetType } from '../../types/strength.ts';
import type { HevyIssue, HevyRow, HevySetType } from './parse.ts';

export type ExerciseChoice = { kind: 'existing'; exerciseId: string } | { kind: 'new'; name: string; loadType: LoadType };

/** Word set of a name, so "Bench Press (Barbell)" matches "Barbell bench press". */
export function nameTokens(name: string): string {
  return [
    ...new Set(
      name
        .toLocaleLowerCase('en')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .split(' ')
        .filter(Boolean),
    ),
  ]
    .sort()
    .join(' ');
}

/** New exercises: "Assisted" in the name → assisted; never a weight → bodyweight; else external. */
export function guessLoadType(hevyName: string, rows: readonly HevyRow[]): LoadType {
  if (/assist/i.test(hevyName)) return 'assisted';
  const own = rows.filter((r) => r.exerciseTitle === hevyName);
  return own.length > 0 && own.every((r) => r.weightKg === null || r.weightKg === 0) ? 'bodyweight' : 'external';
}

/**
 * A choice per Hevy exercise name: a remembered mapping, else a library
 * exercise with the same words (archived ones too), else a new exercise.
 */
export function suggestChoices(
  rows: readonly HevyRow[],
  exercises: readonly Exercise[],
  remembered: Readonly<Record<string, string>>,
): Map<string, ExerciseChoice> {
  const ids = new Set(exercises.map((e) => e.id));
  const byTokens = new Map<string, string>();
  for (const e of exercises) if (!byTokens.has(nameTokens(e.name))) byTokens.set(nameTokens(e.name), e.id);
  const out = new Map<string, ExerciseChoice>();
  for (const name of new Set(rows.map((r) => r.exerciseTitle))) {
    const known = remembered[name];
    const match = known !== undefined && ids.has(known) ? known : byTokens.get(nameTokens(name));
    out.set(
      name,
      match === undefined ? { kind: 'new', name, loadType: guessLoadType(name, rows) } : { kind: 'existing', exerciseId: match },
    );
  }
  return out;
}

const TYPE: Record<HevySetType, SetType> = { normal: 'working', failure: 'working', warmup: 'warmup', dropset: 'drop' };

/** FNV-1a, for short stable ids. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** Same Hevy workout → same id, so a re-import finds it (D23: idempotent). */
export function hevyWorkoutId(date: string, startTime: string, title: string): string {
  return `hevy-${date.replaceAll('-', '')}-${startTime.replace(':', '')}-${hash(title)}`;
}

export interface HevyImportPlan {
  workouts: Workout[];
  newExercises: Exercise[];
  /** Workouts in the file that are already stored (kept as they are). */
  alreadyImported: number;
  /** name → exercise id, to remember for the next import. */
  mapping: Record<string, string>;
  issues: HevyIssue[];
  importedSets: number;
}

interface PlanInput {
  rows: readonly HevyRow[];
  choices: ReadonlyMap<string, ExerciseChoice>;
  exercises: readonly Exercise[];
  existingWorkoutIds: ReadonlySet<string>;
  /** Hevy times have no zone; the owner's zone is assumed (shown in the preview). */
  timeZone: string;
  newId: () => string;
}

export function planHevyImport({ rows, choices, exercises, existingWorkoutIds, timeZone, newId }: PlanInput): HevyImportPlan {
  const issues: HevyIssue[] = [];
  const warn = (row: number, reason: string) => {
    issues.push({ row, severity: 'warning', reason });
  };
  const skip = (row: number, reason: string) => {
    issues.push({ row, severity: 'error', reason });
  };

  // Exercise per Hevy name; a "new" one whose name already exists reuses it.
  const byName = new Map(exercises.map((e) => [e.name.trim().toLocaleLowerCase('en'), e.id]));
  const newExercises: Exercise[] = [];
  const mapping: Record<string, string> = {};
  for (const [hevyName, choice] of choices) {
    if (choice.kind === 'existing') {
      mapping[hevyName] = choice.exerciseId;
      continue;
    }
    const key = choice.name.trim().toLocaleLowerCase('en');
    let id = byName.get(key);
    if (id === undefined) {
      id = newId();
      byName.set(key, id);
      newExercises.push({
        id,
        name: choice.name.trim(),
        loadType: choice.loadType,
        muscles: { direct: [], indirect: [] },
        archived: false,
        origin: 'user',
        schemaVersion: EXERCISE_SCHEMA_VERSION,
      });
    }
    mapping[hevyName] = id;
  }

  // Group rows into workouts, in file order.
  const groups = new Map<string, HevyRow[]>();
  for (const r of rows) {
    const id = hevyWorkoutId(r.date, r.startTime, r.title);
    const list = groups.get(id);
    if (list === undefined) groups.set(id, [r]);
    else list.push(r);
  }

  const workouts: Workout[] = [];
  let alreadyImported = 0;
  let importedSets = 0;
  let descriptions = 0;
  for (const [id, list] of groups) {
    if (existingWorkoutIds.has(id)) {
      alreadyImported += 1;
      continue;
    }
    const first = list[0];
    if (first === undefined) continue;
    if (list.some((r) => r.description !== '')) descriptions += 1;

    const entries: (WorkoutEntry & { supersetKey: string | null })[] = [];
    // Hevy restarts set_index for each exercise block, and an exercise can
    // appear twice in a workout, so duplicates are checked per block.
    const seen = new Set<string>();
    let block = 0;
    let previous: HevyRow | undefined;
    for (const r of list) {
      if (previous !== undefined && (previous.exerciseTitle !== r.exerciseTitle || previous.supersetId !== r.supersetId)) block += 1;
      previous = r;
      const exerciseId = mapping[r.exerciseTitle];
      if (exerciseId === undefined) {
        skip(r.row, `no exercise chosen for "${r.exerciseTitle}"`);
        continue;
      }
      const dedupe = `${String(block)}#${String(r.setIndex)}`;
      if (seen.has(dedupe)) {
        skip(r.row, `duplicate set ${String(r.setIndex + 1)} of ${r.exerciseTitle}`);
        continue;
      }
      seen.add(dedupe);
      if (r.reps === null) {
        skip(
          r.row,
          r.durationSec !== null && r.durationSec > 0
            ? `${r.exerciseTitle}: timed set (${String(r.durationSec)} s) not stored; the app has no timed sets yet`
            : `${r.exerciseTitle}: no reps`,
        );
        continue;
      }
      if (!Number.isInteger(r.reps) || r.reps < 0 || r.reps > 100) {
        skip(r.row, `${r.exerciseTitle}: reps ${String(r.reps)} out of range`);
        continue;
      }
      const loadKg = r.weightKg ?? 0;
      if (loadKg < 0 || loadKg > 1000) {
        skip(r.row, `${r.exerciseTitle}: weight ${String(loadKg)} kg out of range`);
        continue;
      }
      if (r.distanceKm !== null) warn(r.row, `${r.exerciseTitle}: distance ${String(r.distanceKm)} km not stored`);
      if (r.durationSec !== null && r.durationSec > 0) warn(r.row, `${r.exerciseTitle}: duration ${String(r.durationSec)} s not stored`);

      let effort: Effort = null;
      if (r.rpe !== null) {
        const value = Math.round(r.rpe * 2) / 2;
        if (value >= 1 && value <= 10) effort = { kind: 'rpe', value };
        else warn(r.row, `${r.exerciseTitle}: RPE ${String(r.rpe)} out of range, left empty`);
      } else if (r.setType === 'failure') {
        effort = { kind: 'rir', value: 0 }; // M3b Q9: a set to failure is a working set at RIR 0.
      }
      const set: StrengthSet = { type: TYPE[r.setType], loadKg, reps: r.reps, effort };

      const last = entries.at(-1);
      if (last !== undefined && last.exerciseId === exerciseId && last.supersetKey === r.supersetId) {
        last.sets.push(set);
        if (last.note === undefined && r.exerciseNotes !== '') last.note = r.exerciseNotes.slice(0, 500);
      } else {
        entries.push({
          exerciseId,
          supersetKey: r.supersetId,
          supersetGroup: null,
          ...(r.exerciseNotes === '' ? {} : { note: r.exerciseNotes.slice(0, 500) }),
          sets: [set],
        });
      }
      importedSets += 1;
    }
    if (entries.length === 0) continue;

    const keys = [...new Set(entries.flatMap((e) => (e.supersetKey === null ? [] : [e.supersetKey])))];
    const grouped = normalizeGroups(
      entries.map(({ supersetKey, ...e }) => ({ ...e, supersetGroup: supersetKey === null ? null : keys.indexOf(supersetKey) })),
    );
    workouts.push({
      id,
      date: first.date,
      timeZone,
      startTime: first.startTime,
      ...(first.endTime === null ? {} : { endTime: first.endTime }),
      source: 'hevy-csv',
      entries: grouped,
      schemaVersion: WORKOUT_SCHEMA_VERSION,
    });
  }
  if (descriptions > 0) {
    warn(0, `${String(descriptions)} workout description${descriptions === 1 ? '' : 's'} not stored (the app has no workout notes)`);
  }
  return { workouts, newExercises, alreadyImported, mapping, issues, importedSets };
}

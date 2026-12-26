// Plain-words view of a sync conflict: which record, why, and the fields in
// which the two versions differ.
import type { SyncConflict } from '../../storage/schema/sync.ts';
import { dayText } from '../dateText.ts';

const MAX_VALUE_LENGTH = 120;

export interface FieldDiff {
  field: string;
  local: string;
  remote: string;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** A Reading ({ value, source, … }) shows as its value; missing as "—". */
function formatValue(value: unknown): string {
  if (value === undefined || value === null) return '—';
  if (isObject(value) && 'source' in value && 'value' in value) return formatValue(value['value']);
  if (typeof value === 'string') return dayText(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  const text = JSON.stringify(value);
  return text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH - 1)}…` : text;
}

const HIDDEN = new Set(['schemaVersion']);

/** The top-level fields that differ, with both values; a deleted side shows "deleted". */
export function conflictDiff(local: unknown, remote: unknown): FieldDiff[] {
  if (local === null || remote === null || !isObject(local) || !isObject(remote)) {
    return [{ field: 'record', local: local === null ? 'deleted' : 'present', remote: remote === null ? 'deleted' : 'present' }];
  }
  const fields = [...new Set([...Object.keys(local), ...Object.keys(remote)])].filter((f) => !HIDDEN.has(f));
  return fields
    .filter((f) => JSON.stringify(local[f] ?? null) !== JSON.stringify(remote[f] ?? null))
    .map((field) => ({ field, local: formatValue(local[field]), remote: formatValue(remote[field]) }));
}

function nameOf(c: SyncConflict): string {
  for (const v of [c.remote, c.local]) {
    if (isObject(v) && typeof v['name'] === 'string') return v['name'];
  }
  return c.key;
}

function dateOf(c: SyncConflict): string {
  for (const v of [c.remote, c.local]) {
    if (isObject(v) && typeof v['date'] === 'string') return dayText(v['date']);
  }
  return dayText(c.key);
}

/** What the conflict is about, e.g. `Day 19.12.2026`. */
export function conflictTitle(c: SyncConflict): string {
  switch (c.table) {
    case 'dayLogs':
      return `Day ${dayText(c.key)}`;
    case 'exercises':
      return `Exercise "${nameOf(c)}"`;
    case 'routines':
      return `Routine "${nameOf(c)}"`;
    case 'workouts':
      return `Workout on ${dateOf(c)}`;
    case 'foods':
      return `Food "${nameOf(c)}"`;
    case 'foodEntries':
      return `Food entry "${nameOf(c)}" on ${dateOf(c)}`;
    case 'foodDays':
      return `Food log status of ${dayText(c.key)}`;
    case 'energyGoals':
      return `Goal from ${dayText(c.key)}`;
    case 'bodyMeasurements':
      return `Measurements of ${dayText(c.key)}`;
    case 'supplements':
      return `Supplement "${nameOf(c)}"`;
    case 'supplementEntries':
      return `Supplement entry "${nameOf(c)}" on ${dateOf(c)}`;
    case 'settings':
      return `${c.key[0]?.toUpperCase() ?? ''}${c.key.slice(1)} settings`;
  }
}

/** Why there is a conflict, in plain words. */
export function conflictExplanation(c: SyncConflict): string {
  switch (c.reason) {
    case 'concurrentEdit':
      return c.local === null || c.remote === null
        ? 'Deleted on one device and changed on another before they synced. The newer change is in use; choose the one to keep.'
        : 'Changed on two devices before they synced. The newer change is in use; choose the one to keep.';
    case 'nameClash':
      return 'Two devices each added an exercise with this name. Both are kept: the one from the other device got "(2)" after its name. Rename or archive one in Train → Library.';
    case 'referencedDelete':
      return `Deleted on another device, but ${usersOf(c)} here use it, so it was archived instead.`;
  }
}

/** The records that can keep a deleted one in use. */
function usersOf({ table }: SyncConflict): string {
  if (table === 'foods') return 'log entries or recipes';
  return table === 'supplements' ? 'log entries' : 'workouts or routines';
}

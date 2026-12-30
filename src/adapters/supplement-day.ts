// What the card Supplements shows for a day (M3g plan §4.3 and §11): entries as
// they were logged, and what can still be logged. No count, no streak, and
// nothing says "missed" (`g-3`, AGENTS rule 6).
import type { Supplement, SupplementEntry } from '../storage/schema/supplement.ts';
import { openDaily } from '../storage/supplementDose.ts';

export type SupplementRow = { kind: 'entry'; entry: SupplementEntry } | { kind: 'open'; supplement: Supplement };

export interface SupplementDay {
  /** By name, so that a row keeps its place when it is taken or skipped; doses of one supplement by time. */
  rows: SupplementRow[];
  /** The daily ones without an entry that day: what "Take daily" logs. */
  open: Supplement[];
  /** For "Log another": the ones not daily, and a daily one with an entry, for a second dose. */
  others: Supplement[];
}

const nameOf = (r: SupplementRow): string => (r.kind === 'entry' ? r.entry.name : r.supplement.name);
/** An unknown time sorts after every known one. */
const timeOf = (r: SupplementRow): string => (r.kind === 'entry' && r.entry.status === 'taken' ? (r.entry.time ?? '99:99') : '');

/** `library` with the archived ones, by name; `entries` of any days. */
export function buildSupplementDay(date: string, library: readonly Supplement[], entries: readonly SupplementEntry[]): SupplementDay {
  const logged = entries.filter((e) => e.date === date);
  const open = openDaily(library, logged);
  const rows: SupplementRow[] = [
    ...logged.map((entry) => ({ kind: 'entry' as const, entry })),
    ...open.map((supplement) => ({ kind: 'open' as const, supplement })),
  ];
  return {
    rows: rows.sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'cs', { sensitivity: 'base' }) || timeOf(a).localeCompare(timeOf(b))),
    open,
    others: library.filter((s) => !s.archived && !open.includes(s)),
  };
}

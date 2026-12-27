import type { Estimate, RangeKind } from '../../types/quality.ts';
import { showsRange } from '../energy/format.ts';
import { RANGE_KIND_TEXT } from '../rangeKind.ts';

type Named = readonly { name: string; target: Estimate<number> }[];

const LEVELS = ['high', 'moderate', 'low', 'unknown'] as const;

/** `confidence low`, or by level: `evidence: protein moderate; energy, fat low`. */
function byLevel(what: 'confidence' | 'evidence', targets: Named): string {
  const groups = LEVELS.map((level) => ({ level, names: targets.filter((t) => t.target[what] === level).map((t) => t.name) })).filter(
    (g) => g.names.length > 0,
  );
  if (groups.length === 1) return `${what} ${groups[0]?.level ?? ''}`;
  return `${what}: ${groups.map(({ level, names }) => `${names.join(', ')} ${level}`).join('; ')}`;
}

/** What the lines and zones of the bars are, and how sure and how well founded the targets are, in one line (AGENTS rule 2). */
export function targetNotes(targets: Named): string {
  const kinds = new Set<RangeKind>();
  for (const { target } of targets) if (target.rangeKind && showsRange(target)) kinds.add(target.rangeKind);
  return [
    ...(targets.some(({ target }) => !showsRange(target)) ? ['line = target'] : []),
    ...[...kinds].map((kind) => `shaded = ${RANGE_KIND_TEXT[kind]}`),
    byLevel('confidence', targets),
    byLevel('evidence', targets),
  ].join(' · ');
}

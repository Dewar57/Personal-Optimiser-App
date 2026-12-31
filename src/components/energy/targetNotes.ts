import type { Confidence, Estimate, RangeKind } from '../../types/quality.ts';
import { RANGE_KIND_TEXT } from '../rangeKind.ts';
import { showsRange } from './format.ts';

type Named = readonly { name: string; target: Estimate<number> }[];

const LEVELS = ['high', 'moderate', 'low', 'unknown'] as const satisfies readonly Confidence[];

/** `confidence low`, or by level: `confidence: protein moderate; energy, fat low`. */
function confidenceNote(targets: Named): string {
  const groups = LEVELS.map((level) => ({ level, names: targets.filter((t) => t.target.confidence === level).map((t) => t.name) })).filter(
    (g) => g.names.length > 0,
  );
  if (groups.length === 1) return `confidence ${groups[0]?.level ?? ''}`;
  return `confidence: ${groups.map(({ level, names }) => `${names.join(', ')} ${level}`).join('; ')}`;
}

/**
 * What the ranges of several targets are and how sure the targets are, in one
 * line (AGENTS rule 2); the evidence stands beside it as marks. The targets
 * stand as lines and zones on bars. With `hasInfo` the card explains line and
 * band behind its ⓘ (`d-34`), and only the kind of the range stays here.
 */
export function targetNotes(targets: Named, hasInfo = false): string {
  const kinds = new Set<RangeKind>();
  for (const { target } of targets) if (target.rangeKind && showsRange(target)) kinds.add(target.rangeKind);
  return [
    ...(!hasInfo && targets.some(({ target }) => !showsRange(target)) ? ['line = target'] : []),
    ...[...kinds].map((kind) => `shaded = ${hasInfo && kind === 'target' ? 'recommended band' : RANGE_KIND_TEXT[kind]}`),
    confidenceNote(targets),
  ].join(' · ');
}

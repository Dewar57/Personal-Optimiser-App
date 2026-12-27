import type { Estimate } from '../../types/quality.ts';
import { showsRange } from '../energy/format.ts';

const HEIGHT = 14;
const BAR = 8;
const TOP = (HEIGHT - BAR) / 2;

interface Props {
  value: number;
  target: Estimate<number>;
}

/**
 * How much against a target: a line, or a zone for a range (design §2). The same
 * colour on both sides of it, because a target is no verdict (AGENTS rule 6).
 * Decoration only; the numbers stand beside it.
 */
export function TargetBar({ value, target }: Props) {
  const [from, to] = target.range && showsRange(target) ? target.range : [target.value, target.value];
  const end = Math.max(to * 1.15, value, 1);
  const at = (v: number) => `${String((100 * v) / end)}%`;
  return (
    <svg className="target-bar" width="100%" height={HEIGHT} aria-hidden="true">
      <rect y={TOP} width="100%" height={BAR} rx={2} fill="var(--track)" />
      {to > from && <rect x={at(from)} y={TOP} width={at(to - from)} height={BAR} fill="var(--band)" />}
      <rect data-part="value" y={TOP} width={at(value)} height={BAR} rx={2} fill="var(--food)" />
      {(to > from ? [from, to] : [to]).map((edge) => (
        // The gap around a line keeps it visible where all colours are red.
        <g key={edge}>
          <line x1={at(edge)} x2={at(edge)} y1={0} y2={HEIGHT} stroke="var(--surface)" strokeWidth={to > from ? 2 : 5} />
          {to === from && <line x1={at(edge)} x2={at(edge)} y1={0} y2={HEIGHT} stroke="var(--ink)" strokeWidth={2} />}
        </g>
      ))}
    </svg>
  );
}

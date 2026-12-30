import type { Estimate } from '../../types/quality.ts';
import { showsRange } from '../energy/format.ts';

const HEIGHT = 14;
const BAR = 8;
const TOP = (HEIGHT - BAR) / 2;

/** `food` is the colour of the area; the macros have colours of their own, for bars only: no text and no button (design step 2, §5). */
const COLOURS = {
  food: { fill: 'var(--food)' },
  protein: { fill: 'var(--macro-protein)' },
  carbs: { fill: 'var(--macro-carbs)', edge: 'var(--macro-carbs-edge)' },
  fat: { fill: 'var(--macro-fat)', edge: 'var(--macro-fat-edge)' },
  fibre: { fill: 'var(--macro-fibre)' },
} as const satisfies Record<string, { fill: string; edge?: string }>;
export type BarColour = keyof typeof COLOURS;

interface Props {
  value: number;
  target: Estimate<number>;
  colour: BarColour;
}

/**
 * How much against a target: a line, or a zone for a range (design §2). The same
 * colour on both sides of it, because a target is no verdict (AGENTS rule 6).
 * Decoration only; the numbers stand beside it.
 */
export function TargetBar({ value, target, colour }: Props) {
  const { fill, edge }: { fill: string; edge?: string } = COLOURS[colour];
  const [from, to] = target.range && showsRange(target) ? target.range : [target.value, target.value];
  const end = Math.max(to * 1.15, value, 1);
  const at = (v: number) => `${String((100 * v) / end)}%`;
  return (
    <svg className="target-bar" width="100%" height={HEIGHT} aria-hidden="true">
      <rect y={TOP} width="100%" height={BAR} rx={2} fill="var(--track)" />
      {to > from && <rect x={at(from)} y={TOP} width={at(to - from)} height={BAR} fill="var(--band)" />}
      {/* A drawing of its own cuts off the outer half of the edge, so 1 px stays inside the bar, and at 0 nothing is drawn. */}
      <svg data-part="value" y={TOP} width={at(value)} height={BAR}>
        <rect width="100%" height={BAR} rx={2} fill={fill} {...(edge !== undefined && { stroke: edge, strokeWidth: 2 })} />
      </svg>
      {(to > from ? [from, to] : [to]).map((mark) => (
        // The gap around a line keeps it visible where all colours are red.
        <g key={mark}>
          <line x1={at(mark)} x2={at(mark)} y1={0} y2={HEIGHT} stroke="var(--surface)" strokeWidth={to > from ? 2 : 5} />
          {to === from && <line x1={at(mark)} x2={at(mark)} y1={0} y2={HEIGHT} stroke="var(--ink)" strokeWidth={2} />}
        </g>
      ))}
    </svg>
  );
}

import { useId } from 'react';
import type { FoodWeekDay } from '../../adapters/food/week-view.ts';
import { barParts, type BarPart } from './dayBarModel.ts';

/** Of the bars, px: the highest day or target of the week. */
const SPACE = 52;
/** Above it, for the line on top of an incomplete day. */
const HEAD = 4;
const HEIGHT = HEAD + SPACE;
const WIDTH = 34;
const BAR = 24;
const LEFT = (WIDTH - BAR) / 2;

/** The colours of the macros are for bars only: no text and no button (design step 2, §5). */
const COLOURS: Readonly<Record<Exclude<BarPart, 'rest'>, { fill: string; edge?: string }>> = {
  protein: { fill: 'var(--macro-protein)' },
  carbs: { fill: 'var(--macro-carbs)', edge: 'var(--macro-carbs-edge)' },
  fat: { fill: 'var(--macro-fat)', edge: 'var(--macro-fat-edge)' },
  fibre: { fill: 'var(--macro-fibre)' },
};
const REST = 'var(--macro-rest)';

interface Props {
  day: FoodWeekDay;
  /** The top of the scale: the highest day or target of the week. */
  maxKcal: number;
}

/** The kcal of a day, made up of the macros from the bottom, with its target as a line. Decoration only; the words stand on its button. */
export function DayBar({ day: { split, eaten, target }, maxKcal }: Props) {
  const stripes = useId();
  /** px above the base line. */
  const heightOf = (kcal: number) => (maxKcal > 0 ? (kcal / maxKcal) * SPACE : 0);
  const drawn = split ? barParts(split, heightOf(split.kcal)) : [];
  const last = drawn.at(-1);
  const top = last ? last.bottom + last.height : 0;
  return (
    <svg className="day-bar" width={WIDTH} height={HEIGHT} viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`} aria-hidden="true">
      <pattern id={stripes} width={4} height={4} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width={1.25} height={4} fill={REST} />
      </pattern>
      {/* No colour changes above it: a target is no verdict (AGENTS rule 6). */}
      {target && <rect data-part="target" y={HEIGHT - heightOf(target.value) - 1} width={WIDTH} height={2} fill="var(--ink)" />}
      {/* The gap around the bar keeps the line apart where all colours are red. */}
      {top > 0 && <rect x={LEFT - 1} y={HEIGHT - top - 1} width={BAR + 2} height={top + 1} fill="var(--surface)" />}
      {drawn.map(({ part, bottom, height }) => {
        // A thin rest has only the stripes: with its edge it would be a line like fibre.
        const { fill, edge } = part === 'rest' ? { fill: `url(#${stripes})`, ...(height >= 4 && { edge: REST }) } : COLOURS[part];
        // The edge is drawn inside the part.
        const inset = edge === undefined ? 0 : 0.5;
        return (
          <rect
            key={part}
            data-part={part}
            data-height={height}
            x={LEFT + inset}
            y={HEIGHT - bottom - height + inset}
            width={BAR - 2 * inset}
            height={height - 2 * inset}
            rx={Math.min(4, height / 2) - inset}
            fill={fill}
            {...(edge !== undefined && { stroke: edge, strokeWidth: 1 })}
          />
        );
      })}
      {eaten.isAtLeast && (
        <line
          data-part="at-least"
          x1={LEFT}
          x2={LEFT + BAR}
          y1={HEIGHT - top - 2.5}
          y2={HEIGHT - top - 2.5}
          stroke="var(--ink-2)"
          strokeWidth={1.5}
          strokeDasharray="6 3"
        />
      )}
    </svg>
  );
}

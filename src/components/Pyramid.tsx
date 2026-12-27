import type { DayMarkArea } from '../adapters/day-marks.ts';

const COLOUR: Record<DayMarkArea, string> = { food: 'var(--food)', training: 'var(--train)', body: 'var(--body)' };

const WIDTH = 32;
const STEP = 4;
const GAP = 1.5;

interface Props {
  /** From the base up: as many steps as there are areas. */
  steps: readonly { area: DayMarkArea; logged: boolean }[];
}

/** The mark of a day: a coloured step is logged, a pale one is not. Decoration only; the words stand on its button. */
export function Pyramid({ steps }: Props) {
  const height = steps.length * (STEP + GAP) - GAP;
  return (
    <svg className="pyramid" width={WIDTH} height={height} viewBox={`0 0 ${String(WIDTH)} ${String(height)}`} aria-hidden="true">
      {steps.map(({ area, logged }, i) => {
        const width = (WIDTH * (steps.length - i)) / steps.length;
        return (
          <rect
            key={area}
            data-logged={logged}
            x={(WIDTH - width) / 2}
            y={height - STEP - i * (STEP + GAP)}
            width={width}
            height={STEP}
            rx={1}
            fill={logged ? COLOUR[area] : 'var(--track)'}
          />
        );
      })}
    </svg>
  );
}

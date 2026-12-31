import type { Estimate } from '../../types/quality.ts';
import { fmtTarget } from '../energy/format.ts';
import { TargetBar, type BarColour } from '../today/TargetBar.tsx';
import type { LeftText } from './leftText.ts';

export interface NutrientRowProps {
  label: string;
  colour: BarColour;
  unit: string;
  /** For the bar; 0 where nothing is known. */
  value: number;
  eaten: string;
  target: Estimate<number> | undefined;
  /** Null: the row says what was eaten. */
  left: LeftText | null;
  note: string | null;
}

/** One line: the word, the bar and its numbers. */
export function NutrientRow({ label, colour, unit, value, eaten, target, left, note }: NutrientRowProps) {
  return (
    <li>
      <span>{label}</span> {target ? <TargetBar value={value} target={target} colour={colour} /> : <span />}{' '}
      <span className="numbers">
        {left ? (
          <span>
            {left.before} <strong>{left.number}</strong> {left.after}
          </span>
        ) : (
          <>
            <strong>{eaten}</strong> {target && <span className="detail">of {fmtTarget(target, unit)}</span>}
          </>
        )}
      </span>
      {note !== null && <> <span className="detail note">{note}</span></>}
    </li>
  );
}

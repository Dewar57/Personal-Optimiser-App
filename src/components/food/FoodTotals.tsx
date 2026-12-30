import { useRef } from 'react';
import type { FoodDayView } from '../../adapters/food/day-view.ts';
import { changeFoodNumbers, useFoodNumbers } from '../../app/foodNumbers.ts';
import { ATWATER_KCAL_PER_G, type NutrientTotal } from '../../engines/nutrition/foodMath.ts';
import type { Estimate } from '../../types/quality.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import { isPresent } from '../../types/quality.ts';
import { Card } from '../Card.tsx';
import { dayText } from '../dateText.ts';
import { dayTypeNote } from '../energy/dayTypeNote.ts';
import { fmtInt, fmtTarget } from '../energy/format.ts';
import { missingTargetsText } from '../energy/missingTdee.ts';
import { ratedTargets, toRated } from '../energy/ratedTargets.ts';
import { targetNotes } from '../energy/targetNotes.ts';
import { EvidenceText } from '../EvidenceMark.tsx';
import { TargetBar, type BarColour } from '../today/TargetBar.tsx';
import { DrinkLines } from './DrinkLines.tsx';
import { dayKcal, loggedText } from './format.ts';
import { leftText, type LeftText } from './leftText.ts';
import { ThinTotals } from './ThinTotals.tsx';

const WEEK_SPLIT = { name: 'kcal by nutrient', evidence: EVIDENCE.macroEnergy.level, reason: `${EVIDENCE.macroEnergy.sentence}.` };

const NUMBERS = [
  ['eaten', 'Eaten'],
  ['left', 'Left'],
] as const;

/** What the numbers of the card say; a tap changes them, never the bars. */
function NumbersSwitch() {
  const shown = useFoodNumbers();
  return (
    <div className="numbers-switch" role="group" aria-label="Numbers">
      {NUMBERS.map(([id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={shown === id}
          onClick={() => {
            changeFoodNumbers(id);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

interface RowProps {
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
function NutrientRow({ label, colour, unit, value, eaten, target, left, note }: RowProps) {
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

/** The day against its targets, in the same colours on both sides of a target (design step 2, §4). */
export function FoodTotals({ view }: { view: FoodDayView }) {
  const { totals, targets, missing, isToday, date, mark } = view;
  const { entryCount } = totals;
  const { kcal, proteinG, fatG, carbsG, fibreG } = totals.totals;
  const headline = useRef<HTMLParagraphElement>(null);
  const numbers = useFoodNumbers();
  // A past day has nothing left to eat, so it always shows what was eaten (Q12).
  const hasSwitch = targets !== null && isToday;
  const showsLeft = hasSwitch && numbers === 'left';
  const rated = targets && ratedTargets(targets.kcal, targets.nutrition);
  const typeNote = targets && dayTypeNote(targets.trainingDay, isToday);
  const eaten = dayKcal(view);
  const isIncomplete = mark === 'incomplete';
  const alcoholKcal = Math.round(view.split?.alcoholKcal ?? 0);

  const macros: { label: string; colour: BarColour; total: NutrientTotal; target: Estimate<number> | undefined }[] = [
    { label: 'Protein', colour: 'protein', total: proteinG, target: rated?.proteinG?.target },
    { label: 'Carbs', colour: 'carbs', total: carbsG, target: rated?.carbsG?.target },
    { label: 'Fat', colour: 'fat', total: fatG, target: rated?.fatG?.target },
    { label: 'Fibre', colour: 'fibre', total: fibreG, target: rated?.fibreG?.target },
  ];
  const kcalLeft = showsLeft ? leftText(targets.kcal, eaten.value ?? 0, 'kcal', isIncomplete || (!eaten.isFromDayLog && kcal.unknownEntries > 0)) : null;

  const macroRow = ({ label, colour, total, target }: (typeof macros)[number]): RowProps => {
    const isKnown = isPresent(total.total);
    const text = loggedText(total, 'g', entryCount);
    // Without food the whole target is left, unless the day log says that something was eaten.
    const hasLeft = isKnown || (entryCount === 0 && !eaten.isFromDayLog);
    return {
      label,
      colour,
      unit: 'g',
      value: total.total.value ?? 0,
      eaten: text,
      target,
      left:
        showsLeft && target && hasLeft
          ? leftText(target, total.total.value ?? 0, 'g', isIncomplete || eaten.isFromDayLog || total.unknownEntries > 0)
          : null,
      note: isKnown && total.unknownEntries > 0 ? `Logged: not known for ${String(total.unknownEntries)} of ${String(entryCount)} entries` : null,
    };
  };
  const rows: RowProps[] = [
    { label: 'Energy', colour: 'food', unit: 'kcal', value: eaten.value ?? 0, eaten: eaten.text, target: targets?.kcal, left: kcalLeft, note: null },
    ...macros.map(macroRow),
  ];
  const shown = rated && [rated.energy, rated.proteinG, rated.carbsG, rated.fatG, rated.fibreG].filter((t) => t !== undefined);
  const protein = isPresent(proteinG.total) ? `${loggedText(proteinG, 'g', entryCount)} protein` : 'protein not known';
  const thin = [`${eaten.text}${targets ? ` of ${fmtInt(targets.kcal.value)}` : ''} kcal`, ...(entryCount > 0 ? [protein] : [])].join(' · ');
  return (
    <Card size="lead" label="Totals">
      <h3 className="only-read">Totals</h3>
      <div className="totals-head">
        <p className="headline" ref={headline}>
          {kcalLeft ? (
            <>
              {kcalLeft.before} <strong>{kcalLeft.number}</strong> {kcalLeft.after}
            </>
          ) : (
            <>
              <strong>{eaten.text}</strong> kcal eaten
            </>
          )}
        </p>
        {hasSwitch && <NumbersSwitch />}
      </div>
      {eaten.note !== null && <p className="detail">{eaten.note}</p>}
      <ul className="nutrients" aria-label="Energy and nutrients">
        {rows.map((r) => (
          <NutrientRow key={r.label} {...r} />
        ))}
      </ul>
      {shown && (
        <p className="detail">
          {targetNotes(shown)} · <EvidenceText of={shown.map(toRated)} />
        </p>
      )}
      <p className="detail">
        {isPresent(kcal.total) && `Logged totals are ${kcal.total.quality}, like the weakest entry (at best estimated). `}
        {targets === null && missingTargetsText(missing, isToday)}
        {targets !== null && !isToday && `Targets are for ${dayText(date)}, from what was logged up to then and the goal of that day.`}
        {typeNote !== null && ` ${typeNote}`}
      </p>
      <p className="detail">
        In the week above, from the bottom: protein, carbs, fat, fibre. Striped: energy that no nutrient explains
        {alcoholKcal > 0 && `, on this day about ${fmtInt(alcoholKcal)} kcal of it from alcohol (${String(ATWATER_KCAL_PER_G.alcoholG)} kcal per g)`}
        {' · '}
        <EvidenceText of={[WEEK_SPLIT]} />
      </p>
      <DrinkLines view={view} />
      <ThinTotals below={headline} text={thin} />
    </Card>
  );
}

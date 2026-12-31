import type { FoodDayView } from '../../adapters/food/day-view.ts';
import type { NutrientTotal } from '../../engines/nutrition/foodMath.ts';
import type { Estimate } from '../../types/quality.ts';
import { AreaIcon, Card } from '../Card.tsx';
import { fmtInt, fmtTarget } from '../energy/format.ts';
import { dayKcal, loggedText } from '../food/format.ts';
import { FoodInfo } from '../food/FoodInfo.tsx';
import { Icon } from '../icons.tsx';
import { missingTargetsText } from '../energy/missingTdee.ts';
import { ratedTargets, toRated } from '../energy/ratedTargets.ts';
import { targetNotes } from '../energy/targetNotes.ts';
import { EvidenceText } from '../EvidenceMark.tsx';
import { TargetBar, type BarColour } from './TargetBar.tsx';

interface MacroProps {
  name: string;
  colour: BarColour;
  total: NutrientTotal;
  target: Estimate<number> | undefined;
  entryCount: number;
}

function Macro({ name, colour, total, target, entryCount }: MacroProps) {
  return (
    <li>
      <span className="detail">{name}</span>
      {target && <TargetBar value={total.total.value ?? 0} target={target} colour={colour} />}
      <strong>{loggedText(total, 'g', entryCount)}</strong> {target && <span className="detail">of {fmtTarget(target, 'g')}</span>}
    </li>
  );
}

/** What was eaten on the day, against its targets when there are any. */
export function FoodCard({ view }: { view: FoodDayView }) {
  const { totals, targets, missing, isToday } = view;
  const { proteinG, carbsG, fatG } = totals.totals;
  const nutrition = targets?.nutrition ?? null;
  const rated = targets && ratedTargets(targets.kcal, nutrition);
  const shown = rated && [rated.energy, rated.proteinG, rated.carbsG, rated.fatG].filter((t) => t !== undefined);
  const eaten = dayKcal(view);
  const macros = [
    { name: 'Protein', colour: 'protein', total: proteinG, target: nutrition?.proteinG },
    { name: 'Carbs', colour: 'carbs', total: carbsG, target: nutrition?.carbsG },
    { name: 'Fat', colour: 'fat', total: fatG, target: nutrition?.fatG },
  ] as const;
  return (
    <Card
      size="lead"
      title="Food"
      icon={<AreaIcon name="food" />}
      action={
        <>
          <FoodInfo view={view} shown={shown} />
          <a className="round-button" href="#/food/add" aria-label="Add food">
            <Icon name="plus" />
          </a>
        </>
      }
    >
      <p className="headline">
        <strong>{eaten.text}</strong> {targets ? `of ${fmtInt(targets.kcal.value)} kcal` : 'kcal eaten'}
      </p>
      {eaten.note !== null && <p className="detail">{eaten.note}</p>}
      {targets && <TargetBar value={eaten.value ?? 0} target={targets.kcal} colour="food" />}
      <ul className="macros">
        {macros.map((m) => (
          <Macro key={m.name} {...m} entryCount={totals.entryCount} />
        ))}
      </ul>
      {shown === null ? (
        <p className="detail">{missingTargetsText(missing, isToday)}</p>
      ) : (
        <p className="detail">
          {targetNotes(shown, true)} · <EvidenceText of={shown.map(toRated)} />
        </p>
      )}
    </Card>
  );
}

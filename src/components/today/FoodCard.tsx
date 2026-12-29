import type { FoodDayView } from '../../adapters/food/day-view.ts';
import { LOW_DAY_KCAL } from '../../engines/nutrition/foodIntake.ts';
import type { NutrientTotal } from '../../engines/nutrition/foodMath.ts';
import type { Estimate } from '../../types/quality.ts';
import { AreaIcon, Card } from '../Card.tsx';
import { fmtInt, fmtTarget } from '../energy/format.ts';
import { loggedText } from '../food/format.ts';
import { Icon } from '../icons.tsx';
import { missingTargetsText } from '../energy/missingTdee.ts';
import { ratedTargets, toRated } from '../energy/ratedTargets.ts';
import { targetNotes } from '../energy/targetNotes.ts';
import { EvidenceText } from '../EvidenceMark.tsx';
import { TargetBar } from './TargetBar.tsx';

function Macro({ name, total, target, entryCount }: { name: string; total: NutrientTotal; target: Estimate<number> | undefined; entryCount: number }) {
  return (
    <li>
      <span className="detail">{name}</span>
      {target && <TargetBar value={total.total.value ?? 0} target={target} />}
      <strong>{loggedText(total, 'g', entryCount)}</strong> {target && <span className="detail">of {fmtTarget(target, 'g')}</span>}
    </li>
  );
}

/** What was eaten on the day, against its targets when there are any. */
export function FoodCard({ view }: { view: FoodDayView }) {
  const { totals, targets, missing, isToday, count, intakeKcal } = view;
  const { kcal, proteinG, carbsG, fatG } = totals.totals;
  const nutrition = targets?.nutrition ?? null;
  const rated = targets && ratedTargets(targets.kcal, nutrition);
  const shown = rated && [rated.energy, rated.proteinG, rated.carbsG, rated.fatG].filter((t) => t !== undefined);
  // Without food, or with a low day that is not marked complete, the kcal typed into the day log in December are what was eaten.
  const isFromDayLog = count === 'dayLog' && intakeKcal.value !== null;
  const eaten = isFromDayLog ? fmtInt(intakeKcal.value) : loggedText(kcal, '', totals.entryCount).trim();
  const macros = [
    { name: 'Protein', total: proteinG, target: nutrition?.proteinG },
    { name: 'Carbs', total: carbsG, target: nutrition?.carbsG },
    { name: 'Fat', total: fatG, target: nutrition?.fatG },
  ];
  return (
    <Card
      size="lead"
      title="Food"
      icon={<AreaIcon name="food" />}
      action={
        <a className="round-button" href="#/food/add" aria-label="Add food">
          <Icon name="plus" />
        </a>
      }
    >
      <p className="headline">
        <strong>{eaten}</strong> {targets ? `of ${fmtInt(targets.kcal.value)} kcal` : 'kcal eaten'}
      </p>
      {isFromDayLog && <p className="detail">From the day log; {totals.entryCount === 0 ? 'no food is logged' : `the food logged is under ${String(LOW_DAY_KCAL)} kcal`}.</p>}
      {targets && <TargetBar value={(isFromDayLog ? intakeKcal.value : kcal.total.value) ?? 0} target={targets.kcal} />}
      <ul className="macros">
        {macros.map((m) => (
          <Macro key={m.name} {...m} entryCount={totals.entryCount} />
        ))}
      </ul>
      {shown === null ? (
        <p className="detail">{missingTargetsText(missing, isToday)}</p>
      ) : (
        <p className="detail">
          {targetNotes(shown, 'drawn')} · <EvidenceText of={shown.map(toRated)} />
        </p>
      )}
    </Card>
  );
}

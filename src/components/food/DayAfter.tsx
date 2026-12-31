import type { FoodDayView } from '../../adapters/food/day-view.ts';
import { isPresent } from '../../types/quality.ts';
import { Card } from '../Card.tsx';
import { ratedTargets, toRated } from '../energy/ratedTargets.ts';
import { targetNotes } from '../energy/targetNotes.ts';
import { EvidenceText } from '../EvidenceMark.tsx';
import { dayKcal, loggedText } from './format.ts';
import { NutrientRow } from './NutrientRow.tsx';

interface Props {
  /** The day with the entry as it is typed now. */
  after: FoodDayView;
  /** The day without the entry. */
  without: FoodDayView;
}

/**
 * Energy and protein of the day with this entry in it, as the Food day will show them (design step 2, §6). Only sums, no advice.
 * What can come and go while typing keeps its place, so that nothing below moves.
 */
export function DayAfter({ after, without }: Props) {
  const { targets, totals } = after;
  const { proteinG } = totals.totals;
  const eaten = dayKcal(after);
  // Food only adds to a day, so one that does not count the day log without this entry never does.
  const dayLogNote = eaten.note ?? dayKcal(without).note;
  const rated = targets && ratedTargets(targets.kcal, targets.nutrition);
  const shown = rated && [rated.energy, rated.proteinG].filter((t) => t !== undefined);
  const inRow = { left: null, note: null };
  return (
    <Card title="The day after this">
      <ul className="nutrients day-after" aria-label="Energy and protein of the day">
        <NutrientRow
          label="Energy"
          colour="food"
          unit="kcal"
          value={eaten.value ?? 0}
          eaten={targets === null && eaten.value !== null ? `${eaten.text} kcal` : eaten.text}
          target={targets?.kcal}
          {...inRow}
        />
        <NutrientRow
          label="Protein"
          colour="protein"
          unit="g"
          value={isPresent(proteinG.total) ? proteinG.total.value : 0}
          eaten={loggedText(proteinG, 'g', totals.entryCount)}
          target={rated?.proteinG?.target}
          {...inRow}
        />
      </ul>
      {dayLogNote !== null && (
        <p className="detail" style={{ visibility: eaten.note === null ? 'hidden' : 'visible' }}>
          {dayLogNote}
        </p>
      )}
      {shown && (
        <p className="detail">
          {targetNotes(shown)} · <EvidenceText of={shown.map(toRated)} />
        </p>
      )}
    </Card>
  );
}

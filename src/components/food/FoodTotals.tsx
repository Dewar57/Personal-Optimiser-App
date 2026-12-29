import type { ReactNode } from 'react';
import type { FoodDayView } from '../../adapters/food/day-view.ts';
import { isPresent } from '../../types/quality.ts';
import { AreaIcon, Card } from '../Card.tsx';
import { dayText } from '../dateText.ts';
import { dayTypeNote } from '../energy/dayTypeNote.ts';
import { fmtInt, fmtTarget } from '../energy/format.ts';
import { missingTargetsText } from '../energy/missingTdee.ts';
import { ratedTargets, toRated } from '../energy/ratedTargets.ts';
import { targetNotes } from '../energy/targetNotes.ts';
import { EvidenceText } from '../EvidenceMark.tsx';
import { DrinkLines } from './DrinkLines.tsx';
import { loggedText } from './format.ts';

const upper = { borderBottom: 'none', paddingBottom: 0 } as const;

/** Day totals next to their targets, in neutral colours on both sides of a target (plan §1); `children`: the status of the day. */
export function FoodTotals({ view, children }: { view: FoodDayView; children: ReactNode }) {
  const { totals, targets, missing, isToday, date } = view;
  const { kcal, proteinG, fatG, carbsG, fibreG } = totals.totals;
  const rated = targets && ratedTargets(targets.kcal, targets.nutrition);
  const typeNote = targets && dayTypeNote(targets.trainingDay, isToday);
  const rows = [
    { label: 'Protein', total: proteinG, rated: rated?.proteinG },
    { label: 'Fat', total: fatG, rated: rated?.fatG },
    { label: 'Carbohydrate', total: carbsG, rated: rated?.carbsG },
    { label: 'Fibre', total: fibreG, rated: rated?.fibreG },
  ];
  const shown = rated && [rated.energy, ...rows.flatMap((r) => (r.rated ? [r.rated] : []))];
  return (
    <Card size="lead" title="Totals" icon={<AreaIcon name="food" />}>
      <p className="headline">
        <strong>{loggedText(kcal, '', totals.entryCount).trim()}</strong> {targets ? `of ${fmtInt(targets.kcal.value)} kcal` : 'kcal eaten'}
      </p>
      <table className="totals">
        <thead>
          <tr>
            <th scope="col">Nutrient</th>
            <th scope="col">Logged</th>
            <th scope="col">Target</th>
          </tr>
        </thead>
        {rows.map(({ label, total, rated: target }) => {
          const isLacking = isPresent(total.total) && total.unknownEntries > 0;
          const cell = isLacking ? upper : undefined;
          return (
            <tbody key={label} aria-label={label}>
              <tr>
                <th scope="row" style={cell}>
                  {label}
                </th>
                <td style={cell}>{loggedText(total, 'g', totals.entryCount)}</td>
                <td style={cell}>{target ? fmtTarget(target.target, 'g') : '–'}</td>
              </tr>
              {isLacking && (
                <tr>
                  <td colSpan={3} className="detail" style={{ paddingTop: 0, whiteSpace: 'normal' }}>
                    Logged: not known for {total.unknownEntries} of {totals.entryCount} entries
                  </td>
                </tr>
              )}
            </tbody>
          );
        })}
      </table>
      {shown && (
        <p className="detail">
          {targetNotes(shown, 'written')} · <EvidenceText of={shown.map(toRated)} />
        </p>
      )}
      <p className="detail">
        {isPresent(kcal.total) && `Logged totals are ${kcal.total.quality}, like the weakest entry (at best estimated). `}
        {targets === null && missingTargetsText(missing, isToday)}
        {targets !== null && !isToday && `Targets are for ${dayText(date)}, from what was logged up to then and the goal of that day.`}
        {typeNote !== null && ` ${typeNote}`}
      </p>
      <DrinkLines view={view} />
      {children}
    </Card>
  );
}

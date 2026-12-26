import type { FoodDayView } from '../../adapters/food/day-view.ts';
import type { NutrientTotal } from '../../engines/nutrition/foodMath.ts';
import { isPresent, type Estimate } from '../../types/quality.ts';
import { dayTypeNote } from '../energy/dayTypeNote.ts';
import { fmtInt, fmtTarget, showsRange } from '../energy/format.ts';
import { RANGE_KIND_TEXT } from '../rangeKind.ts';
import { dayText } from '../dateText.ts';

/** A sum with entries that do not state the value is a lower bound (rule 3). */
function loggedText({ total, unknownEntries }: NutrientTotal, unit: string, entryCount: number): string {
  if (entryCount === 0) return '–';
  if (!isPresent(total)) return 'not known';
  return `${unknownEntries > 0 ? '≥ ' : ''}${fmtInt(total.value)} ${unit}`;
}

/** What the target's range means, its confidence and evidence, and what the total lacks. */
function notes({ total, unknownEntries }: NutrientTotal, target: Estimate<number> | undefined, entryCount: number): string[] {
  return [
    ...(isPresent(total) && unknownEntries > 0 ? [`Logged: not known for ${unknownEntries} of ${entryCount} entries`] : []),
    ...(target
      ? [
          'Target: ' +
            (target.rangeKind && showsRange(target) ? `${RANGE_KIND_TEXT[target.rangeKind]} · ` : '') +
            `confidence ${target.confidence} · evidence ${target.evidence}`,
        ]
      : []),
  ];
}

const upper = { borderBottom: 'none', paddingBottom: 0 } as const;

/** Day totals next to their targets, in neutral colours on both sides of a target (plan §1). */
export function FoodTotals({ view }: { view: FoodDayView }) {
  const { totals, targets, isToday, date } = view;
  const { kcal, proteinG, fatG, carbsG, fibreG } = totals.totals;
  const nutrition = targets?.nutrition;
  const typeNote = targets && dayTypeNote(targets.trainingDay, isToday);
  const rows = [
    { label: 'Energy', unit: 'kcal', total: kcal, target: targets?.kcal },
    { label: 'Protein', unit: 'g', total: proteinG, target: nutrition?.proteinG },
    { label: 'Fat', unit: 'g', total: fatG, target: nutrition?.fatG },
    { label: 'Carbohydrate', unit: 'g', total: carbsG, target: nutrition?.carbsG },
    { label: 'Fibre', unit: 'g', total: fibreG, target: nutrition?.fibreG },
  ];
  return (
    <section aria-labelledby="totals-h">
      <h3 id="totals-h">Totals</h3>
      <table style={{ width: '100%' }}>
        <thead>
          <tr>
            <th scope="col">Nutrient</th>
            <th scope="col">Logged</th>
            <th scope="col">Target</th>
          </tr>
        </thead>
        {rows.map(({ label, unit, total, target }) => {
          const lines = notes(total, target, totals.entryCount);
          const cell = lines.length > 0 ? upper : undefined;
          return (
            <tbody key={label} aria-label={label}>
              <tr>
                <th scope="row" style={cell}>
                  {label}
                </th>
                <td style={cell}>{loggedText(total, unit, totals.entryCount)}</td>
                <td style={cell}>{target ? fmtTarget(target, unit) : '–'}</td>
              </tr>
              {lines.length > 0 && (
                <tr>
                  <td colSpan={3} className="muted" style={{ paddingTop: 0, fontSize: '0.8rem', whiteSpace: 'normal' }}>
                    {lines.map((line) => (
                      <div key={line}>{line}</div>
                    ))}
                  </td>
                </tr>
              )}
            </tbody>
          );
        })}
      </table>
      <p className="muted" style={{ fontSize: '0.85rem' }}>
        {isPresent(kcal.total) && `Logged totals are ${kcal.total.quality}, like the weakest entry (at best estimated). `}
        {targets === null && 'Targets appear once there is a TDEE estimate.'}
        {targets !== null &&
          (isToday ? (
            <>
              The basis of each target is on the <a href="#/energy">Energy tab</a>.
            </>
          ) : (
            `Targets are for ${dayText(date)}, from what was logged up to then and the goal of that day.`
          ))}
        {typeNote !== null && ` ${typeNote}`}
      </p>
    </section>
  );
}

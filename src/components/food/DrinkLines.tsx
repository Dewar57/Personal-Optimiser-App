import type { DrinkTotal, FoodDayView } from '../../adapters/food/day-view.ts';
import { fmtInt } from '../energy/format.ts';
import { CaffeineReference } from './CaffeineReference.tsx';

/** "2 × Pivo 12°, Víno bílé": each name once, in the order of the day. */
function namesText(names: readonly string[]): string {
  return [...new Set(names)]
    .map((name) => {
      const count = names.filter((n) => n === name).length;
      return count === 1 ? name : `${String(count)} × ${name}`;
    })
    .join(', ');
}

const countText = (count: number, one: string, more: string): string => `${String(count)} ${count === 1 ? one : more}`;

/** The amount with its quality, the entries it comes from, and those that do not state it: logged in ml, or a supplement. */
function amountText({ total, from, notKnownFor, notKnownSupplements }: DrinkTotal, unit: string): string {
  const notKnown = [
    ...(notKnownFor.length > 0 ? [`${countText(notKnownFor.length, 'entry', 'entries')} in ml: ${namesText(notKnownFor)}`] : []),
    ...(notKnownSupplements.length > 0
      ? [`${countText(notKnownSupplements.length, 'supplement', 'supplements')}: ${namesText(notKnownSupplements)}`]
      : []),
  ];
  return (
    `${notKnown.length > 0 ? '≥ ' : ''}${fmtInt(total.value)} ${unit} · ${total.quality} · from ${namesText(from)}` +
    (notKnown.length > 0 ? `. Not known for ${notKnown.join(', and for ')}` : '')
  );
}

/**
 * The alcohol and the caffeine of the day, each only on a day that has some
 * (M3g plan §4.2). Without a limit or a judgement; old units stay units.
 */
export function DrinkLines({ view: { alcohol, caffeine, oldAlcoholUnits } }: { view: FoodDayView }) {
  return (
    <>
      {alcohol && (
        <p>
          <strong>Alcohol</strong> {amountText(alcohol, 'g')}
        </p>
      )}
      {oldAlcoholUnits !== null && (
        <p>
          <strong>Alcohol units</strong> {oldAlcoholUnits} · logged earlier, not converted to grams
        </p>
      )}
      {caffeine && (
        <p>
          <strong>Caffeine</strong> {amountText(caffeine, 'mg')}
          <br />
          <span className="detail">
            <CaffeineReference />
          </span>
        </p>
      )}
    </>
  );
}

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

/** The amount with its quality, the entries it comes from, and those logged in ml that do not state it. */
function amountText({ total, from, notKnownFor }: DrinkTotal, unit: string): string {
  const isLowerBound = notKnownFor.length > 0;
  const count = `${String(notKnownFor.length)} ${notKnownFor.length === 1 ? 'entry' : 'entries'}`;
  return (
    `${isLowerBound ? '≥ ' : ''}${fmtInt(total.value)} ${unit} · ${total.quality} · from ${namesText(from)}` +
    (isLowerBound ? `. Not known for ${count} in ml: ${namesText(notKnownFor)}` : '')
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

import type { FoodDayMeal } from '../../adapters/food/day-view.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { isPresent } from '../../types/quality.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { Icon } from '../icons.tsx';
import { entryParts, loggedText } from './format.ts';

function EntryRow({ entry }: { entry: FoodEntry }) {
  const { amount, kcal, protein, caffeine, quality } = entryParts(entry);
  return (
    <Row
      title={entry.name}
      detail={[entry.time ?? 'no time', ...amount, quality, ...caffeine].join(' · ')}
      value={
        <>
          <span className="entry-kcal">{kcal}</span> {protein}
        </>
      }
      href={`#/food/entry/${entry.id}`}
    />
  );
}

/** "380 kcal · ≥ 36 g protein". */
function sumText({ totals: { entryCount, totals } }: FoodDayMeal): string {
  if (entryCount === 0) return 'nothing yet';
  const protein = isPresent(totals.proteinG.total) ? `${loggedText(totals.proteinG, 'g', entryCount)} protein` : 'protein not known';
  return `${loggedText(totals.kcal, 'kcal', entryCount)} · ${protein}`;
}

/** One card per meal, also an empty one, with its sums and its own + (design step 2, §4); a tap on an entry opens it (Q35). */
export function MealList({ meals }: { meals: readonly FoodDayMeal[] }) {
  return meals.map((meal) => (
    <Card
      key={meal.id}
      title={meal.name}
      detail={sumText(meal)}
      action={
        meal.isInSettings && (
          <a className="round-button" href={`#/food/add/${meal.id}`} aria-label={`Add to ${meal.name}`}>
            <Icon name="plus" />
          </a>
        )
      }
    >
      {meal.entries.length > 0 && (
        <RowList>
          {meal.entries.map((e) => (
            <EntryRow key={e.id} entry={e} />
          ))}
        </RowList>
      )}
    </Card>
  ));
}

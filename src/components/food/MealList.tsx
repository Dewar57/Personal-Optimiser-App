import type { FoodMealGroup } from '../../adapters/food/day-view.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { entryValues } from './format.ts';

function EntryRow({ entry }: { entry: FoodEntry }) {
  const details = [entry.time ?? 'no time', ...entryValues(entry)];
  return <Row title={entry.name} detail={details.join(' · ')} href={`#/food/entry/${entry.id}`} />;
}

/** One card per meal; its entries each with time, amount, kcal, protein and quality (plan §1); a tap opens one (Q35). */
export function MealList({ meals }: { meals: readonly FoodMealGroup[] }) {
  return meals.map((meal) => (
    <Card key={meal.id} title={meal.name}>
      <RowList>
        {meal.entries.map((e) => (
          <EntryRow key={e.id} entry={e} />
        ))}
      </RowList>
    </Card>
  ));
}

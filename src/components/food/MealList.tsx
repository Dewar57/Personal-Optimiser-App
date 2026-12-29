import type { FoodMealGroup } from '../../adapters/food/day-view.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { fmtInt } from '../energy/format.ts';
import { caffeineText, fmtAmount } from './format.ts';

function EntryRow({ entry }: { entry: FoodEntry }) {
  const { id, time, name, amount, unit, drunkOverMin, nutrients, quality } = entry;
  const caffeine = caffeineText(nutrients);
  const details = [
    time ?? 'no time',
    ...(amount !== null && unit !== null ? [`${fmtAmount(amount)} ${unit}`] : []),
    `${fmtInt(nutrients.kcal)} kcal`,
    nutrients.proteinG === null ? 'protein not known' : `${fmtInt(nutrients.proteinG)} g protein`,
    ...(caffeine === null ? [] : [drunkOverMin === undefined ? caffeine : `${caffeine} over ${String(drunkOverMin)} min`]),
    quality,
  ];
  return <Row title={name} detail={details.join(' · ')} href={`#/food/entry/${id}`} />;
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

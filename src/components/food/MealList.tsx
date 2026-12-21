import type { FoodMealGroup } from '../../adapters/food/day-view.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { fmtInt } from '../energy/format.ts';

const fmtAmount = (amount: number): string => amount.toLocaleString('en', { maximumFractionDigits: 1 });

function EntryRow({ entry }: { entry: FoodEntry }) {
  const { time, name, amount, unit, nutrients, quality } = entry;
  const details = [
    ...(amount !== null && unit !== null ? [`${fmtAmount(amount)} ${unit}`] : []),
    `${fmtInt(nutrients.kcal)} kcal`,
    nutrients.proteinG === null ? 'protein not known' : `${fmtInt(nutrients.proteinG)} g protein`,
    quality,
  ];
  return (
    <li style={{ display: 'flex', gap: '0.75rem', padding: '0.4rem 0', borderBottom: '1px solid var(--grid)' }}>
      <span className="muted" style={{ flex: '0 0 3.5rem', fontVariantNumeric: 'tabular-nums' }}>
        {time ?? 'no time'}
      </span>
      <span style={{ overflowWrap: 'anywhere' }}>
        {name}
        <span className="muted" style={{ display: 'block', fontSize: '0.85rem' }}>
          {details.join(' · ')}
        </span>
      </span>
    </li>
  );
}

/** Entries of the day by meal, each with its time, amount, kcal, protein and quality (plan §1). */
export function MealList({ meals }: { meals: readonly FoodMealGroup[] }) {
  return meals.map((meal) => (
    <section key={meal.id} aria-label={meal.name}>
      <h3>{meal.name}</h3>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {meal.entries.map((e) => (
          <EntryRow key={e.id} entry={e} />
        ))}
      </ul>
    </section>
  ));
}

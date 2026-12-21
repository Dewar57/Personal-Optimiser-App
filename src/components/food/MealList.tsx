import type { FoodMealGroup } from '../../adapters/food/day-view.ts';
import type { FoodEntry } from '../../storage/schema/food.ts';
import { fmtInt } from '../energy/format.ts';
import { fmtAmount } from './format.ts';

function EntryRow({ entry }: { entry: FoodEntry }) {
  const { id, time, name, amount, unit, nutrients, quality } = entry;
  const details = [
    ...(amount !== null && unit !== null ? [`${fmtAmount(amount)} ${unit}`] : []),
    `${fmtInt(nutrients.kcal)} kcal`,
    nutrients.proteinG === null ? 'protein not known' : `${fmtInt(nutrients.proteinG)} g protein`,
    quality,
  ];
  return (
    <li style={{ borderBottom: '1px solid var(--grid)' }}>
      <a
        href={`#/food/entry/${id}`}
        style={{
          display: 'flex',
          gap: '0.75rem',
          padding: '0.4rem 0',
          minHeight: '44px',
          boxSizing: 'border-box',
          color: 'inherit',
          textDecoration: 'none',
        }}
      >
        <span className="muted" style={{ flex: '0 0 3.5rem', fontVariantNumeric: 'tabular-nums' }}>
          {time ?? 'no time'}
        </span>
        <span style={{ overflowWrap: 'anywhere' }}>
          <span style={{ textDecoration: 'underline' }}>{name}</span>
          <span className="muted" style={{ display: 'block', fontSize: '0.85rem' }}>
            {details.join(' · ')}
          </span>
        </span>
      </a>
    </li>
  );
}

/** Entries of the day by meal, each with its time, amount, kcal, protein and quality (plan §1); a tap opens it (Q35). */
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

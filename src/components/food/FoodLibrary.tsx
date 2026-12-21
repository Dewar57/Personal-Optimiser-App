import { useMemo, useState } from 'react';
import { buildFoodSearchIndex, foodUse, searchFoods } from '../../adapters/food/search.ts';
import { navigate } from '../../app/useHashRoute.ts';
import { useFoods } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodRepo } from '../../storage/repos/foodRepo.ts';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { BASIS_UNIT } from '../../types/food.ts';
import { fmtInt } from '../energy/format.ts';
import { FOOD_SOURCE_LABELS, row } from './format.ts';

/** Most foods shown at once: the library can hold a few thousand (plan §3). */
const MAX_SHOWN = 50;

interface RowProps {
  food: Food;
  onFavourite: () => void;
  onArchive: () => void;
}

function FoodRow({ food, onFavourite, onArchive }: RowProps) {
  const details = [
    ...(food.brand ? [food.brand] : []),
    `${fmtInt(food.nutrients.kcal)} kcal per 100 ${BASIS_UNIT[food.basis]}`,
    `${FOOD_SOURCE_LABELS[food.source]}, ${food.quality}`,
    ...(food.archived ? ['archived'] : []),
  ];
  return (
    <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0', borderBottom: '1px solid var(--grid)' }}>
      <span style={{ flex: '1 1 0', minWidth: 0, overflowWrap: 'anywhere' }}>
        <a
          href={`#/food/${food.kind === 'recipe' ? 'recipe' : 'edit'}/${food.id}`}
          style={{ display: 'inline-block', padding: '0.6rem 0', color: 'inherit' }}
        >
          {food.name}
        </a>
        <span className="muted" style={{ display: 'block', fontSize: '0.85rem' }}>
          {details.join(' · ')}
        </span>
      </span>
      <button type="button" aria-label={`Favourite ${food.name}`} aria-pressed={food.favourite} onClick={onFavourite}>
        {food.favourite ? '★' : '☆'}
      </button>
      <button type="button" aria-label={`${food.archived ? 'Unarchive' : 'Archive'} ${food.name}`} onClick={onArchive}>
        {food.archived ? 'Unarchive' : 'Archive'}
      </button>
    </li>
  );
}

interface Props {
  db: PoeDb;
  entries: readonly FoodEntry[];
  /** The current local date, for ranking results by use. */
  today: string;
  /** Kept by the Food tab, so the search is still there after editing a food. */
  query: string;
  onQuery: (query: string) => void;
}

/** `#/food/library`: my foods and recipes (M3d plan §1). */
export function FoodLibrary({ db, entries, today, query, onQuery }: Props) {
  const library = useFoods(db);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const foods = library.status === 'ready' ? library.value : null;

  const index = useMemo(() => buildFoodSearchIndex(foods ?? [], { includeArchived: showArchived }), [foods, showArchived]);
  const use = useMemo(() => foodUse(entries, today), [entries, today]);
  const byName = useMemo(() => {
    const collator = new Intl.Collator('cs');
    return index.map(({ food }) => food).sort((a, b) => collator.compare(a.name, b.name));
  }, [index]);

  if (library.status === 'error') return <p role="alert">Could not read the database.</p>;
  if (foods === null) return <p>Loading…</p>;

  const found = query.trim() === '' ? byName : searchFoods(index, query, use);
  const repo = createFoodRepo(db);
  const run = async (action: () => Promise<void>) => {
    try {
      await action();
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <>
      <h3>Food library</h3>
      <p style={row}>
        <input
          type="search"
          aria-label="Search the library"
          placeholder="Search the library"
          autoComplete="off"
          style={{ flex: '1 1 12rem' }}
          value={query}
          onChange={(e) => {
            onQuery(e.target.value);
          }}
        />
        <button
          type="button"
          onClick={() => {
            navigate('#/food/edit/new');
          }}
        >
          New food
        </button>
        <button
          type="button"
          onClick={() => {
            navigate('#/food/recipe/new');
          }}
        >
          New recipe
        </button>
        <label style={{ display: 'inline-flex', alignItems: 'center', minHeight: '44px', gap: '0.25rem' }}>
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => {
              setShowArchived(e.target.checked);
            }}
          />
          Show archived
        </label>
      </p>
      {error !== null && <p role="alert">{error}</p>}
      <ul aria-label="Foods" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {found.slice(0, MAX_SHOWN).map((f) => (
          <FoodRow
            key={f.id}
            food={f}
            onFavourite={() => void run(() => repo.setFavourite(f.id, !f.favourite))}
            onArchive={() => void run(() => repo.setArchived(f.id, !f.archived))}
          />
        ))}
      </ul>
      <p role="status" className="muted">
        {foods.length === 0 && 'No foods in the library yet.'}
        {foods.length > 0 && found.length === 0 && 'No food found.'}
        {found.length > MAX_SHOWN &&
          `Showing ${String(MAX_SHOWN)} of ${fmtInt(found.length)}. Type to narrow it down.`}
      </p>
      <p>
        <a href="#/food">Back to the day</a>
      </p>
    </>
  );
}

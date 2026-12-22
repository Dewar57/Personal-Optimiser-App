import { useMemo, useState } from 'react';
import { buildAddLists } from '../../adapters/food/add-lists.ts';
import { buildFoodSearchIndex, foodUse, searchFoods } from '../../adapters/food/search.ts';
import { navigate, navigateReplacing } from '../../app/useHashRoute.ts';
import { useFoods } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import type { Food, FoodEntry, FoodSettings } from '../../storage/schema/food.ts';
import { BASIS_UNIT } from '../../types/food.ts';
import { fmtInt } from '../energy/format.ts';
import { mealForTime } from './amountModel.ts';
import { MealChips } from './EntryFields.tsx';
import { NO_MEAL, row } from './format.ts';

/** Most search results shown at once, so a one-letter query stays fast on a phone. */
const MAX_RESULTS = 30;

/** A picked meal goes along in the address (Q40); one from the clock does not, so it still follows the time. */
const withMeal = (path: string, meal: string | null) => (meal === null ? path : `${path}/${meal}`);

function FoodLinks({ foods, meal }: { foods: readonly Food[]; meal: string | null }) {
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
      {foods.map((f) => (
        <li key={f.id} style={{ borderBottom: '1px solid var(--grid)' }}>
          <a
            href={withMeal(`#/food/amount/${f.id}`, meal)}
            style={{
              display: 'block',
              padding: '0.4rem 0',
              minHeight: '44px',
              boxSizing: 'border-box',
              color: 'inherit',
              textDecoration: 'none',
              overflowWrap: 'anywhere',
            }}
          >
            <span style={{ textDecoration: 'underline' }}>{f.name}</span>
            <span className="muted" style={{ display: 'block', fontSize: '0.85rem' }}>
              {[...(f.brand ? [f.brand] : []), `${fmtInt(f.nutrients.kcal)} kcal per 100 ${BASIS_UNIT[f.basis]}`, f.quality].join(
                ' · ',
              )}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function FoodSection({ title, foods, meal }: { title: string; foods: readonly Food[]; meal: string | null }) {
  if (foods.length === 0) return null;
  return (
    <section aria-label={title}>
      <h3>{title}</h3>
      <FoodLinks foods={foods} meal={meal} />
    </section>
  );
}

interface Props {
  db: PoeDb;
  entries: readonly FoodEntry[];
  settings: FoodSettings;
  /** The day being logged, and the current one. */
  date: string;
  today: string;
  /** The current clock time; null on a past day (Q39). */
  time: string | null;
  /** The meal picked here, from the address; null follows the clock (Q40). */
  picked: string | null;
}

/** `#/food/add`: every way to log something (M3d plan §1; Q40, Q41). */
export function AddFood({ db, entries, settings, date, today, time, picked }: Props) {
  const library = useFoods(db);
  const [query, setQuery] = useState('');
  const foods = library.status === 'ready' ? library.value : null;
  const meal = picked ?? mealForTime(settings, time ?? '');

  const index = useMemo(() => buildFoodSearchIndex(foods ?? []), [foods]);
  const use = useMemo(() => foodUse(entries, today), [entries, today]);
  const lists = useMemo(
    () => buildAddLists({ foods: foods ?? [], entries, meal, today }),
    [foods, entries, meal, today],
  );

  if (library.status === 'error') return <p role="alert">Could not read the database.</p>;
  if (foods === null) return <p>Loading…</p>;

  const searching = query.trim() !== '';
  const results = searching ? searchFoods(index, query, use) : [];
  return (
    <>
      <h3 style={{ marginBottom: '0.25rem' }}>Add food</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        {date}
      </p>
      <MealChips
        settings={settings}
        meal={meal}
        onPick={(id) => {
          // Kept in the address, so the meal is still picked after Back from the amount picker.
          navigateReplacing(`#/food/add/${id}`);
        }}
      />
      <p style={row}>
        <input
          type="search"
          aria-label="Search foods"
          placeholder="Search foods"
          autoComplete="off"
          autoFocus
          style={{ flex: '1 1 12rem' }}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
        />
        <button
          type="button"
          onClick={() => {
            navigate(withMeal('#/food/quick', picked));
          }}
        >
          Quick add
        </button>
        <button
          type="button"
          onClick={() => {
            navigate(withMeal('#/food/scan', picked));
          }}
        >
          Scan
        </button>
      </p>

      {searching ? (
        <section aria-label="Results">
          <FoodLinks foods={results.slice(0, MAX_RESULTS)} meal={picked} />
          <p role="status" className="muted">
            {results.length === 0 && 'No food found.'}
            {results.length > MAX_RESULTS &&
              `Showing ${String(MAX_RESULTS)} of ${fmtInt(results.length)}. Type more to narrow it down.`}
          </p>
          <p>
            <button
              type="button"
              onClick={() => {
                navigate(`#/food/edit/new/${picked ?? NO_MEAL}/${encodeURIComponent(query.trim())}`);
              }}
            >
              New food “{query.trim()}”
            </button>
          </p>
        </section>
      ) : (
        <>
          <FoodSection title="Recent" foods={lists.recent} meal={picked} />
          <FoodSection title="Favourites" foods={lists.favourites} meal={picked} />
          <FoodSection title="My recipes" foods={lists.recipes} meal={picked} />
          {foods.length === 0 && <p className="muted">No foods in the library yet. Type a name to add one; quick add works without a food.</p>}
        </>
      )}
      <p>
        <a href="#/food">Back to the day</a>
      </p>
    </>
  );
}

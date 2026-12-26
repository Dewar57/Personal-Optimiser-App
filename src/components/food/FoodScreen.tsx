import { lazy, Suspense, useEffect, useState } from 'react';
import { navigate, navigateReplacing, useHashSubPath } from '../../app/useHashRoute.ts';
import { buildFoodDayView } from '../../adapters/food/day-view.ts';
import { useDayLogs, useEnergyGoals, useEnergySettings, useFoodLog, useFoodSettings, useWorkoutDates } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createFoodDayRepo } from '../../storage/repos/foodDayRepo.ts';
import { seedStarterFoods } from '../../storage/seed/foods.ts';
import { DateSwitcher } from '../DateSwitcher.tsx';
import { deviceTimeZone } from '../download.ts';
import { localDate, localTime } from '../log/parseNumber.ts';
import { AddFood } from './AddFood.tsx';
import { CopyEntries } from './CopyEntries.tsx';
import { DayStatus } from './DayStatus.tsx';
import { EditFoodEntry, NewFoodEntry } from './FoodAmount.tsx';
import { EditFood, NewFood } from './FoodEditor.tsx';
import { FoodLibrary } from './FoodLibrary.tsx';
import { FoodTotals } from './FoodTotals.tsx';
import { row } from './format.ts';
import { MealList } from './MealList.tsx';
import { NewQuickAdd } from './QuickAdd.tsx';
import { RecipeEditor } from './RecipeEditor.tsx';
import { newRecipeDraft, withIngredient, type RecipeDraft } from './recipeEditorModel.ts';

const ScanFood = lazy(() => import('./scan/ScanFood.tsx').then((m) => ({ default: m.ScanFood })));

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
  newId?: () => string;
  /** Adds the starter foods; tests that need an exact library leave it out. */
  seed?: (db: PoeDb) => Promise<unknown>;
}

/** Where `#/food/edit/<id>/amount[/<meal>]` and `#/food/edit/<id>/entry/<entryId>` go back to; null: the library. */
function callerOfEditor(foodId: string, from: string | undefined, entryId: string | undefined, meal: string | null) {
  if (from === 'amount') return { href: `#/food/amount/${foodId}${meal === null ? '' : `/${meal}`}`, label: 'Back to the amount' };
  if (from === 'entry' && entryId !== undefined) return { href: `#/food/entry/${entryId}`, label: 'Back to the entry' };
  return null;
}

const randomId = () => crypto.randomUUID();

/** The Food tab (M3d plan §1): the day view, the add screen, the scanner, the amount picker, the quick add, the copy screen, the library and the food and recipe editors; the other views come with their commits. */
export function FoodScreen({ db = getDb(), now = new Date(), timeZone = deviceTimeZone(), newId = randomId, seed = seedStarterFoods }: Props) {
  const today = localDate(now, timeZone);
  useEffect(() => {
    void seed(db);
  }, [db, seed]);
  const [view = '', id, mealId, ...rest] = useHashSubPath().split('/');
  // Null follows the current day, also past midnight.
  const [picked, setPicked] = useState<string | null>(null);
  const [libraryQuery, setLibraryQuery] = useState('');
  /** Unsaved recipes by the id in the address, kept while a missing food is added (Q53). */
  const [recipeDrafts, setRecipeDrafts] = useState<ReadonlyMap<string, RecipeDraft>>(new Map());
  const logs = useDayLogs(db);
  const food = useFoodLog(db);
  const workoutDates = useWorkoutDates(db);
  const foodSettings = useFoodSettings(db);
  const energySettings = useEnergySettings(db);
  const goals = useEnergyGoals(db);

  if ([logs, food, workoutDates, foodSettings, energySettings, goals].some((r) => r.status === 'error')) {
    return <p role="alert">Could not read the database.</p>;
  }
  if (
    logs.status !== 'ready' ||
    food.status !== 'ready' ||
    workoutDates.status !== 'ready' ||
    foodSettings.status !== 'ready' ||
    energySettings.status !== 'ready' ||
    goals.status !== 'ready'
  ) {
    return <p>Loading…</p>;
  }

  const date = picked ?? today;
  // Every sub-view ends on the day view, which still shows the day picked before.
  const shared = {
    db,
    entries: food.value.entries,
    settings: foodSettings.value,
    onDone: () => {
      navigateReplacing('#/food');
    },
  };
  const time = date === today ? localTime(now, timeZone) : null;
  /** A meal from the address: one picked on the add screen (Q40). */
  const mealFrom = (segment: string | undefined) => foodSettings.value.meals.find((m) => m.id === segment)?.id ?? null;
  if (view === 'add') {
    return (
      <section className="food">
        <h2>Food</h2>
        <AddFood
          db={db}
          entries={food.value.entries}
          settings={foodSettings.value}
          date={date}
          today={today}
          time={time}
          picked={mealFrom(id)}
        />
      </section>
    );
  }
  if (view === 'scan') {
    const meal = mealFrom(id);
    const mealPath = meal === null ? '' : `/${meal}`;
    return (
      <section className="food">
        <h2>Food</h2>
        <Suspense fallback={<p>Loading…</p>}>
          <ScanFood
            db={db}
            today={today}
            newId={newId}
            back={{ href: `#/food/add${mealPath}`, label: 'Back to Add food' }}
            onFood={(foodId) => {
              navigateReplacing(`#/food/amount/${foodId}${mealPath}`);
            }}
          />
        </Suspense>
      </section>
    );
  }
  if (view === 'quick') {
    return (
      <section className="food">
        <h2>Food</h2>
        <NewQuickAdd
          db={db}
          settings={shared.settings}
          onDone={shared.onDone}
          date={date}
          timeZone={timeZone}
          time={time}
          meal={mealFrom(id)}
          newId={newId}
        />
      </section>
    );
  }
  if (view === 'copy') {
    return (
      <section className="food">
        <h2>Food</h2>
        <CopyEntries key={date} date={date} today={today} timeZone={timeZone} newId={newId} {...shared} />
      </section>
    );
  }
  if (view === 'amount' && id !== undefined) {
    return (
      <section className="food">
        <h2>Food</h2>
        <NewFoodEntry
          key={id}
          foodId={id}
          date={date}
          timeZone={timeZone}
          time={time}
          meal={mealFrom(mealId)}
          newId={newId}
          {...shared}
        />
      </section>
    );
  }
  if (view === 'entry' && id !== undefined) {
    return (
      <section className="food">
        <h2>Food</h2>
        <EditFoodEntry key={id} entryId={id} {...shared} />
      </section>
    );
  }
  if (view === 'library') {
    return (
      <section className="food">
        <h2>Food</h2>
        <FoodLibrary db={db} entries={food.value.entries} today={today} query={libraryQuery} onQuery={setLibraryQuery} />
      </section>
    );
  }
  const toLibrary = () => {
    navigateReplacing('#/food/library');
  };
  const library = { href: '#/food/library', label: 'Back to the library' };
  if (view === 'recipe' && id !== undefined) {
    const draft = recipeDrafts.get(id) ?? null;
    const keepDraft = (next: RecipeDraft | null) => {
      setRecipeDrafts((drafts) => {
        const others = [...drafts].filter(([key]) => key !== id);
        return new Map(next === null ? others : [...others, [id, next]]);
      });
    };
    const href = `#/food/recipe/${id}`;
    return (
      <section className="food">
        <h2>Food</h2>
        {mealId === 'food' ? (
          // A new food for this recipe, with the typed name, which can hold a "/".
          <NewFood
            db={db}
            name={rest.join('/')}
            newId={newId}
            back={{ href, label: 'Back to the recipe' }}
            onDone={(foodId) => {
              // No draft after a reload: a stored recipe then opens without the new food.
              const open = draft ?? (id === 'new' ? newRecipeDraft(newId()) : null);
              if (open !== null) keepDraft(withIngredient(open, foodId));
              navigateReplacing(href);
            }}
          />
        ) : (
          <RecipeEditor
            key={id}
            db={db}
            id={id}
            entries={food.value.entries}
            today={today}
            draft={draft}
            onDraft={keepDraft}
            newId={newId}
            back={library}
            onDone={() => {
              keepDraft(null);
              toLibrary();
            }}
          />
        )}
      </section>
    );
  }
  if (view === 'edit' && id !== undefined) {
    // From the add screen the address has a meal and the typed name, which can
    // hold a "/"; saving goes on to the amount picker (Q44).
    const fromAdd = mealId !== undefined;
    const meal = mealFrom(mealId);
    const mealPath = meal === null ? '' : `/${meal}`;
    // From the amount of a new entry or from a logged one: back there.
    const caller = id === 'new' ? null : callerOfEditor(id, mealId, rest[0], mealFrom(rest[0]));
    return (
      <section className="food">
        <h2>Food</h2>
        {id === 'new' ? (
          <NewFood
            db={db}
            name={rest.join('/')}
            newId={newId}
            back={fromAdd ? { href: `#/food/add${mealPath}`, label: 'Back to Add food' } : library}
            onDone={(foodId) => {
              if (fromAdd) navigateReplacing(`#/food/amount/${foodId}${mealPath}`);
              else toLibrary();
            }}
          />
        ) : (
          <EditFood
            key={id}
            db={db}
            id={id}
            entries={food.value.entries}
            back={caller ?? library}
            onDone={() => {
              navigateReplacing((caller ?? library).href);
            }}
            onDeleted={() => {
              // The amount of a deleted food would bring it back.
              navigateReplacing(mealId === 'amount' ? '#/food/add' : (caller ?? library).href);
            }}
          />
        )}
      </section>
    );
  }

  const day = buildFoodDayView({
    date,
    today,
    logs: logs.value,
    food: food.value,
    workoutDates: workoutDates.value,
    foodSettings: foodSettings.value,
    energySettings: energySettings.value,
    goals: goals.value,
  });

  return (
    <section className="food">
      <h2>Food</h2>
      <p>
        <DateSwitcher
          date={date}
          today={today}
          onChange={(next) => {
            // A typed date can be past the field's `max`.
            setPicked(next < today ? next : null);
          }}
        />{' '}
        {day.isToday && 'Today'}
      </p>
      <p style={row}>
        <button
          type="button"
          onClick={() => {
            navigate('#/food/add');
          }}
        >
          Add
        </button>
        <button
          type="button"
          onClick={() => {
            navigate('#/food/quick');
          }}
        >
          Quick add
        </button>
        <button
          type="button"
          onClick={() => {
            navigate('#/food/copy');
          }}
        >
          Copy from another day
        </button>
        <button
          type="button"
          onClick={() => {
            navigate('#/food/library');
          }}
        >
          Library
        </button>
      </p>
      <DayStatus view={day} onMark={(status) => createFoodDayRepo(db).setStatus(date, status)} />
      <FoodTotals view={day} />
      <MealList meals={day.meals} />
    </section>
  );
}

import { lazy, Suspense, useEffect, useState } from 'react';
import { useSharedDay } from '../../app/day.ts';
import { isSubPage } from '../../app/subPages.ts';
import { navigateReplacing, useHashSubPath } from '../../app/useHashRoute.ts';
import { buildDayWithEntry, buildFoodDayView, type FoodDayInput } from '../../adapters/food/day-view.ts';
import { useDayLogs, useEnergyGoals, useEnergySettings, useFoodLog, useFoodSettings, useSupplementEntries, useWorkoutDates } from '../../hooks/useStore.ts';
import { isRemembered } from '../../hooks/useLiveQuery.ts';
import { isValidEan } from '../../engines/nutrition/foodMath.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createFoodDayRepo } from '../../storage/repos/foodDayRepo.ts';
import { seedDrinks } from '../../storage/seed/drinks.ts';
import { seedStarterFoods } from '../../storage/seed/foods.ts';
import { deviceTimeZone } from '../download.ts';
import { PageHeader } from '../PageHeader.tsx';
import { localDate, localTime } from '../parseNumber.ts';
import { AddFood } from './AddFood.tsx';
import type { DayWith } from './AmountPicker.tsx';
import { mealForTime } from './amountModel.ts';
import { CopyEntries } from './CopyEntries.tsx';
import { DayStatus } from './DayStatus.tsx';
import { EditFoodEntry, NewFoodEntry } from './FoodAmount.tsx';
import { EditFood, NewFood } from './FoodEditor.tsx';
import { FoodLibrary } from './FoodLibrary.tsx';
import { FoodTotals } from './FoodTotals.tsx';
import { DAY_VIEW, NO_MEAL } from './format.ts';
import { MealList } from './MealList.tsx';
import { NewQuickAdd } from './QuickAdd.tsx';
import { RecipeEditor } from './RecipeEditor.tsx';
import { EditSupplement, NewSupplement } from './SupplementEditor.tsx';
import { SupplementLibrary } from './SupplementLibrary.tsx';
import { newRecipeDraft, withIngredient, type RecipeDraft } from './recipeEditorModel.ts';

const ScanFood = lazy(() => import('./scan/ScanFood.tsx').then((m) => ({ default: m.ScanFood })));

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
  newId?: () => string;
  /** Adds the starter foods and the generic drinks; tests that need an exact library leave it out. */
  seed?: (db: PoeDb) => Promise<unknown>;
}

/** Where `#/food/edit/<id>/amount[/<meal>]` and `#/food/edit/<id>/entry/<entryId>` go back to; null: the Food library. */
function callerOfEditor(foodId: string, from: string | undefined, entryId: string | undefined, meal: string | null) {
  if (from === 'amount') return { href: `#/food/amount/${foodId}${meal === null ? '' : `/${meal}`}`, label: 'the amount' };
  if (from === 'entry' && entryId !== undefined) return { href: `#/food/entry/${entryId}`, label: 'the entry' };
  return null;
}

const randomId = () => crypto.randomUUID();
const seedLibrary = (db: PoeDb) => Promise.all([seedStarterFoods(db), seedDrinks(db)]);

/** The Food tab (M3d plan §1): the day view, the add screen, the scanner, the amount picker, the quick add, the copy screen, the library and the food and recipe editors; the other views come with their commits. */
export function FoodScreen({ db = getDb(), now: fixedNow, timeZone = deviceTimeZone(), newId = randomId, seed = seedLibrary }: Props) {
  /** The clock when it is asked, for a page that logs without a new render. */
  const readNow = () => fixedNow ?? new Date();
  const now = readNow();
  useEffect(() => {
    void seed(db);
  }, [db, seed]);
  const path = useHashSubPath();
  const [view = '', id, mealId, ...rest] = path.split('/');
  // A page below the day keeps the clock it was opened with: a form that is open at midnight saves on the day it began on.
  const [opened, setOpened] = useState({ path, now });
  // Add food can stay open for long, and is no form: after midnight it goes on with the new day.
  const isNextDay = view === 'add' && localDate(opened.now, timeZone) !== localDate(now, timeZone);
  if (opened.path !== path || isNextDay) setOpened({ path, now });
  /** The barcode whose *Look up* was tapped. Not in the address, so a reload or a link sends nothing; gone once its page is left. */
  const [tappedBarcode, setTappedBarcode] = useState<string | null>(null);
  if (tappedBarcode !== null && opened.path !== path && opened.path.startsWith('scan/')) setTappedBarcode(null);
  const clock = view === '' ? now : opened.now;
  const today = localDate(clock, timeZone);
  const { date } = useSharedDay(today);
  const [libraryQuery, setLibraryQuery] = useState('');
  /** Unsaved recipes by the id in the address, kept while a missing food is added (Q53). */
  const [recipeDrafts, setRecipeDrafts] = useState<ReadonlyMap<string, RecipeDraft>>(new Map());
  const logs = useDayLogs(db);
  const food = useFoodLog(db);
  const workoutDates = useWorkoutDates(db);
  const foodSettings = useFoodSettings(db);
  const energySettings = useEnergySettings(db);
  const goals = useEnergyGoals(db);
  const supplements = useSupplementEntries(db);

  const all = [logs, food, workoutDates, foodSettings, energySettings, goals, supplements];
  if (all.some((r) => r.status === 'error')) {
    return (
      <section className="food">
        {isSubPage('food', path) && <PageHeader title="Food" back={DAY_VIEW} />}
        <p role="alert">Could not read the database.</p>
      </section>
    );
  }
  if (
    logs.status !== 'ready' ||
    food.status !== 'ready' ||
    workoutDates.status !== 'ready' ||
    foodSettings.status !== 'ready' ||
    energySettings.status !== 'ready' ||
    goals.status !== 'ready' ||
    supplements.status !== 'ready' ||
    // The forms of the sub-pages copy their record once.
    (view !== '' && isRemembered(all))
  ) {
    return <p>Loading…</p>;
  }

  // Every sub-view ends on the day view, which still shows the day picked before.
  const shared = {
    db,
    entries: food.value.entries,
    settings: foodSettings.value,
    onDone: () => {
      navigateReplacing('#/food');
    },
  };
  const dayInput = {
    today,
    logs: logs.value,
    food: food.value,
    supplements: supplements.value,
    workoutDates: workoutDates.value,
    foodSettings: foodSettings.value,
    energySettings: energySettings.value,
    goals: goals.value,
  } satisfies Omit<FoodDayInput, 'date'>;
  const dayWith: DayWith = (ofDay, entryId, entry) => buildDayWithEntry({ ...dayInput, date: ofDay }, entryId, entry);
  const time = date === today ? localTime(clock, timeZone) : null;
  /** A meal from the address: one picked on the add screen (Q40). */
  const mealFrom = (segment: string | undefined) => foodSettings.value.meals.find((m) => m.id === segment)?.id ?? null;
  if (view === 'add') {
    return (
      <section className="food add-food">
        <AddFood
          db={db}
          entries={food.value.entries}
          settings={foodSettings.value}
          date={date}
          today={today}
          time={time}
          picked={mealFrom(id)}
          timeZone={timeZone}
          newId={newId}
          readNow={readNow}
          onLookup={setTappedBarcode}
        />
      </section>
    );
  }
  if (view === 'scan') {
    const meal = mealFrom(id);
    const mealPath = meal === null ? '' : `/${meal}`;
    // A number typed into the search; one that is no barcode opens the camera, as the address without it.
    const barcode = mealId !== undefined && isValidEan(mealId) ? mealId : null;
    return (
      <section className="food">
        <Suspense fallback={<p>Loading…</p>}>
          <ScanFood
            key={barcode}
            barcode={barcode}
            isTapped={barcode !== null && barcode === tappedBarcode}
            db={db}
            today={today}
            newId={newId}
            back={{ href: `#/food/add${mealPath}`, label: 'Add food' }}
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
        <CopyEntries key={date} date={date} today={today} timeZone={timeZone} newId={newId} {...shared} />
      </section>
    );
  }
  if (view === 'amount' && id !== undefined) {
    const meal = mealFrom(mealId);
    /** The day the entry was logged on, also when midnight has passed since the page was opened. */
    const onItsDay = (path: string) => (date === localDate(readNow(), timeZone) ? path : `${path}?day=${date}`);
    return (
      <section className="food">
        <NewFoodEntry
          key={id}
          foodId={id}
          date={date}
          timeZone={timeZone}
          time={time}
          meal={meal}
          newId={newId}
          db={db}
          entries={food.value.entries}
          settings={foodSettings.value}
          dayWith={dayWith}
          back={{ href: `#/food/add${meal === null ? '' : `/${meal}`}`, label: 'Add food' }}
          onLogged={() => {
            navigateReplacing(onItsDay('#/food'));
          }}
          onNext={(entry) => {
            // The meal it was logged in; one that is that of the clock still follows the time (Q40).
            const now = readNow();
            const ofClock = mealForTime(foodSettings.value, date === localDate(now, timeZone) ? localTime(now, timeZone) : '');
            navigateReplacing(onItsDay(meal === null && entry.meal === ofClock ? '#/food/add' : `#/food/add/${entry.meal}`));
          }}
        />
      </section>
    );
  }
  if (view === 'entry' && id !== undefined) {
    return (
      <section className="food">
        <EditFoodEntry key={id} entryId={id} dayWith={dayWith} {...shared} />
      </section>
    );
  }
  if (view === 'library') {
    return (
      <section className="food">
        <FoodLibrary db={db} entries={food.value.entries} today={today} query={libraryQuery} onQuery={setLibraryQuery} />
      </section>
    );
  }
  const toLibrary = () => {
    navigateReplacing('#/food/library');
  };
  const library = { href: '#/food/library', label: 'Food library' };
  if (view === 'supplements') {
    return (
      <section className="food">
        <SupplementLibrary db={db} back={library} />
      </section>
    );
  }
  if (view === 'supplement' && id !== undefined) {
    const supplements = { href: '#/food/supplements', label: 'the supplements' };
    const editor = {
      db,
      back: supplements,
      onDone: () => {
        navigateReplacing(supplements.href);
      },
    };
    return (
      <section className="food">
        {id === 'new' ? <NewSupplement newId={newId} {...editor} /> : <EditSupplement key={id} id={id} {...editor} />}
      </section>
    );
  }
  if (view === 'recipe' && id !== undefined) {
    const draft = recipeDrafts.get(id) ?? null;
    const keepDraft = (next: RecipeDraft | null) => {
      setRecipeDrafts((drafts) => {
        const others = [...drafts].filter(([key]) => key !== id);
        return new Map(next === null ? others : [...others, [id, next]]);
      });
    };
    // From Add food the address has its meal; a new recipe then goes on to its amount there, as a new food does (Q44).
    const fromAdd = id === 'new' && mealId === 'add';
    const meal = fromAdd ? mealFrom(rest[0]) : null;
    const mealPath = meal === null ? '' : `/${meal}`;
    const href = `#/food/recipe/${id}${fromAdd ? `/add/${meal ?? NO_MEAL}` : ''}`;
    const [below, ...name] = fromAdd ? rest.slice(1) : [mealId, ...rest];
    return (
      <section className="food">
        {below === 'food' ? (
          // A new food for this recipe, with the typed name, which can hold a "/".
          <NewFood
            db={db}
            name={name.join('/')}
            newId={newId}
            back={{ href, label: 'the recipe' }}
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
            href={href}
            back={fromAdd ? { href: `#/food/add${mealPath}`, label: 'Add food' } : library}
            onDone={(recipeId) => {
              keepDraft(null);
              if (fromAdd) navigateReplacing(recipeId === null ? `#/food/add${mealPath}` : `#/food/amount/${recipeId}${mealPath}`);
              else toLibrary();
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
        {id === 'new' ? (
          <NewFood
            db={db}
            name={rest.join('/')}
            newId={newId}
            back={fromAdd ? { href: `#/food/add${mealPath}`, label: 'Add food' } : library}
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

  const day = buildFoodDayView({ ...dayInput, date });

  return (
    <section className="food">
      <FoodTotals view={day} />
      <MealList meals={day.meals} />
      <DayStatus view={day} onMark={(mark) => createFoodDayRepo(db).setStatus(date, mark)} />
    </section>
  );
}

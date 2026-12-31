import { useMemo, useRef, useState } from 'react';
import { buildAddLists, type AddLists } from '../../adapters/food/add-lists.ts';
import { lastMealBefore, type LastMeal } from '../../adapters/food/last-meal.ts';
import { buildFoodSearchIndex, foodUse, numberInSearch, searchFoods } from '../../adapters/food/search.ts';
import { offerUndoOfCopy, offerUndoOfLog } from '../../app/undo.ts';
import { navigate, navigateReplacing } from '../../app/useHashRoute.ts';
import { addDays } from '../../engines/calendar.ts';
import { useFoods } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodEntryRepo } from '../../storage/repos/foodEntryRepo.ts';
import { foodsWithBarcode } from '../../storage/repos/foodRepo.ts';
import type { Food, FoodEntry, FoodSettings } from '../../storage/schema/food.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { fmtInt } from '../energy/format.ts';
import { isPresent } from '../../types/quality.ts';
import { dayText, headerDayText } from '../dateText.ts';
import { Icon } from '../icons.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { localDate, localTime } from '../parseNumber.ts';
import { mealForTime, repeatedEntry } from './amountModel.ts';
import { amountText, DAY_VIEW, entryValues, foodCount, foodSummary, LOGGED_TICK_MS, NO_MEAL, NOT_A_BARCODE } from './format.ts';
import { openCameraForScan } from './scan/camera.ts';

/** Most search results shown at once, so a one-letter query stays fast on a phone. */
const MAX_RESULTS = 30;

/** How long `+` shows its tick and logs nothing more, so that a double tap logs once, ms. */
export const TICK_MS = 1000;

const LISTS: readonly { id: keyof AddLists; name: string; empty: string }[] = [
  { id: 'recent', name: 'Recent', empty: 'No recent foods yet. Search for a food, or use quick add.' },
  { id: 'favourites', name: 'Favourites', empty: 'No favourites yet. Tap ☆ where you enter the amount of a food, or in the Food library.' },
  { id: 'recipes', name: 'Recipes', empty: 'No recipes yet.' },
];

const withMeal = (path: string, meal: string | null) => (meal === null ? path : `${path}/${meal}`);

interface FoodRowProps {
  food: Food;
  href: string;
  /** What `+` logs; null for a food without a last amount, which has no `+`. */
  repeat: FoodEntry | null;
  /** Logged a moment ago. */
  ticked: boolean;
  onLog: () => void;
}

/** A tap on the name opens the amount; `+` logs the last one. */
function FoodRow({ food, href, repeat, ticked, onLog }: FoodRowProps) {
  if (repeat === null) return <Row title={food.name} detail={foodSummary(food)} href={href} />;
  return (
    <li className="row">
      <a className="row-main" href={href}>
        {food.name} <span className="detail">{entryValues(repeat).join(' · ')}</span>
      </a>
      <button type="button" className="round-button" aria-label={`Log ${food.name}, ${amountText(repeat) ?? ''}`} aria-disabled={ticked} onClick={onLog}>
        <Icon name={ticked ? 'check' : 'plus'} />
      </button>
    </li>
  );
}

interface FoodRowsProps {
  foods: readonly Food[];
  meal: string | null;
  /** What `+` would log now, for each food. */
  repeatOf: (food: Food) => FoodEntry | null;
  ticked: ReadonlySet<string>;
  onLog: (food: Food) => Promise<void>;
}

function FoodRows({ foods, meal, repeatOf, ticked, onLog }: FoodRowsProps) {
  return (
    <RowList>
      {foods.map((f) => (
        <FoodRow
          key={f.id}
          food={f}
          href={withMeal(`#/food/amount/${f.id}`, meal)}
          repeat={repeatOf(f)}
          ticked={ticked.has(f.id)}
          onLog={() => void onLog(f)}
        />
      ))}
    </RowList>
  );
}

interface LastMealRowProps {
  /** "Breakfast yesterday". */
  title: string;
  last: LastMeal;
  /** Copies the meal; false when it could not. */
  onCopy: () => Promise<boolean>;
  /** The copy is made, and the row can go. */
  onCopied: () => void;
}

/** The last such meal, logged again as a whole with one tap (design step 2, §3). */
function LastMealRow({ title, last, onCopy, onCopied }: LastMealRowProps) {
  const [copied, setCopied] = useState(false);
  const busy = useRef(false);
  const values = [foodCount(last.entries.length), ...(isPresent(last.kcal) ? [`${fmtInt(last.kcal.value)} kcal`, last.kcal.quality] : [])];

  async function copy() {
    if (busy.current) return;
    busy.current = true;
    if (await onCopy()) {
      setCopied(true);
      setTimeout(onCopied, LOGGED_TICK_MS);
    } else busy.current = false;
  }

  return (
    <Card label="Last such meal">
      <div className="rows">
        <div className="row">
          <span className="row-main">
            {title} <span className="detail">{values.join(' · ')}</span>
          </span>
          <button type="button" className="add-meal" aria-label={`Add ${title}`} aria-disabled={copied} onClick={() => void copy()}>
            {copied ? <Icon name="check" /> : 'Add'}
          </button>
        </div>
      </div>
    </Card>
  );
}

interface Props {
  db: PoeDb;
  entries: readonly FoodEntry[];
  settings: FoodSettings;
  /** The day being logged, its time zone, and the current day. */
  date: string;
  timeZone: string;
  today: string;
  /** The clock time when the page was opened; null on a past day (Q39). */
  time: string | null;
  /** The meal picked here, from the address; null: the one of the clock when the page was opened (Q40). */
  picked: string | null;
  newId: () => string;
  /** The clock now: `+` logs the time of the tap. */
  readNow: () => Date;
  /** The tap that allows this barcode to be sent to Open Food Facts; the next page looks it up. */
  onLookup: (barcode: string) => void;
}

/** `#/food/add`: every way to log something (design step 2, §3; M3d Q40, Q41). */
export function AddFood({ db, entries, settings, date, timeZone, today, time, picked, newId, readNow, onLookup }: Props) {
  const library = useFoods(db);
  const [query, setQuery] = useState('');
  const [list, setList] = useState<keyof AddLists>('recent');
  /** Foods with a tick on their `+`; the ref already knows of a tap before the next render. */
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const busy = useRef(new Set<string>());
  const [error, setError] = useState<string | null>(null);
  /** Days and meals whose last such meal was copied: its row is gone until the page is opened again. */
  const [copied, setCopied] = useState<ReadonlySet<string>>(new Set());
  const foods = library.status === 'ready' ? library.value : null;
  const meal = picked ?? mealForTime(settings, time ?? '');

  // The order is that of the entries when the list was opened, so a logged food does not jump away under the finger.
  const listKey = `${date} ${meal}`;
  const [opened, setOpened] = useState({ listKey, entries });
  if (opened.listKey !== listKey) setOpened({ listKey, entries });

  const index = useMemo(() => buildFoodSearchIndex(foods ?? []), [foods]);
  const use = useMemo(() => foodUse(opened.entries, today), [opened.entries, today]);
  const lists = useMemo(() => buildAddLists({ foods: foods ?? [], entries: opened.entries, meal, today }), [foods, opened.entries, meal, today]);
  const lastMeal = useMemo(() => lastMealBefore({ foods: foods ?? [], entries, meal, date }), [foods, entries, meal, date]);
  const byFood = useMemo(() => {
    const map = new Map<string, FoodEntry[]>();
    for (const e of entries) {
      if (e.foodId === null) continue;
      const ofFood = map.get(e.foodId);
      if (ofFood === undefined) map.set(e.foodId, [e]);
      else ofFood.push(e);
    }
    return map;
  }, [entries]);

  if (library.status === 'error') return <p role="alert">Could not read the database.</p>;
  if (foods === null) return <p>Loading…</p>;

  /** On a past day no time; so also in the moment after midnight, while the page still shows the day before. */
  const timeNow = () => {
    const now = readNow();
    return date === localDate(now, timeZone) ? localTime(now, timeZone) : null;
  };
  const repeat = (food: Food, id: string) => repeatedEntry(food, byFood.get(food.id) ?? [], settings, { id, date, timeZone, time: timeNow(), meal });
  // The meal of the clock does not go along, so the next page still follows the time (Q40), unless the clock has moved on since.
  const mealInLinks = picked ?? (mealForTime(settings, timeNow() ?? '') === meal ? null : meal);

  async function log(food: Food) {
    if (busy.current.has(food.id)) return;
    const entry = repeat(food, newId());
    if (entry === null) return;
    const show = () => {
      setTicked(new Set(busy.current));
    };
    busy.current.add(food.id);
    show();
    setError(null);
    const tick = new Promise((resolve) => setTimeout(resolve, TICK_MS));
    try {
      const logged = await createFoodEntryRepo(db).log(entry);
      offerUndoOfLog(`${entry.name}, ${amountText(entry) ?? ''}`, logged);
      await tick;
    } catch (e) {
      setError(`${food.name} was not logged: ${e instanceof Error ? e.message : String(e)}`);
    }
    busy.current.delete(food.id);
    show();
  }

  const mealName = settings.meals.find((m) => m.id === meal)?.name ?? meal;

  /** Also after midnight, while the page still shows the day before, the copy goes to the day it shows. */
  async function copyMeal({ entries: ofMeal }: LastMeal): Promise<boolean> {
    setError(null);
    try {
      const done = await createFoodEntryRepo(db).copy(ofMeal, { date, timeZone }, newId);
      offerUndoOfCopy(`${mealName}, ${foodCount(ofMeal.length)}`, done);
      return true;
    } catch (e) {
      setError(`${mealName} was not copied: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  }

  const inRows = { meal: mealInLinks, repeatOf: (food: Food) => repeat(food, 'shown'), ticked, onLog: log };

  const searching = query.trim() !== '';
  const number = numberInSearch(query);
  const barcode = number?.isBarcode === true ? number.digits : null;
  const withBarcode = barcode === null ? [] : foodsWithBarcode(foods, barcode);
  const results = withBarcode.length > 0 ? withBarcode : searching ? searchFoods(index, query, use) : [];
  const { name: listName, empty } = LISTS.find((l) => l.id === list) ?? { name: '', empty: '' };
  return (
    <>
      <PageHeader
        title={`Add to ${mealName}`}
        detail={dayText(date)}
        back={DAY_VIEW}
        picker={
          <select
            aria-label="Meal"
            value={meal}
            onChange={(e) => {
              // Kept in the address, so the meal is still picked after Back from the amount picker.
              navigateReplacing(`#/food/add/${e.target.value}`);
            }}
          >
            {settings.meals.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        }
      />
      <div className="food-search">
        <input
          type="search"
          aria-label="Search foods"
          placeholder="Search foods"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
        />
        <button
          type="button"
          aria-label="Scan"
          onClick={() => {
            openCameraForScan();
            navigate(withMeal('#/food/scan', mealInLinks));
          }}
        >
          <Icon name="barcode" />
        </button>
        <button
          type="button"
          aria-label="Quick add"
          onClick={() => {
            navigate(withMeal('#/food/quick', mealInLinks));
          }}
        >
          <Icon name="bolt" />
        </button>
      </div>
      {error !== null && <p role="alert">{error}</p>}

      {searching ? (
        <Card label="Results">
          <FoodRows foods={results.slice(0, MAX_RESULTS)} {...inRows} />
          {barcode !== null && withBarcode.length === 0 && (
            <button
              type="button"
              className="row option"
              onClick={() => {
                onLookup(barcode);
                navigate(`#/food/scan/${mealInLinks ?? NO_MEAL}/${barcode}`);
              }}
            >
              <span className="row-main">
                Look up {barcode} on Open Food Facts <span className="detail">Not in your library. Only the barcode is sent.</span>
              </span>
              <Icon name="chevron" size={20} />
            </button>
          )}
          <p role="status" className="muted">
            {results.length === 0 && barcode === null && 'No food found.'}
            {number?.isBarcode === false && ` ${NOT_A_BARCODE}`}
            {results.length > MAX_RESULTS &&
              `Showing ${String(MAX_RESULTS)} of ${fmtInt(results.length)}. Type more to narrow it down.`}
          </p>
          {/* A barcode is no name: its row above leads to a new food that has it filled in. */}
          {barcode === null && (
            <p>
              <button
                type="button"
                onClick={() => {
                  navigate(`#/food/edit/new/${mealInLinks ?? NO_MEAL}/${encodeURIComponent(query.trim())}`);
                }}
              >
                New food “{query.trim()}”
              </button>
            </p>
          )}
        </Card>
      ) : (
        <>
          {lastMeal !== null && !copied.has(listKey) && (
            <LastMealRow
              key={listKey}
              title={`${mealName} ${lastMeal.date === addDays(today, -1) ? 'yesterday' : headerDayText(lastMeal.date, today)}`}
              last={lastMeal}
              onCopy={() => copyMeal(lastMeal)}
              onCopied={() => {
                setCopied((before) => new Set([...before, listKey]));
              }}
            />
          )}
          <div className="list-chips" role="group" aria-label="List">
            {LISTS.map((l) => (
              <button
                key={l.id}
                type="button"
                className="chip"
                aria-pressed={l.id === list}
                onClick={() => {
                  setList(l.id);
                }}
              >
                {l.name}
              </button>
            ))}
          </div>
          <Card label={listName}>
            {lists[list].length > 0 ? (
              <FoodRows foods={lists[list]} {...inRows} />
            ) : (
              <p className="muted">
                {foods.length === 0 && list !== 'recipes' ? 'No foods in the library yet. Type a name to add one; quick add works without a food.' : empty}
              </p>
            )}
            {list === 'recipes' && (
              <p>
                <button
                  type="button"
                  onClick={() => {
                    navigate(`#/food/recipe/new/add/${mealInLinks ?? NO_MEAL}`);
                  }}
                >
                  New recipe
                </button>
              </p>
            )}
          </Card>
        </>
      )}
    </>
  );
}

import { useRef, useState } from 'react';
import { groupByMeal } from '../../adapters/food/day-view.ts';
import { addDays } from '../../engines/calendar.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodEntryRepo } from '../../storage/repos/foodEntryRepo.ts';
import type { FoodEntry, FoodSettings } from '../../storage/schema/food.ts';
import { DateSwitcher } from '../DateSwitcher.tsx';
import { dayText } from '../dateText.ts';
import { fmtAmount, row } from './format.ts';

const entryCount = (n: number) => `${String(n)} ${n === 1 ? 'entry' : 'entries'}`;

const entryText = ({ name, amount, unit }: FoodEntry) =>
  amount === null || unit === null ? name : `${name} ${fmtAmount(amount)} ${unit}`;

/** Stands for the whole day where a meal id is expected; meal ids are lowercase. */
const WHOLE_DAY = 'DAY';

interface Props {
  db: PoeDb;
  entries: readonly FoodEntry[];
  settings: FoodSettings;
  /** The day copied to, and its time zone. */
  date: string;
  timeZone: string;
  /** The current day, the latest one to copy from. */
  today: string;
  newId: () => string;
  /** After copying. */
  onDone: () => void;
}

/**
 * `#/food/copy`: a meal or the whole day from another day, the day before by
 * default (M3d plan §7; Q55, Q56, Q65). Give it a `key` of the day copied to.
 */
export function CopyEntries({ db, entries, settings, date, timeZone, today, newId, onDone }: Props) {
  const [from, setFrom] = useState(() => addDays(date, -1));
  /** The meal, or the whole day, that asks to confirm (Q56). */
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A double tap copies once.
  const copying = useRef(false);

  const isSameDay = from === date;
  const meals = isSameDay
    ? []
    : groupByMeal(
        entries.filter((e) => e.date === from),
        settings,
      );
  const loggedIn = (meal: string) => entries.filter((e) => e.date === date && e.meal === meal).length;
  const filled = meals.filter((m) => loggedIn(m.id) > 0);

  async function copy(selected: readonly FoodEntry[]) {
    if (copying.current) return;
    copying.current = true;
    try {
      await createFoodEntryRepo(db).copy(selected, { date, timeZone }, newId);
    } catch (e) {
      copying.current = false;
      setError(e instanceof Error ? e.message : String(e));
      return;
    }
    onDone();
  }

  /** Copies, or asks first when a meal it goes into already has entries. */
  function tap(key: string, selected: readonly FoodEntry[], needsConfirm: boolean) {
    setError(null);
    if (needsConfirm && confirming !== key) setConfirming(key);
    else void copy(selected);
  }

  return (
    <>
      <h3 style={{ marginBottom: '0.25rem' }}>Copy to {dayText(date)}</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        Copies use each food’s current values. Times stay the same.
      </p>
      <p>
        From{' '}
        <DateSwitcher
          date={from}
          today={today}
          onChange={(next) => {
            // A typed date can be past the field's `max`.
            setFrom(next < today ? next : today);
            setConfirming(null);
            setError(null);
          }}
        />
      </p>
      {error !== null && <p role="alert">{error}</p>}
      {isSameDay && <p>This is the day you are copying to. Pick another day.</p>}
      {!isSameDay && meals.length === 0 && <p>No food logged on {dayText(from)}.</p>}
      {meals.map((meal) => (
        <section key={meal.id} aria-label={meal.name}>
          <p style={row}>
            <button
              type="button"
              onClick={() => {
                tap(meal.id, meal.entries, loggedIn(meal.id) > 0);
              }}
            >
              {confirming === meal.id ? `Confirm copy of ${meal.name}` : `Copy ${meal.name}`}
            </button>
            {confirming === meal.id && (
              <span role="status">
                {meal.name} already has {entryCount(loggedIn(meal.id))} on {dayText(date)}.
              </span>
            )}
          </p>
          <p className="muted" style={{ marginTop: 0, overflowWrap: 'anywhere' }}>
            {meal.entries.map(entryText).join(' · ')}
          </p>
        </section>
      ))}
      {meals.length > 0 && (
        <p style={row}>
          <button
            type="button"
            onClick={() => {
              tap(
                WHOLE_DAY,
                meals.flatMap((m) => m.entries),
                filled.length > 0,
              );
            }}
          >
            {confirming === WHOLE_DAY ? 'Confirm copy of the whole day' : 'Copy the whole day'}
          </button>
          {confirming === WHOLE_DAY && (
            <span role="status">
              Already on {dayText(date)}: {filled.map((m) => `${m.name} (${entryCount(loggedIn(m.id))})`).join(', ')}.
            </span>
          )}
        </p>
      )}
      <p>
        <a href="#/food">Back to the day</a>
      </p>
    </>
  );
}

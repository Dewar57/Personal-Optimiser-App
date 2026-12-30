import { useRef, useState } from 'react';
import { groupByMeal } from '../../adapters/food/day-view.ts';
import { addDays } from '../../engines/calendar.ts';
import { offerUndoOfCopy } from '../../app/undo.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodEntryRepo } from '../../storage/repos/foodEntryRepo.ts';
import type { FoodEntry, FoodSettings } from '../../storage/schema/food.ts';
import { Card } from '../Card.tsx';
import { DateSwitcher } from '../DateSwitcher.tsx';
import { dayText } from '../dateText.ts';
import { PageHeader } from '../PageHeader.tsx';
import { amountText, DAY_VIEW, foodCount, row } from './format.ts';

const entryText = (e: FoodEntry) => {
  const amount = amountText(e);
  return amount === null ? e.name : `${e.name} ${amount}`;
};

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
 * default (M3d plan §7; Q55, Q65). It copies at once, with Undo (design step 2,
 * §3). Give it a `key` of the day copied to.
 */
export function CopyEntries({ db, entries, settings, date, timeZone, today, newId, onDone }: Props) {
  const [from, setFrom] = useState(() => addDays(date, -1));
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

  async function copy(what: string, selected: readonly FoodEntry[]) {
    if (copying.current) return;
    copying.current = true;
    setError(null);
    try {
      const copied = await createFoodEntryRepo(db).copy(selected, { date, timeZone }, newId);
      offerUndoOfCopy(`${what}, ${foodCount(selected.length)}`, copied);
    } catch (e) {
      copying.current = false;
      setError(e instanceof Error ? e.message : String(e));
      return;
    }
    onDone();
  }

  return (
    <>
      <PageHeader title={`Copy to ${dayText(date)}`} back={DAY_VIEW} />
      <p>
        From{' '}
        <DateSwitcher
          date={from}
          today={today}
          onChange={(next) => {
            // A typed date can be past the field's `max`.
            setFrom(next < today ? next : today);
            setError(null);
          }}
        />
      </p>
      {error !== null && <p role="alert">{error}</p>}
      {isSameDay && <p>This is the day you are copying to. Pick another day.</p>}
      {!isSameDay && meals.length === 0 && <p>No food logged on {dayText(from)}.</p>}
      {meals.map((meal) => (
        <Card key={meal.id} label={meal.name}>
          <p style={row}>
            <button
              type="button"
              onClick={() => {
                void copy(meal.name, meal.entries);
              }}
            >
              Copy {meal.name}
            </button>
          </p>
          <p className="detail">{meal.entries.map(entryText).join(' · ')}</p>
        </Card>
      ))}
      {meals.length > 0 && (
        <p style={row}>
          <button
            type="button"
            onClick={() => {
              void copy(
                'Whole day',
                meals.flatMap((m) => m.entries),
              );
            }}
          >
            Copy the whole day
          </button>
        </p>
      )}
      <p className="muted">Copies use each food’s current values. Times stay the same.</p>
    </>
  );
}

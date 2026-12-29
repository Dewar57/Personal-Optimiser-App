import { useState } from 'react';
import { useFood } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import type { Food, FoodEntry, FoodSettings } from '../../storage/schema/food.ts';
import { dayText } from '../dateText.ts';
import { PageHeader } from '../PageHeader.tsx';
import { AmountPicker } from './AmountPicker.tsx';
import {
  isFoodAmountEntry,
  lastEntryOf,
  loggedAmountForm,
  loggedAmountItem,
  newAmountForm,
  newAmountItem,
  type FoodAmountEntry,
} from './amountModel.ts';
import { DAY_VIEW, fmtAmount } from './format.ts';
import { EditQuickAdd } from './QuickAdd.tsx';

interface Shared {
  db: PoeDb;
  entries: readonly FoodEntry[];
  settings: FoodSettings;
  onDone: () => void;
}

function NotFound({ what }: { what: string }) {
  return (
    <>
      <PageHeader title={what} back={DAY_VIEW} />
      <p>{what} not found.</p>
    </>
  );
}

/** A typo is fixed without a way through the library (Kuba, 2026-12-25). `from`: where the editor goes back to. */
const editHrefOf = (food: Food | null, from: string): string | null =>
  food?.kind === 'food' ? `#/food/edit/${food.id}/${from}` : null;

const DB_ERROR = <p role="alert">Could not read the database.</p>;

interface NewProps extends Shared {
  foodId: string;
  /** The day the entry is logged on, and its time zone. */
  date: string;
  timeZone: string;
  /** The current clock time; null on a past day (Q39). */
  time: string | null;
  /** The meal picked on the add screen, if any (Q40). */
  meal: string | null;
  newId: () => string;
}

/** `#/food/amount/<foodId>`: a new entry of a food. Give it a `key` of the food id. */
export function NewFoodEntry({ db, foodId, date, timeZone, time, meal, newId, entries, settings, onDone }: NewProps) {
  const food = useFood(foodId, db);
  // One id per visit, so a double tap on Save logs one entry.
  const [id] = useState(newId);
  if (food.status === 'error') return DB_ERROR;
  if (food.status === 'loading') return <p>Loading…</p>;
  if (food.value === null) return <NotFound what="Food" />;

  const item = newAmountItem(food.value, { id, date, timeZone });
  const last = lastEntryOf(entries, foodId, item.base.unit);
  const notes = [
    ...(food.value.archived ? ['Not in your library now; saving brings it back.'] : []),
    ...(last
      ? [
          `Last time: ${fmtAmount(last.amount)} ${last.unit}${last.drunkOverMin === undefined ? '' : ` over ${String(last.drunkOverMin)} min`} on ${dayText(last.date)}`,
        ]
      : []),
  ];
  return (
    <AmountPicker
      db={db}
      item={item}
      food={food.value}
      initial={newAmountForm(item, last, time, meal)}
      settings={settings}
      note={notes.length > 0 ? notes.join(' ') : null}
      editHref={editHrefOf(food.value, meal === null ? 'amount' : `amount/${meal}`)}
      logged={null}
      onDone={onDone}
    />
  );
}

function LoggedEntry({ db, entry, settings, onDone }: Omit<Shared, 'entries'> & { entry: FoodAmountEntry }) {
  const food = useFood(entry.foodId, db);
  if (food.status === 'error') return DB_ERROR;
  if (food.status === 'loading') return <p>Loading…</p>;

  const item = loggedAmountItem(entry, food.value);
  let note: string | null = null;
  if (food.value === null) note = 'This food is no longer in the library. The entry keeps the values it was logged with.';
  else if (food.value.revision !== entry.foodRevision) {
    note = 'This food was changed since. The entry keeps the values it was logged with.';
  }
  return (
    <AmountPicker
      db={db}
      item={item}
      food={food.value}
      initial={loggedAmountForm(item, entry)}
      settings={settings}
      note={note}
      editHref={editHrefOf(food.value, `entry/${entry.id}`)}
      logged={entry}
      onDone={onDone}
    />
  );
}

/** `#/food/entry/<entryId>`: a logged entry, to change or delete (Q35). Give it a `key` of the entry id. */
export function EditFoodEntry({ entryId, entries, ...rest }: Shared & { entryId: string }) {
  const stored = entries.find((e) => e.id === entryId);
  // As opened: a version that sync brings in meanwhile must not mix with the form (`y-1`).
  const [opened, setOpened] = useState(stored);
  if (opened === undefined && stored !== undefined) setOpened(stored);
  const entry = opened ?? stored;
  if (entry === undefined) return <NotFound what="Entry" />;
  return isFoodAmountEntry(entry) ? <LoggedEntry entry={entry} {...rest} /> : <EditQuickAdd entry={entry} {...rest} />;
}

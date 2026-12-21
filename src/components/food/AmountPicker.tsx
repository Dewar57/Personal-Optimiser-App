import { useState, type SyntheticEvent } from 'react';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodEntryRepo } from '../../storage/repos/foodEntryRepo.ts';
import { MAX_AMOUNT, type Food, type FoodSettings } from '../../storage/schema/food.ts';
import { fmtInt } from '../energy/format.ts';
import {
  amountPreview,
  buildAmountEntry,
  mealForTime,
  parseAmount,
  servingCount,
  withServing,
  withTypedAmount,
  type AmountForm,
  type AmountItem,
  type AmountPreview,
} from './amountModel.ts';
import { fmtAmount } from './format.ts';

const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0' } as const;

function Preview({ preview }: { preview: AmountPreview | null }) {
  if (preview === null) return <p aria-label="Nutrition">–</p>;
  const { nutrients: n, quality } = preview;
  const macros = [
    ['protein', n.proteinG],
    ['fat', n.fatG],
    ['carbohydrate', n.carbsG],
    ['fibre', n.fibreG],
  ] as const;
  return (
    <p aria-label="Nutrition">
      <strong>{fmtInt(n.kcal)} kcal</strong>
      {' · '}
      {macros.map(([label, g]) => (g === null ? `${label} not known` : `${fmtInt(g)} g ${label}`)).join(' · ')}
      <span className="muted"> · {quality}</span>
    </p>
  );
}

interface Props {
  db: PoeDb;
  item: AmountItem;
  /** Null when the food is no longer in the library. */
  food: Food | null;
  initial: AmountForm;
  settings: FoodSettings;
  /** Where the filled-in values come from, in plain words. */
  note: string | null;
  /** Shows Delete: the entry is already logged. */
  isLogged: boolean;
  /** After saving or deleting. */
  onDone: () => void;
}

/** Amount, time and meal of one food entry, new or already logged (M3d plan §1; Q33, Q35, Q37). */
export function AmountPicker({ db, item, food, initial, settings, note, isLogged, onDone }: Props) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { id, date, name, unit } = item.base;
  const amount = parseAmount(form.amount);
  const picked = item.servings.find((s) => form.byServing && s.label === form.servingLabel);
  const count = picked && amount !== null ? servingCount(amount, picked) : null;
  const meal = form.meal ?? mealForTime(settings, form.time);
  const meals = settings.meals.some((m) => m.id === meal)
    ? settings.meals
    : // A meal removed from the settings still shows, by its id, as in the day view.
      [...settings.meals, { id: meal, name: meal }];
  const ediblePortion = food?.ediblePortion ?? 1;

  function change(next: AmountForm) {
    setForm(next);
    setErrors([]);
  }

  async function write(action: () => Promise<void>) {
    try {
      await action();
    } catch (error) {
      setErrors([error instanceof Error ? error.message : String(error)]);
      return;
    }
    onDone();
  }

  function save(event: SyntheticEvent) {
    event.preventDefault();
    const result = buildAmountEntry(item, form, settings);
    if (result.ok) void write(() => createFoodEntryRepo(db).put(result.entry));
    else setErrors(result.errors);
  }

  return (
    <form aria-label={name} onSubmit={save} noValidate>
      <h3 style={{ marginBottom: '0.25rem', overflowWrap: 'anywhere' }}>{name}</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        {food?.brand && `${food.brand} · `}
        {date}
      </p>
      {note && <p className="muted">{note}</p>}

      <p style={row}>
        <label>
          Amount{' '}
          <input
            inputMode="decimal"
            autoComplete="off"
            size={6}
            // With an amount filled in, the keypad would only cover the Save button.
            autoFocus={initial.amount === ''}
            value={form.amount}
            onFocus={(e) => {
              e.target.select();
            }}
            onChange={(e) => {
              change(withTypedAmount(form, e.target.value));
            }}
          />{' '}
          {unit}
        </label>
        <label style={{ display: 'inline-flex', alignItems: 'center', minHeight: '44px', gap: '0.25rem' }}>
          <input
            type="checkbox"
            checked={form.estimated}
            onChange={(e) => {
              change({ ...form, estimated: e.target.checked });
            }}
          />
          Estimated
        </label>
      </p>
      {ediblePortion < 1 && (
        <p className="muted">
          Enter only the part you eat, without peel, bones or stones (about {fmtInt(ediblePortion * 100)} % of the whole
          food).
        </p>
      )}

      {item.servings.length > 0 && (
        <div role="group" aria-label="Servings" style={row}>
          {item.servings.map((s) => (
            <button
              key={s.label}
              type="button"
              className="chip"
              aria-pressed={s === picked}
              onClick={() => {
                // A second tap must not reset the count.
                if (s !== picked) change(withServing(form, s, 1));
              }}
            >
              {s.label} = {fmtAmount(s.amount)} {s.unit}
            </button>
          ))}
        </div>
      )}
      {picked && count !== null && (
        <div role="group" aria-label="Number of servings" style={row}>
          <button
            type="button"
            aria-label="One serving less"
            disabled={count <= 1}
            onClick={() => {
              change(withServing(form, picked, count - 1));
            }}
          >
            −
          </button>
          <span role="status">
            {count} × {picked.label}
          </span>
          <button
            type="button"
            aria-label="One serving more"
            disabled={picked.amount * (count + 1) > MAX_AMOUNT}
            onClick={() => {
              change(withServing(form, picked, count + 1));
            }}
          >
            +
          </button>
        </div>
      )}

      <Preview preview={amountPreview(item, form)} />

      <p style={row}>
        <label>
          Time{' '}
          <input
            type="time"
            value={form.time}
            onChange={(e) => {
              change({ ...form, time: e.target.value });
            }}
          />
        </label>
        {form.time === '' && <span className="muted">no time</span>}
      </p>
      <div role="group" aria-label="Meal" style={row}>
        {meals.map((m) => (
          <button
            key={m.id}
            type="button"
            className="chip"
            aria-pressed={m.id === meal}
            onClick={() => {
              change({ ...form, meal: m.id });
            }}
          >
            {m.name}
          </button>
        ))}
      </div>

      {errors.length > 0 && (
        <ul role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <p style={{ ...row, marginTop: '1rem' }}>
        <button type="submit">Save</button>
        {isLogged && (
          <button
            type="button"
            onClick={() => {
              if (confirmDelete) void write(() => createFoodEntryRepo(db).delete(id));
              else setConfirmDelete(true);
            }}
          >
            {confirmDelete ? 'Confirm delete' : 'Delete'}
          </button>
        )}
        <a href="#/food">Back to the day</a>
      </p>
    </form>
  );
}

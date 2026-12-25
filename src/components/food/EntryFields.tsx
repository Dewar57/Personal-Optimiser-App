import { useState } from 'react';
import type { FoodSettings } from '../../storage/schema/food.ts';
import { mealForTime } from './amountModel.ts';
import { row } from './format.ts';

interface MealChipsProps {
  settings: FoodSettings;
  meal: string;
  onPick: (meal: string) => void;
}

export function MealChips({ settings, meal, onPick }: MealChipsProps) {
  const meals = settings.meals.some((m) => m.id === meal)
    ? settings.meals
    : // A meal removed from the settings still shows, by its id, as in the day view.
      [...settings.meals, { id: meal, name: meal }];
  return (
    <div role="group" aria-label="Meal" style={row}>
      {meals.map((m) => (
        <button
          key={m.id}
          type="button"
          className="chip"
          aria-pressed={m.id === meal}
          onClick={() => {
            onPick(m.id);
          }}
        >
          {m.name}
        </button>
      ))}
    </div>
  );
}

interface TimeAndMealProps<Form> {
  settings: FoodSettings;
  form: Form;
  onChange: (next: Form) => void;
}

/** Time and meal of an entry; the meal follows the time until one is picked (Q39). */
export function TimeAndMeal<Form extends { time: string; meal: string | null }>({
  settings,
  form,
  onChange,
}: TimeAndMealProps<Form>) {
  return (
    <>
      <p style={row}>
        <label>
          Time{' '}
          <input
            type="time"
            value={form.time}
            onChange={(e) => {
              onChange({ ...form, time: e.target.value });
            }}
          />
        </label>
        {form.time === '' && <span className="muted">no time</span>}
      </p>
      <MealChips
        settings={settings}
        meal={form.meal ?? mealForTime(settings, form.time)}
        onPick={(meal) => {
          onChange({ ...form, meal });
        }}
      />
    </>
  );
}

/** Why the entry was not saved. */
export function FormErrors({ errors }: { errors: readonly string[] }) {
  if (errors.length === 0) return null;
  return (
    <ul role="alert">
      {errors.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  );
}

interface FormEndProps {
  /** Null when Save and its errors are higher up, where the keypad does not cover them. */
  errors: readonly string[] | null;
  /** Deletes a logged entry; null for a new one, which shows no Delete. */
  onDelete: (() => void) | null;
  /** The way back; the day view when left out. */
  back?: { href: string; label: string };
}

const DAY_VIEW = { href: '#/food', label: 'Back to the day' };

/** Errors, Save, Delete (asks once more) and the way back. */
export function FormEnd({ errors, onDelete, back = DAY_VIEW }: FormEndProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <>
      {errors !== null && <FormErrors errors={errors} />}
      <p style={{ ...row, marginTop: '1rem' }}>
        {errors !== null && <button type="submit">Save</button>}
        {onDelete && (
          <button
            type="button"
            onClick={() => {
              if (confirmDelete) onDelete();
              else setConfirmDelete(true);
            }}
          >
            {confirmDelete ? 'Confirm delete' : 'Delete'}
          </button>
        )}
        <a href={back.href}>{back.label}</a>
      </p>
    </>
  );
}

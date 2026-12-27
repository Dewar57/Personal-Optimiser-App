import { useState } from 'react';
import type { PoeDb } from '../../storage/db.ts';
import type { FoodEntry, FoodSettings } from '../../storage/schema/food.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { dayText } from '../dateText.ts';
import { PageHeader } from '../PageHeader.tsx';
import { FormEnd, FormErrors, TimeAndMeal } from './EntryFields.tsx';
import { DAY_VIEW, row } from './format.ts';
import {
  buildQuickAdd,
  loggedQuickAddForm,
  newQuickAddForm,
  QUICK_ADD_FIELDS,
  QUICK_ADD_NAME,
  type QuickAddForm,
} from './quickAddModel.ts';
import { useEntryForm } from './useEntryForm.ts';

interface Shared {
  db: PoeDb;
  settings: FoodSettings;
  onDone: () => void;
}

interface FormProps extends Shared {
  day: Pick<FoodEntry, 'id' | 'date' | 'timeZone'>;
  initial: QuickAddForm;
  /** The entry being changed; null for a new one. */
  logged: FoodEntry | null;
}

function QuickAddFields({ db, day, initial, logged, settings, onDone }: FormProps) {
  const { form, change, errors, question, save, remove } = useEntryForm({
    db,
    id: day.id,
    logged,
    initial,
    build: (f: QuickAddForm) => buildQuickAdd(day, f, settings, logged),
    onDone,
  });
  return (
    <form aria-label={QUICK_ADD_NAME} onSubmit={save} noValidate>
      <PageHeader title={QUICK_ADD_NAME} detail={dayText(day.date)} back={DAY_VIEW} />
      <Card label="Nutrients">
        {QUICK_ADD_FIELDS.map(({ key, label, unit }) => (
          <p key={key} style={row}>
            <label className="field">
              <span>{label}</span>
              <input
                inputMode="decimal"
                autoComplete="off"
                size={6}
                autoFocus={key === 'kcal' && logged === null}
                value={form.values[key]}
                onFocus={(e) => {
                  e.target.select();
                }}
                onChange={(e) => {
                  change({ ...form, values: { ...form.values, [key]: e.target.value } });
                }}
              />
              {unit}
            </label>
            {/* Up here, because the keypad of a phone covers the end of the form. */}
            {key === 'kcal' && (
              <button type="submit" className="primary">
                Save
              </button>
            )}
          </p>
        ))}
        <FormErrors errors={errors} />
        <p style={row}>
          <label className="field text">
            <span>Name (optional)</span>
            <input
              autoComplete="off"
              size={16}
              maxLength={120}
              placeholder={QUICK_ADD_NAME}
              value={form.name}
              onChange={(e) => {
                change({ ...form, name: e.target.value });
              }}
            />
          </label>
        </p>
        <p className="detail">Saved as assumed. A field left empty is saved as not known.</p>
      </Card>
      <Card label="Time and meal">
        <TimeAndMeal settings={settings} form={form} onChange={change} />
      </Card>
      <FormEnd errors={null} onDelete={logged && remove} />
      <ChangedDialog what={`${logged?.name ?? QUICK_ADD_NAME} on ${dayText(day.date)}`} question={question} />
    </form>
  );
}

interface NewProps extends Shared {
  /** The day the entry is logged on, and its time zone. */
  date: string;
  timeZone: string;
  /** The current clock time; null on a past day (Q39). */
  time: string | null;
  /** The meal picked on the add screen, if any (Q40). */
  meal: string | null;
  newId: () => string;
}

/** `#/food/quick`: kcal and optional macros without a food (M3d plan §1). */
export function NewQuickAdd({ date, timeZone, time, meal, newId, ...rest }: NewProps) {
  // One id per visit, so a double tap on Save logs one entry.
  const [id] = useState(newId);
  return <QuickAddFields day={{ id, date, timeZone }} initial={newQuickAddForm(time, meal)} logged={null} {...rest} />;
}

/** A logged quick add, to change or delete (Q35). */
export function EditQuickAdd({ entry, ...rest }: Shared & { entry: FoodEntry }) {
  return <QuickAddFields day={entry} initial={loggedQuickAddForm(entry)} logged={entry} {...rest} />;
}

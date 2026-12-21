import { useState, type ReactNode, type SyntheticEvent } from 'react';
import { useFood } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodRepo } from '../../storage/repos/foodRepo.ts';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { ValidationError } from '../../storage/validation.ts';
import { BASIS_UNIT, NUTRIENT_BASES } from '../../types/food.ts';
import { FormEnd } from './EntryFields.tsx';
import {
  buildFood,
  capitalized,
  convertedKcal,
  entriesToUpdate,
  foodForm,
  issueText,
  kcalWarning,
  MAIN_NUTRIENTS,
  MORE_NUTRIENTS,
  newFoodForm,
  sourceChoices,
  type FoodForm,
  type ServingRow,
} from './foodEditorModel.ts';
import { FOOD_SOURCE_LABELS, fmtAmount, row } from './format.ts';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** A number with this unit after it; text without one. */
  unit?: string;
  inputMode?: 'decimal' | 'numeric' | 'text';
  autoFocus?: boolean;
  children?: ReactNode;
}

function Field({ label, value, onChange, unit, inputMode = unit === undefined ? 'text' : 'decimal', autoFocus = false, children }: FieldProps) {
  return (
    <p style={row}>
      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ minWidth: '7rem' }}>{label}</span>
        <input
          inputMode={inputMode}
          autoComplete="off"
          size={unit === undefined ? 18 : 6}
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
          }}
        />
        {unit}
      </label>
      {children}
    </p>
  );
}

interface ChipsProps<T extends string> {
  label: string;
  options: readonly { value: T; text: string }[];
  value: T | null;
  onPick: (value: T) => void;
}

function Chips<T extends string>({ label, options, value, onPick }: ChipsProps<T>) {
  return (
    <span role="group" aria-label={label} style={{ ...row, display: 'inline-flex', margin: 0 }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="chip"
          aria-pressed={o.value === value}
          onClick={() => {
            onPick(o.value);
          }}
        >
          {o.text}
        </button>
      ))}
    </span>
  );
}

function Servings({ servings, unit, onChange }: { servings: ServingRow[]; unit: string; onChange: (next: ServingRow[]) => void }) {
  const set = (index: number, change: Partial<ServingRow>) => {
    onChange(servings.map((s, i) => (i === index ? { ...s, ...change } : s)));
  };
  return (
    <fieldset>
      <legend>Servings (optional)</legend>
      {servings.map((s, i) => {
        const n = String(i + 1);
        return (
          // Rows have no id, and every input is controlled, so the position is a safe key.
          <p key={i} style={{ ...row, flexWrap: 'nowrap' }}>
            <input
              aria-label={`Serving ${n} name`}
              placeholder="1 rohlík"
              autoComplete="off"
              size={8}
              style={{ flex: '1 1 0', minWidth: 0 }}
              value={s.label}
              onChange={(e) => {
                set(i, { label: e.target.value });
              }}
            />
            =
            <label style={{ whiteSpace: 'nowrap' }}>
              <input
                aria-label={`Serving ${n} amount`}
                inputMode="decimal"
                autoComplete="off"
                size={5}
                value={s.amount}
                onChange={(e) => {
                  set(i, { amount: e.target.value });
                }}
              />{' '}
              {unit}
            </label>
            <button
              type="button"
              aria-label={`Remove serving ${n}`}
              onClick={() => {
                onChange(servings.filter((_, j) => j !== i));
              }}
            >
              ×
            </button>
          </p>
        );
      })}
      <button
        type="button"
        onClick={() => {
          onChange([...servings, { label: '', amount: '' }]);
        }}
      >
        Add serving
      </button>
    </fieldset>
  );
}

interface EditorProps {
  db: PoeDb;
  id: string;
  /** The stored food; null for a new one. */
  food: Food | null;
  /** The name typed in the search (Q44). */
  name: string;
  entries: readonly FoodEntry[];
  back: { href: string; label: string };
  /** After saving or deleting. */
  onDone: () => void;
}

function EditorForm({ db, id, food, name, entries, back, onDone }: EditorProps) {
  // As opened: a version that sync brings in meanwhile must not be overwritten unseen.
  const [base] = useState(food);
  const [initial] = useState(() => (food === null ? newFoodForm(name) : foodForm(food)));
  const [form, setForm] = useState<FoodForm>(initial);
  const [updateEntries, setUpdateEntries] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const change = (next: Partial<FoodForm>) => {
    setForm({ ...form, ...next });
    setErrors([]);
  };
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      setErrors(error instanceof ValidationError ? error.issues.map(issueText) : [String(error)]);
      return;
    }
    onDone();
  };
  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    const result = buildFood(id, form, base);
    if (result.ok) {
      void run(() => createFoodRepo(db).save(result.content, { basedOn: base?.revision ?? null, updateEntries }));
    } else {
      setErrors(result.errors);
    }
  };

  const unit = BASIS_UNIT[form.basis];
  const kcal = convertedKcal(form);
  const warning = kcalWarning(form);
  const logged = base === null ? { updatable: 0, other: 0 } : entriesToUpdate(entries, base, form.basis);
  const title = base?.name ?? 'New food';
  return (
    <form aria-label={title} onSubmit={save} noValidate>
      <h3 style={{ marginBottom: '0.25rem', overflowWrap: 'anywhere' }}>{title}</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        {base?.archived && 'Archived. '}A nutrient left empty is saved as not known.
      </p>

      <Field
        label="Name (Czech)"
        value={form.name}
        autoFocus={base === null && name === ''}
        onChange={(v) => {
          change({ name: v });
        }}
      />
      <Field
        label="English name"
        value={form.nameEn}
        onChange={(v) => {
          change({ nameEn: v });
        }}
      />
      <Field
        label="Brand"
        value={form.brand}
        onChange={(v) => {
          change({ brand: v });
        }}
      />
      <Field
        label="Barcode"
        value={form.barcode}
        inputMode="numeric"
        onChange={(v) => {
          change({ barcode: v });
        }}
      />

      <fieldset>
        <legend>Nutrients per 100 {unit}</legend>
        <Chips
          label="Values are per"
          options={NUTRIENT_BASES.map((b) => ({ value: b, text: `per 100 ${BASIS_UNIT[b]}` }))}
          value={form.basis}
          onPick={(basis) => {
            change({ basis });
          }}
        />
        <Field
          label="Energy"
          value={form.energy}
          unit=""
          autoFocus={base === null && name !== ''}
          onChange={(v) => {
            change({ energy: v });
          }}
        >
          <Chips
            label="Unit of energy"
            options={[
              { value: 'kcal', text: 'kcal' },
              { value: 'kJ', text: 'kJ' },
            ]}
            value={form.energyUnit}
            onPick={(energyUnit) => {
              change({ energyUnit });
            }}
          />
          {kcal !== null && <span className="muted">= {fmtAmount(kcal)} kcal</span>}
        </Field>
        {MAIN_NUTRIENTS.map((f) => (
          <Field
            key={f.key}
            label={f.label}
            unit={f.unit}
            value={form.nutrients[f.key]}
            onChange={(v) => {
              change({ nutrients: { ...form.nutrients, [f.key]: v } });
            }}
          />
        ))}
        {warning !== null && <p role="status">{warning}</p>}
        <details open={MORE_NUTRIENTS.some((f) => initial.nutrients[f.key] !== '')}>
          <summary style={{ padding: '0.75rem 0' }}>Sugars, saturated fat, salt, caffeine, alcohol</summary>
          {MORE_NUTRIENTS.map((f) => (
            <Field
              key={f.key}
              label={f.label}
              unit={f.unit}
              value={form.nutrients[f.key]}
              onChange={(v) => {
                change({ nutrients: { ...form.nutrients, [f.key]: v } });
              }}
            >
              {f.key === 'alcoholG' && <span className="muted">grams, not % vol</span>}
            </Field>
          ))}
        </details>
      </fieldset>

      <Servings
        servings={form.servings}
        unit={unit}
        onChange={(servings) => {
          change({ servings });
        }}
      />

      <fieldset>
        <legend>Source</legend>
        <Chips
          label="Source"
          options={sourceChoices(base).map((s) => ({ value: s, text: capitalized(FOOD_SOURCE_LABELS[s]) }))}
          value={form.source}
          onPick={(source) => {
            change({ source });
          }}
        />
        {form.source === 'label' && (
          <p className="muted">Typed from the package: saved as measured. EU label tolerances apply.</p>
        )}
        {form.source === 'own' && <p className="muted">Not from a label: saved as assumed.</p>}
        <label style={{ display: 'block', marginTop: '0.5rem' }}>
          Note (optional)
          <textarea
            rows={2}
            style={{ display: 'block', width: '100%', boxSizing: 'border-box', font: 'inherit' }}
            value={form.note}
            onChange={(e) => {
              change({ note: e.target.value });
            }}
          />
        </label>
      </fieldset>

      {logged.updatable > 0 && (
        <>
          <label style={{ display: 'flex', alignItems: 'center', minHeight: '44px', gap: '0.25rem' }}>
            <input
              type="checkbox"
              checked={updateEntries}
              onChange={(e) => {
                setUpdateEntries(e.target.checked);
              }}
            />
            Also update {logged.updatable} past {logged.updatable === 1 ? 'entry' : 'entries'}
          </label>
          <p className="muted" style={{ marginTop: 0 }}>
            Without this, they keep the values they were logged with. Updating changes past intake, and with it the
            TDEE estimate.
          </p>
        </>
      )}
      {logged.other > 0 && (
        <p className="muted">
          {logged.other} past {logged.other === 1 ? 'entry was' : 'entries were'} logged in{' '}
          {unit === 'g' ? 'ml' : 'g'}, which cannot be turned into {unit}, and will stay as logged.
        </p>
      )}
      <FormEnd
        errors={errors}
        // A food with entries can only be archived, so it shows no Delete.
        onDelete={
          base !== null && logged.updatable + logged.other === 0 ? () => void run(() => createFoodRepo(db).delete(id)) : null
        }
        back={back}
      />
    </form>
  );
}

interface NewProps extends Omit<EditorProps, 'id' | 'food' | 'entries' | 'onDone'> {
  newId: () => string;
  /** Gets the new food's id. */
  onDone: (id: string) => void;
}

/** `#/food/edit/new`: a new food (Q44). */
export function NewFood({ newId, onDone, ...rest }: NewProps) {
  // One id per visit, so a double tap on Save makes one food.
  const [id] = useState(newId);
  return (
    <EditorForm
      id={id}
      food={null}
      entries={[]}
      onDone={() => {
        onDone(id);
      }}
      {...rest}
    />
  );
}

/** `#/food/edit/<id>`. Give it a `key` of the food id. */
export function EditFood({ id, ...rest }: Omit<EditorProps, 'food' | 'name'>) {
  const food = useFood(id, rest.db);
  if (food.status === 'error') return <p role="alert">Could not read the database.</p>;
  if (food.status === 'loading') return <p>Loading…</p>;
  if (food.value?.kind !== 'food') {
    return (
      <p>
        {food.value === null ? 'Food not found.' : 'Recipes cannot be edited yet.'}{' '}
        <a href={rest.back.href}>{rest.back.label}</a>
      </p>
    );
  }
  return <EditorForm id={id} food={food.value} name="" {...rest} />;
}

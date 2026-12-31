import { Fragment, useRef, useState, type ReactNode } from 'react';
import type { DensityQuality } from '../../storage/schema/food.ts';
import { PACKAGE_WORDS, spoonsToOffer, type ServingRow } from './foodEditorModel.ts';
import { row } from './format.ts';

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

export function Field({ label, value, onChange, unit, inputMode = unit === undefined ? 'text' : 'decimal', autoFocus = false, children }: FieldProps) {
  return (
    <p style={row}>
      <label className={unit === undefined ? 'field text' : 'field'}>
        <span>{label}</span>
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

/** One of a few options. */
export function Chips<T extends string>({ label, options, value, onPick }: ChipsProps<T>) {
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

interface DensityQualityChipsProps {
  /** Null until picked. */
  value: DensityQuality | null;
  /** The drink, where a form has more than one density. */
  drink?: string;
  onPick: (value: DensityQuality) => void;
}

/** How a typed density was found (Q60). */
export function DensityQualityChips({ value, drink, onPick }: DensityQualityChipsProps) {
  return (
    <Chips
      label={drink === undefined ? 'How the density was found' : `How the density of ${drink} was found`}
      options={[
        { value: 'measured', text: 'Weighed' },
        { value: 'assumed', text: 'Estimate' },
      ]}
      value={value}
      onPick={onPick}
    />
  );
}

interface ServingsProps {
  servings: readonly ServingRow[];
  unit: string;
  /** An example of a name. */
  placeholder?: string;
  /** Offers spoons and cups for a serving just added (`b-59`). */
  hasSpoons?: boolean;
  onChange: (next: ServingRow[]) => void;
}

export function Servings({ servings, unit, placeholder = '1 rohlík', hasSpoons = false, onChange }: ServingsProps) {
  /** The row added last: the spoons stand below it until it has a name of its own. */
  const [added, setAdded] = useState<number | null>(null);
  const amounts = useRef<(HTMLInputElement | null)[]>([]);
  const set = (index: number, change: Partial<ServingRow>) => {
    onChange(servings.map((s, i) => (i === index ? { ...s, ...change } : s)));
  };
  return (
    <fieldset className="card">
      <legend>Servings (optional)</legend>
      {servings.map((s, i) => {
        const n = String(i + 1);
        const spoons = hasSpoons && i === added ? spoonsToOffer(servings, i) : [];
        const size = (
          <p style={{ ...row, flexWrap: 'nowrap' }}>
            {s.isPackage ? (
              <span>{s.label === '' ? 'Package' : s.label}</span>
            ) : (
              <input
                aria-label={`Serving ${n} name`}
                placeholder={placeholder}
                autoComplete="off"
                size={8}
                style={{ flex: '1 1 0', minWidth: 0 }}
                value={s.label}
                onChange={(e) => {
                  set(i, { label: e.target.value });
                }}
              />
            )}
            =
            <label style={{ whiteSpace: 'nowrap' }}>
              <input
                ref={(input) => {
                  amounts.current[i] = input;
                }}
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
                setAdded(added === null || added === i ? null : added - (i < added ? 1 : 0));
              }}
            >
              ×
            </button>
          </p>
        );
        return (
          // Rows have no id, and every input is controlled, so the position is a safe key.
          <Fragment key={i}>
            {s.isPackage && (
              <>
                <p style={{ marginBottom: '0.5rem' }}>What is this package called? For a multipack, check the size too.</p>
                <Chips
                  label="Name of the package"
                  options={PACKAGE_WORDS.map((word) => ({ value: `1 ${word}`, text: word }))}
                  value={s.label}
                  onPick={(label) => {
                    set(i, { label });
                  }}
                />
              </>
            )}
            {size}
            {spoons.length > 0 && (s.label === '' || spoons.includes(s.label)) && (
              <>
                <Chips
                  label="Spoons and cups"
                  options={spoons.map((label) => ({ value: label, text: label.slice(2) }))}
                  value={s.label}
                  onPick={(label) => {
                    set(i, { label });
                    amounts.current[i]?.focus();
                  }}
                />
                <p className="detail" style={{ marginBottom: '0.75rem' }}>
                  {unit === 'g' ? 'Weigh one level spoon of this food once and type the grams.' : `Measure one level spoon once and type the ${unit}.`}
                </p>
              </>
            )}
          </Fragment>
        );
      })}
      <button
        type="button"
        onClick={() => {
          onChange([...servings, { label: '', amount: '' }]);
          setAdded(servings.length);
        }}
      >
        Add serving
      </button>
    </fieldset>
  );
}

interface PastEntriesProps {
  /** From `entriesToUpdate`. */
  counts: { updatable: number; other: number };
  /** The unit the food or recipe has now. */
  unit: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** "Also update past entries" (Q6); shows nothing for a food never logged. */
export function PastEntries({ counts: { updatable, other }, unit, checked, onChange }: PastEntriesProps) {
  return (
    <>
      {updatable > 0 && (
        <>
          <label style={{ display: 'flex', alignItems: 'center', minHeight: '44px', gap: '0.25rem' }}>
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => {
                onChange(e.target.checked);
              }}
            />
            Also update {updatable} past {updatable === 1 ? 'entry' : 'entries'}
          </label>
          <p className="muted" style={{ marginTop: 0 }}>
            Without this, they keep the values they were logged with. Updating changes past intake, and with it the
            TDEE estimate.
          </p>
        </>
      )}
      {other > 0 && (
        <p className="muted">
          {other} past {other === 1 ? 'entry was' : 'entries were'} logged in {unit === 'g' ? 'ml' : 'g'}, which cannot
          be turned into {unit}, and will stay as logged.
        </p>
      )}
    </>
  );
}

interface RecipeUpdatesProps {
  /** From `recipesToUpdate`. */
  updates: { updatable: number; kept: readonly string[] };
  /** Caused by a density typed in the editor of another recipe (Q59), not by saving a food. */
  byDensity?: boolean;
}

/** What Delete does to a food or recipe that is still used (Q47). */
export function DeleteNote({ isUsed }: { isUsed: boolean }) {
  if (!isUsed) return null;
  return (
    <p className="muted">
      Delete takes it out of the library and the search. Your log and the recipes that use it stay as they are, and
      logging it again brings it back.
    </p>
  );
}

/** What saving does to the recipes that use a food (Q49); shows nothing without one. */
export function RecipeUpdates({ updates: { updatable, kept }, byDensity = false }: RecipeUpdatesProps) {
  const recipes = `${String(updatable)} ${byDensity ? 'other ' : ''}${updatable === 1 ? 'recipe' : 'recipes'}`;
  return (
    <>
      {updatable > 0 && (
        <p className="muted">
          {byDensity
            ? `Saving the density also recomputes ${recipes}; a raw total weighed there is replaced by the computed one.`
            : `Saving also recomputes ${recipes}.`}{' '}
          Entries already logged from {updatable === 1 ? 'it' : 'them'} keep their values.
        </p>
      )}
      {kept.length > 0 && (
        <p className="muted">
          Cannot be recomputed and will keep {kept.length === 1 ? 'its' : 'their'} values: {kept.join(', ')}. Open{' '}
          {kept.length === 1 ? 'the recipe' : 'each recipe'} to fix it.
        </p>
      )}
    </>
  );
}

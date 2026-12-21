import type { ReactNode } from 'react';
import type { ServingRow } from './foodEditorModel.ts';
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

interface ServingsProps {
  servings: readonly ServingRow[];
  unit: string;
  /** An example of a name. */
  placeholder?: string;
  onChange: (next: ServingRow[]) => void;
}

export function Servings({ servings, unit, placeholder = '1 rohlík', onChange }: ServingsProps) {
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
              placeholder={placeholder}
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

import { useRef, useState, type SyntheticEvent } from 'react';
import { offerUndo } from '../../app/undo.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { useSupplement } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createSupplementRepo, type SupplementContent } from '../../storage/repos/supplementRepo.ts';
import { DOSE_UNITS, INGREDIENT_UNITS, type Supplement } from '../../storage/schema/supplement.ts';
import { ValidationError } from '../../storage/validation.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { Chips, Field } from './EditorFields.tsx';
import { FormEnd } from './EntryFields.tsx';
import { row } from './format.ts';
import {
  buildSupplement,
  caffeinePerUnitText,
  caffeineText,
  DOSE_QUALITY_LABELS,
  doseChangeText,
  ingredientPerUnitText,
  ingredientText,
  newSupplementForm,
  supplementForm,
  supplementIssueText,
  usualDoseText,
  withCaffeine,
  withIngredientRow,
  withNewIngredient,
  type IngredientRow,
  type SupplementForm,
} from './supplementEditorModel.ts';

interface IngredientProps {
  n: number;
  name: string;
  amount: string;
  unit: IngredientRow['unit'];
  perUnit: string | null;
  onChange: (change: Partial<Omit<IngredientRow, 'stored'>>) => void;
  onRemove: () => void;
}

function Ingredient({ n, name, amount, unit, perUnit, onChange, onRemove }: IngredientProps) {
  const label = `Ingredient ${String(n)}`;
  return (
    <div className="ingredient" role="group" aria-label={label}>
      <p style={{ ...row, flexWrap: 'nowrap' }}>
        <input
          aria-label={`${label} name`}
          placeholder="Name on the label"
          autoComplete="off"
          style={{ flex: 1, minWidth: 0 }}
          value={name}
          onChange={(e) => {
            onChange({ name: e.target.value });
          }}
        />
        <button type="button" aria-label={`Remove ingredient ${String(n)}`} onClick={onRemove}>
          ×
        </button>
      </p>
      <p style={row}>
        <input
          aria-label={`${label} amount`}
          inputMode="decimal"
          autoComplete="off"
          style={{ width: '5rem' }}
          value={amount}
          onChange={(e) => {
            onChange({ typed: e.target.value });
          }}
        />
        <Chips
          label={`${label} unit`}
          options={INGREDIENT_UNITS.map((u) => ({ value: u, text: u }))}
          value={unit}
          onPick={(picked) => {
            onChange({ unit: picked });
          }}
        />
        {perUnit !== null && <span className="muted">{perUnit}</span>}
      </p>
    </div>
  );
}

interface EditorProps {
  db: PoeDb;
  id: string;
  /** The stored supplement; null for a new one. */
  supplement: Supplement | null;
  /** The log has entries of it. */
  isUsed: boolean;
  back: { href: string; label: string };
  /** After saving or deleting. */
  onDone: () => void;
}

function EditorForm({ db, id, supplement, isUsed, back, onDone }: EditorProps) {
  // As opened: a version that sync brings in meanwhile must not be overwritten unseen.
  const [base] = useState(supplement);
  const [form, setForm] = useState<SupplementForm>(() => (base === null ? newSupplementForm() : supplementForm(base)));
  const [errors, setErrors] = useState<string[]>([]);
  /** The ingredients last sent to be saved: an error names one by its place. */
  const sent = useRef<SupplementContent['ingredients']>(undefined);

  const update = (next: SupplementForm) => {
    setForm(next);
    setErrors([]);
  };
  const change = (next: Partial<SupplementForm>) => {
    update({ ...form, ...next });
  };
  const onError = (error: unknown) => {
    setErrors(error instanceof ValidationError ? error.issues.map((i) => supplementIssueText(i, sent.current)) : [String(error)]);
  };
  const { save: put, question } = useAskBeforeOverwriting<SupplementContent, Supplement>({
    write: (content, edit) => createSupplementRepo(db).save(content, edit),
    onSaved: onDone,
    onTakeOther: onDone,
    onError,
  });
  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    const result = buildSupplement(id, form, base);
    if (result.ok) {
      sent.current = result.content.ingredients;
      void put(result.content, base);
    } else {
      setErrors(result.errors);
    }
  };
  const remove = () => {
    createSupplementRepo(db)
      .delete(id)
      .then((deleted) => {
        if (deleted !== null) offerUndo(deleted.record.name, deleted);
        onDone();
      }, onError);
  };

  const title = base?.name ?? 'New supplement';
  const dose = usualDoseText(form);
  const doseChange = doseChangeText(form, base);
  const caffeinePerUnit = caffeinePerUnitText(form, base);
  return (
    <form aria-label={title} onSubmit={save} noValidate>
      <PageHeader title={title} back={back} />
      <Card label="Supplement">
        {base?.archived && <p className="muted">Archived.</p>}
        <Field
          label="Name"
          value={form.name}
          autoFocus={base === null}
          onChange={(name) => {
            change({ name });
          }}
        />
        <Field
          label="Usual dose"
          unit=""
          value={form.usualDose}
          onChange={(usualDose) => {
            change({ usualDose });
          }}
        />
        <Chips
          label="Unit of the dose"
          options={DOSE_UNITS.map((u) => ({ value: u, text: u }))}
          value={form.doseUnit}
          onPick={(doseUnit) => {
            change({ doseUnit });
          }}
        />
        <p>How the dose is known</p>
        <Chips
          label="How the dose is known"
          options={(['measured', 'estimated'] as const).map((q) => ({ value: q, text: DOSE_QUALITY_LABELS[q] }))}
          value={form.doseQuality}
          onPick={(doseQuality) => {
            change({ doseQuality });
          }}
        />
        <p className="detail">Weighed or counted is saved as measured, a scoop as estimated.</p>
        <label style={{ display: 'flex', alignItems: 'center', minHeight: '44px', gap: '0.25rem' }}>
          <input
            type="checkbox"
            checked={form.daily}
            onChange={(e) => {
              change({ daily: e.target.checked });
            }}
          />
          Taken daily
        </label>
      </Card>

      <fieldset className="card">
        <legend>In the usual dose{dose === null ? '' : `, ${dose}`}</legend>
        <p className="detail">Type what the label says for this dose; the app stores it per unit. Left empty, it is saved as not known. If it has no caffeine, type 0.</p>
        {doseChange !== null && <p role="status">{doseChange}</p>}
        <Field
          label="Caffeine"
          unit="mg"
          value={caffeineText(form, base)}
          onChange={(typed) => {
            update(withCaffeine(form, typed, base));
          }}
        >
          {caffeinePerUnit !== null && <span className="muted">{caffeinePerUnit}</span>}
        </Field>
        <h4 style={{ margin: '0.75rem 0 0' }}>Other ingredients (optional)</h4>
        <p className="detail">Not the caffeine: it has its own field above.</p>
        {form.ingredients.map((ingredient, i) => (
          <Ingredient
            // Rows have no id, and every input is controlled, so the position is a safe key.
            key={i}
            n={i + 1}
            name={ingredient.name}
            amount={ingredientText(ingredient, form, base)}
            unit={ingredient.unit}
            perUnit={ingredientPerUnitText(ingredient, form, base)}
            onChange={(next) => {
              update(withIngredientRow(form, i, next, base));
            }}
            onRemove={() => {
              change({ ingredients: form.ingredients.filter((_, j) => j !== i) });
            }}
          />
        ))}
        <button
          type="button"
          onClick={() => {
            update(withNewIngredient(form));
          }}
        >
          Add ingredient
        </button>
      </fieldset>

      <Card label="Note">
        <label style={{ display: 'block' }}>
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
      </Card>

      {base !== null && isUsed && !base.archived && (
        <p className="muted">It has entries in the log, so Delete only archives it. The entries stay as they are.</p>
      )}
      <FormEnd
        errors={errors}
        // Archived and still used: there is nothing left to delete.
        onDelete={base !== null && !(base.archived && isUsed) ? remove : null}
      />
      <ChangedDialog what={`the supplement ${title}`} question={question} />
    </form>
  );
}

type PageProps = Pick<EditorProps, 'db' | 'back' | 'onDone'>;

/** `#/food/supplement/new`. */
export function NewSupplement({ newId, ...rest }: PageProps & { newId: () => string }) {
  // One id per visit, so a double tap on Save makes one supplement.
  const [id] = useState(newId);
  return <EditorForm id={id} supplement={null} isUsed={false} {...rest} />;
}

/** `#/food/supplement/<id>`. Give it a `key` of the id. */
export function EditSupplement({ id, ...rest }: PageProps & { id: string }) {
  const stored = useSupplement(id, rest.db);
  // Still open when another device deletes it: saving then asks (`y-1`).
  const [opened, setOpened] = useState<Supplement | null>(null);
  if (opened === null && stored.status === 'ready' && stored.value.supplement !== null) setOpened(stored.value.supplement);
  if (stored.status === 'error') return <p role="alert">Could not read the database.</p>;
  if (stored.status === 'loading') return <p>Loading…</p>;
  const shown = opened ?? stored.value.supplement;
  if (shown === null) {
    return (
      <>
        <PageHeader title="Supplement" back={rest.back} />
        <p>Supplement not found.</p>
      </>
    );
  }
  return <EditorForm id={id} supplement={shown} isUsed={stored.value.isUsed} {...rest} />;
}

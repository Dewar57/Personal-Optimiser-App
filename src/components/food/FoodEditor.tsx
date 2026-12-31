import { useState, type SyntheticEvent } from 'react';
import type { OffLookup } from '../../adapters/food/openFoodFacts.ts';
import { offerUndo } from '../../app/undo.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { useFood, useFoods } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import { usesFood } from '../../storage/recipeUpdate.ts';
import { createFoodRepo, type FoodContent } from '../../storage/repos/foodRepo.ts';
import type { Food, FoodEntry } from '../../storage/schema/food.ts';
import { ValidationError } from '../../storage/validation.ts';
import { BASIS_UNIT, NUTRIENT_BASES } from '../../types/food.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { Chips, DeleteNote, DensityQualityChips, Field, PastEntries, RecipeUpdates, Servings } from './EditorFields.tsx';
import { FormEnd } from './EntryFields.tsx';
import {
  buildFood,
  capitalized,
  convertedAlcoholG,
  convertedKcal,
  densityOf,
  energyAlcohol,
  entriesToUpdate,
  foodForm,
  isEnergyAlcohol,
  issueText,
  kcalWarning,
  LABEL_NUTRIENTS,
  newFoodForm,
  OTHER_NUTRIENTS,
  recipesToUpdate,
  sourceChoices,
  withAlcoholUnit,
  withCaffeineUnit,
  withEnergyAlcohol,
  withEnergyUnit,
  type FoodBase,
  type FoodForm,
} from './foodEditorModel.ts';
import { fmtInt } from '../energy/format.ts';
import { FOOD_SOURCE_LABELS, fmtAmount } from './format.ts';
import { FdcCitation } from './FdcCitation.tsx';
import { NdbCitation } from './NdbCitation.tsx';
import { LookupNotice, OffCitation, ProductFacts } from './OffProduct.tsx';

interface EditorProps {
  db: PoeDb;
  id: string;
  /** The stored food; null for a new one. */
  food: Food | null;
  /** The name typed in the search (Q44). */
  name: string;
  /** A barcode just looked up on Open Food Facts, whatever came of it (plan §6). */
  lookup?: OffLookup;
  entries: readonly FoodEntry[];
  /** The library, for the recipes that use this food (Q49). */
  foods: readonly Food[];
  back: { href: string; label: string };
  /** After saving, and after deleting without `onDeleted`. */
  onDone: () => void;
  onDeleted?: () => void;
}

function EditorForm({ db, id, food, name, lookup, entries, foods, back, onDone, onDeleted = onDone }: EditorProps) {
  // As opened: a version that sync brings in meanwhile must not be overwritten unseen.
  const [base] = useState(food);
  // A found product fills in the form like a stored food, but nothing is stored yet.
  const [prefill] = useState<FoodBase | null>(() => food ?? (lookup?.status === 'found' ? lookup.draft : null));
  const [initial] = useState(() => (prefill === null ? newFoodForm(name, lookup?.barcode) : foodForm(prefill)));
  const [form, setForm] = useState<FoodForm>(initial);
  const [updateEntries, setUpdateEntries] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const change = (next: Partial<FoodForm>) => {
    setForm({ ...form, ...next });
    setErrors([]);
  };
  const onError = (error: unknown) => {
    setErrors(error instanceof ValidationError ? error.issues.map(issueText) : [String(error)]);
  };
  const { save: put, question } = useAskBeforeOverwriting<FoodContent, Food>({
    write: (content, { basedOn, keepOther = false }) =>
      createFoodRepo(db).save(content, { basedOn: basedOn?.revision ?? null, keepOther, updateEntries }),
    onSaved: onDone,
    onTakeOther: onDone,
    onError,
  });
  const remove = () => {
    createFoodRepo(db)
      .delete(id)
      .then((deleted) => {
        if (deleted !== null) offerUndo(deleted.record.name, deleted);
        onDeleted();
      }, onError);
  };
  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    const result = buildFood(id, form, prefill);
    if (result.ok) {
      void put(result.content, base);
    } else {
      setErrors(result.errors);
    }
  };

  const unit = BASIS_UNIT[form.basis];
  const kcal = convertedKcal(form, prefill);
  const warning = kcalWarning(form, prefill);
  const alcoholG = convertedAlcoholG(form, prefill);
  const fromEnergy = energyAlcohol(form, prefill);
  // % vol picked, then changed to per 100 g: still shown, so it can be undone.
  const picksAlcoholUnit = form.basis === '100ml' || form.alcoholUnit === 'vol';
  // The same the other way round: only a food per 100 g is a dry leaf.
  const picksCaffeineUnit = form.basis === '100g' || form.caffeineUnit === 'perG';
  const asEdited = base && { ...base, basis: form.basis, densityGPerMl: densityOf(form) };
  const logged = asEdited === null ? { updatable: 0, other: 0 } : entriesToUpdate(entries, asEdited);
  const isUsed = logged.updatable + logged.other > 0 || foods.some((f) => usesFood(f, id));
  const recipes = asEdited === null ? { updatable: 0, kept: [] } : recipesToUpdate(foods, [asEdited]);
  const title = base?.name ?? 'New food';
  return (
    <form aria-label={title} onSubmit={save} noValidate>
      <PageHeader title={title} back={back} />
      {lookup !== undefined && <LookupNotice lookup={lookup} />}
      <Card label="Food">
        {base?.archived && <p className="muted">Archived.</p>}

        <Field
          label="Name (Czech)"
          value={form.name}
          autoFocus={prefill === null && name === ''}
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
      </Card>

      <fieldset className="card">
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
          autoFocus={prefill === null && name !== ''}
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
              change(withEnergyUnit(form, energyUnit, prefill));
            }}
          />
          {kcal !== null && <span className="muted">= {fmtAmount(kcal)} kcal</span>}
        </Field>
        {LABEL_NUTRIENTS.map((f) => (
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
        <p className="detail">A nutrient left empty is saved as not known.</p>
        {warning !== null && <p role="status">{warning}</p>}
        <details open={OTHER_NUTRIENTS.some((f) => initial.nutrients[f.key] !== '') || energyAlcohol(initial, prefill) !== null}>
          <summary style={{ padding: '0.75rem 0' }}>Caffeine, alcohol</summary>
          {OTHER_NUTRIENTS.map((f) => (
            <Field
              key={f.key}
              label={f.label}
              // Its unit is on the chips where there are any.
              unit={(f.key === 'alcoholG' ? picksAlcoholUnit : picksCaffeineUnit) ? '' : f.unit}
              value={form.nutrients[f.key]}
              onChange={(v) => {
                change({ nutrients: { ...form.nutrients, [f.key]: v } });
              }}
            >
              {f.key === 'caffeineMg' && picksCaffeineUnit && (
                <Chips
                  label="Unit of caffeine"
                  options={[
                    { value: 'per100', text: 'mg per 100 g' },
                    { value: 'perG', text: 'mg per g of dry leaf' },
                  ]}
                  value={form.caffeineUnit}
                  onPick={(caffeineUnit) => {
                    change(withCaffeineUnit(form, caffeineUnit, prefill));
                  }}
                />
              )}
              {f.key === 'caffeineMg' && form.caffeineUnit === 'perG' && (
                <span className="muted">For yerba mate: an entry then asks for the dry leaf in the gourd.</span>
              )}
              {f.key === 'alcoholG' && picksAlcoholUnit && (
                <Chips
                  label="Unit of alcohol"
                  options={[
                    { value: 'g', text: 'g' },
                    { value: 'vol', text: '% vol' },
                  ]}
                  value={form.alcoholUnit}
                  onPick={(alcoholUnit) => {
                    change(withAlcoholUnit(form, alcoholUnit, prefill));
                  }}
                />
              )}
              {f.key === 'alcoholG' && alcoholG !== null && <span className="muted">= {alcoholG} g</span>}
              {f.key === 'alcoholG' && fromEnergy !== null && !isEnergyAlcohol(form, fromEnergy) && (
                <button
                  type="button"
                  onClick={() => {
                    change(withEnergyAlcohol(form, fromEnergy));
                  }}
                >
                  Fill from the energy
                </button>
              )}
            </Field>
          ))}
          {fromEnergy !== null && (
            <p className="detail">
              {fmtInt(fromEnergy.gapKcal)} of the {fmtInt(prefill?.nutrients.kcal ?? 0)} kcal are not explained by protein,
              fat, carbohydrate and fibre.{' '}
              {isEnergyAlcohol(form, fromEnergy)
                ? 'The alcohol is found from them: divided by 7 kcal per g, as if all of them were alcohol. A convention of the app, so estimated.'
                : 'In an alcoholic drink that is mostly the alcohol, which NutriDatabáze does not state. Fill it in only for such a drink.'}
            </p>
          )}
        </details>
        {form.basis === '100ml' && (
          <Field
            label="Density"
            unit="g/ml"
            value={form.density}
            onChange={(v) => {
              change({ density: v });
            }}
          >
            {form.density.trim() === '' ? (
              <span className="muted">optional; lets a recipe weigh it</span>
            ) : (
              <DensityQualityChips
                value={form.densityQuality}
                onPick={(densityQuality) => {
                  change({ densityQuality });
                }}
              />
            )}
          </Field>
        )}
      </fieldset>

      <Servings
        servings={form.servings}
        unit={unit}
        hasSpoons
        onChange={(servings) => {
          change({ servings });
        }}
      />

      <fieldset className="card">
        <legend>Source</legend>
        <Chips
          label="Source"
          options={sourceChoices(prefill).map((s) => ({ value: s, text: capitalized(FOOD_SOURCE_LABELS[s]) }))}
          value={form.source}
          onPick={(source) => {
            change({ source });
          }}
        />
        {form.source === 'fdc' && prefill?.sourceRef?.fdcId !== undefined && <FdcCitation fdcId={prefill.sourceRef.fdcId} />}
        {form.source === 'ndb' && prefill?.sourceRef?.ndbVersion !== undefined && <NdbCitation version={prefill.sourceRef.ndbVersion} />}
        {form.source === 'off' && (
          <>
            {prefill?.sourceRef?.offCode !== undefined && prefill.sourceRef.retrievedOn !== undefined && (
              <OffCitation code={prefill.sourceRef.offCode} retrievedOn={prefill.sourceRef.retrievedOn} />
            )}
            <label style={{ display: 'flex', alignItems: 'center', minHeight: '44px', gap: '0.25rem' }}>
              <input
                type="checkbox"
                checked={form.labelChecked}
                onChange={(e) => {
                  change({ labelChecked: e.target.checked });
                }}
              />
              Checked against the label
            </label>
            <p className="muted" style={{ marginTop: 0 }}>
              {form.labelChecked
                ? 'Every value is as on the package: saved as measured. EU label tolerances apply.'
                : 'Typed in by contributors, who make mistakes: saved as assumed until checked. If you correct a value from the package, pick Label.'}
            </p>
          </>
        )}
        {form.source === 'label' && <p className="muted">Typed from the package: saved as measured. EU label tolerances apply.</p>}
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

      {prefill?.facts !== undefined && <ProductFacts facts={prefill.facts} code={prefill.sourceRef?.offCode} />}

      {base !== null && <PastEntries counts={logged} unit={unit} checked={updateEntries} onChange={setUpdateEntries} />}
      <RecipeUpdates updates={recipes} />
      {!base?.archived && <DeleteNote isUsed={isUsed} />}
      <FormEnd
        errors={errors}
        // Archived and still used: there is nothing left to delete.
        onDelete={base !== null && !(base.archived && isUsed) ? remove : null}
      />
      <ChangedDialog what={`the food ${title}`} question={question} />
    </form>
  );
}

interface NewProps extends Omit<EditorProps, 'id' | 'food' | 'entries' | 'foods' | 'onDone'> {
  newId: () => string;
  /** Gets the new food's id. */
  onDone: (id: string) => void;
}

/** `#/food/edit/new`: a new food (Q44), empty or from a barcode that was looked up. */
export function NewFood({ newId, onDone, ...rest }: NewProps) {
  // One id per visit, so a double tap on Save makes one food.
  const [id] = useState(newId);
  return (
    <EditorForm
      id={id}
      food={null}
      entries={[]}
      foods={[]}
      onDone={() => {
        onDone(id);
      }}
      {...rest}
    />
  );
}

/** `#/food/edit/<id>`. Give it a `key` of the food id. */
export function EditFood({ id, ...rest }: Omit<EditorProps, 'food' | 'foods' | 'name' | 'lookup'>) {
  const food = useFood(id, rest.db);
  const foods = useFoods(rest.db);
  // Still open when another device deletes the food: saving then asks (`y-1`).
  const [opened, setOpened] = useState<Food | null>(null);
  if (opened === null && food.status === 'ready' && food.value !== null) setOpened(food.value);
  if (food.status === 'error' || foods.status === 'error') return <p role="alert">Could not read the database.</p>;
  if (food.status === 'loading' || foods.status === 'loading') return <p>Loading…</p>;
  const shown = opened ?? food.value;
  if (shown?.kind !== 'food') {
    return (
      <>
        <PageHeader title="Food" back={rest.back} />
        <p>{shown === null ? 'Food not found.' : <a href={`#/food/recipe/${id}`}>This is a recipe: open it.</a>}</p>
      </>
    );
  }
  return <EditorForm id={id} food={shown} foods={foods.value} name="" {...rest} />;
}

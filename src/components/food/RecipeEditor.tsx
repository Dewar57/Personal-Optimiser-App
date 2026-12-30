import { useMemo, useState, type SyntheticEvent } from 'react';
import { buildFoodSearchIndex, foodUse, searchFoods } from '../../adapters/food/search.ts';
import { navigate } from '../../app/useHashRoute.ts';
import { offerUndo } from '../../app/undo.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { useFoods } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodRepo } from '../../storage/repos/foodRepo.ts';
import type { DensityQuality, Food, FoodEntry } from '../../storage/schema/food.ts';
import { ValidationError } from '../../storage/validation.ts';
import { AMOUNT_UNITS, BASIS_UNIT } from '../../types/food.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { fmtInt } from '../energy/format.ts';
import {
  Chips,
  DeleteNote,
  DensityQualityChips,
  Field,
  PastEntries,
  RecipeUpdates,
  Servings,
} from './EditorFields.tsx';
import { FormEnd } from './EntryFields.tsx';
import { entriesToUpdate, issueText, LABEL_NUTRIENTS, OTHER_NUTRIENTS } from './foodEditorModel.ts';
import { fmtAmount, row } from './format.ts';
import {
  buildRecipe,
  ingredientUnit,
  lacksDensity,
  newRecipeDraft,
  recipeDraftOf,
  recipePreview,
  recipesOfDensities,
  withIngredient,
  withIngredients,
  type FoodsById,
  type IngredientRow,
  type RecipeDraft,
  type RecipeForm,
  type RecipeFormResult,
  type RecipePreview,
} from './recipeEditorModel.ts';

/** Most search results shown at once. */
const MAX_RESULTS = 10;

function Nutrients({ values, foods }: { values: NonNullable<RecipePreview['values']>; foods: FoodsById }) {
  const { fields, unknownIn } = values;
  const line = ({ key, label, unit }: (typeof LABEL_NUTRIENTS | typeof OTHER_NUTRIENTS)[number]) => {
    const value = fields.nutrients[key];
    const lacking = (unknownIn[key] ?? []).map((id) => foods.get(id)?.name ?? id);
    return (
      <li key={key}>
        {label}: {value == null ? `not known (no value in ${lacking.join(', ')})` : `${fmtAmount(value)} ${unit}`}
      </li>
    );
  };
  return (
    <>
      <p>
        <strong>{fmtInt(fields.nutrients.kcal)} kcal</strong>{' '}
        <span className="muted">
          · {fields.quality} · divided by the {fields.recipe.cookedYieldG === undefined ? 'raw' : 'cooked'} weight
        </span>
      </p>
      <ul>{LABEL_NUTRIENTS.map(line)}</ul>
      <details>
        <summary style={{ padding: '0.75rem 0' }}>Caffeine, alcohol</summary>
        <ul>{OTHER_NUTRIENTS.map(line)}</ul>
      </details>
    </>
  );
}

interface IngredientProps {
  row: IngredientRow;
  foods: FoodsById;
  density: string;
  densityQuality: DensityQuality | null;
  onChange: (change: Partial<IngredientRow>) => void;
  onDensity: (density: string) => void;
  onDensityQuality: (quality: DensityQuality) => void;
  onRemove: () => void;
}

function Ingredient({
  row: ingredient,
  foods,
  density,
  densityQuality,
  onChange,
  onDensity,
  onDensityQuality,
  onRemove,
}: IngredientProps) {
  const food = foods.get(ingredient.foodId);
  const name = food?.name ?? 'Food no longer in the library';
  const unit = ingredientUnit(ingredient, foods);
  return (
    <li className="ingredient">
      <span style={{ overflowWrap: 'anywhere' }}>{name}</span>
      <span style={{ ...row, margin: 0 }}>
        {food && (
          <input
            aria-label={`Amount of ${name}`}
            inputMode="decimal"
            autoComplete="off"
            size={6}
            // Only a food just added has no amount.
            autoFocus={ingredient.amount === ''}
            value={ingredient.amount}
            onChange={(e) => {
              onChange({ amount: e.target.value });
            }}
          />
        )}
        {food && (food.basis === '100ml' || unit === 'ml') ? (
          <Chips
            label={`Unit of ${name}`}
            options={AMOUNT_UNITS.map((u) => ({ value: u, text: u }))}
            value={unit}
            onPick={(picked) => {
              onChange({ unit: picked });
            }}
          />
        ) : (
          food && unit
        )}
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove}>
          ×
        </button>
      </span>
      {food?.ediblePortion != null && food.ediblePortion < 1 && (
        <span className="muted">Only the part you eat, without peel, bones or stones.</span>
      )}
      {food && lacksDensity(food) && (
        <label style={{ ...row, margin: 0 }}>
          Density{' '}
          <input
            aria-label={`Density of ${name}`}
            inputMode="decimal"
            autoComplete="off"
            size={5}
            value={density}
            onChange={(e) => {
              onDensity(e.target.value);
            }}
          />{' '}
          g/ml <span className="muted">not known; if entered, it is saved with the drink</span>
        </label>
      )}
      {food && lacksDensity(food) && density.trim() !== '' && (
        <DensityQualityChips drink={name} value={densityQuality} onPick={onDensityQuality} />
      )}
    </li>
  );
}

interface FormProps {
  db: PoeDb;
  /** The stored recipe as it is now; null for a new one. */
  recipe: Food | null;
  foods: readonly Food[];
  entries: readonly FoodEntry[];
  /** The current local date, for ranking results by use. */
  today: string;
  /** Unsaved changes kept from before, or null. */
  draft: RecipeDraft | null;
  onDraft: (draft: RecipeDraft | null) => void;
  newId: () => string;
  /** The address of this page; a missing food is added on a page below it. */
  href: string;
  back: { href: string; label: string };
  /** After saving or deleting; null when the recipe is gone. */
  onDone: (recipeId: string | null) => void;
}

function RecipeEditorForm({ db, recipe, foods, entries, today, draft, onDraft, newId, href, back, onDone }: FormProps) {
  const byId = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);
  const fresh = () => (recipe === null ? newRecipeDraft(newId()) : recipeDraftOf(recipe, byId));
  // As opened: a version that sync brings in meanwhile must not be overwritten unseen.
  const [opened, setOpened] = useState(fresh);
  const [query, setQuery] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  // Foods only, no recipes (Q50).
  const index = useMemo(() => buildFoodSearchIndex(foods.filter((f) => f.kind === 'food')), [foods]);
  const use = useMemo(() => foodUse(entries, today), [entries, today]);

  const current = draft ?? opened;
  const { base, id, form, updateEntries } = current;
  const update = (next: RecipeDraft) => {
    onDraft(next);
    setErrors([]);
  };
  const change = (next: Partial<RecipeForm>) => {
    update({ ...current, form: { ...form, ...next } });
  };
  const onError = (error: unknown) => {
    setErrors(error instanceof ValidationError ? error.issues.map(issueText) : [String(error)]);
  };
  const { save: put, question } = useAskBeforeOverwriting<Extract<RecipeFormResult, { ok: true }>, Food>({
    write: ({ content, densities }, { basedOn, keepOther = false }) =>
      createFoodRepo(db).saveRecipe(content, { basedOn, keepOther, updateEntries, densities }),
    onSaved: () => {
      onDone(id);
    },
    onTakeOther: (other) => {
      onDone(other?.id ?? null);
    },
    onError,
  });
  const remove = () => {
    createFoodRepo(db)
      .delete(id)
      .then((deleted) => {
        if (deleted !== null) offerUndo(deleted.record.name, deleted);
        onDone(null);
      }, onError);
  };
  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    const result = buildRecipe(id, form, byId);
    if (result.ok) {
      void put(result, base);
    } else {
      setErrors(result.errors);
    }
  };

  const preview = recipePreview(form, byId);
  const rawTotalG = preview.values?.fields.recipe.rawTotalG ?? null;
  const typed = query.trim();
  const results = typed === '' ? [] : searchFoods(index, typed, use);
  const logged = base === null ? { updatable: 0, other: 0 } : entriesToUpdate(entries, base);
  // Recipes hold only foods (Q50), so no recipe uses this one.
  const isUsed = logged.updatable + logged.other > 0;
  const title = base?.name ?? 'New recipe';
  return (
    <form aria-label={title} onSubmit={save} noValidate>
      <PageHeader title={title} back={back} />
      <Card label="Recipe">
        {base?.archived && <p className="muted">Archived.</p>}
        {draft !== null && (
          <p className="muted" style={row}>
            Not saved yet.
            <button
              type="button"
              onClick={() => {
                setOpened(fresh());
                setQuery('');
                setErrors([]);
                onDraft(null);
              }}
            >
              Discard changes
            </button>
          </p>
        )}

        <Field
          label="Name (Czech)"
          value={form.name}
          autoFocus={base === null && form.name === '' && form.ingredients.length === 0}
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
      </Card>

      <fieldset className="card">
        <legend>Ingredients, raw</legend>
        <ul className="rows" aria-label="Ingredients">
          {form.ingredients.map((ingredient, i) => (
            // A food can be listed twice, and every input is controlled, so the position is a safe key.
            <Ingredient
              key={i}
              row={ingredient}
              foods={byId}
              density={form.densities[ingredient.foodId] ?? ''}
              densityQuality={form.densityQualities[ingredient.foodId] ?? null}
              onChange={(next) => {
                change(
                  withIngredients(
                    form,
                    form.ingredients.map((r, j) => (j === i ? { ...r, ...next } : r)),
                  ),
                );
              }}
              onDensity={(density) => {
                change({ densities: { ...form.densities, [ingredient.foodId]: density } });
              }}
              onDensityQuality={(quality) => {
                change({ densityQualities: { ...form.densityQualities, [ingredient.foodId]: quality } });
              }}
              onRemove={() => {
                change(
                  withIngredients(
                    form,
                    form.ingredients.filter((_, j) => j !== i),
                  ),
                );
              }}
            />
          ))}
        </ul>
        <p style={row}>
          <input
            type="search"
            aria-label="Add an ingredient"
            placeholder="Add an ingredient"
            autoComplete="off"
            style={{ flex: '1 1 12rem' }}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              // Enter searches here; it must not save the recipe.
              if (e.key === 'Enter') e.preventDefault();
            }}
          />
        </p>
        {typed !== '' && (
          <>
            <ul aria-label="Results" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {results.slice(0, MAX_RESULTS).map((f) => (
                <li key={f.id} style={{ margin: '0.25rem 0' }}>
                  <button
                    type="button"
                    aria-label={`Add ${f.name}`}
                    style={{ width: '100%', textAlign: 'left', overflowWrap: 'anywhere' }}
                    onClick={() => {
                      update(withIngredient(current, f.id));
                      setQuery('');
                    }}
                  >
                    {[
                      f.name,
                      ...(f.brand ? [f.brand] : []),
                      `${fmtInt(f.nutrients.kcal)} kcal per 100 ${BASIS_UNIT[f.basis]}`,
                      f.quality,
                    ].join(' · ')}
                  </button>
                </li>
              ))}
            </ul>
            <p role="status" className="muted">
              {results.length === 0 && 'No food found. A recipe cannot be an ingredient.'}
              {results.length > MAX_RESULTS &&
                `Showing ${String(MAX_RESULTS)} of ${fmtInt(results.length)}. Type more to narrow it down.`}
            </p>
            <p>
              <button
                type="button"
                onClick={() => {
                  // Kept as a draft, so the recipe is still here after the food is saved (Q53).
                  onDraft(current);
                  navigate(`${href}/food/${encodeURIComponent(typed)}`);
                }}
              >
                New food “{typed}”
              </button>
            </p>
          </>
        )}
      </fieldset>

      <fieldset className="card">
        <legend>Weight</legend>
        {rawTotalG !== null && !preview.asksRawTotal && <p>Raw total: {fmtAmount(rawTotalG)} g</p>}
        {preview.asksRawTotal && (
          <Field
            label="Raw total"
            unit="g"
            value={form.rawTotal}
            onChange={(v) => {
              change({ rawTotal: v });
            }}
          >
            <span className="muted">cleared when an ingredient changes</span>
          </Field>
        )}
        <Field
          label="Cooked weight"
          unit="g"
          value={form.cookedYield}
          onChange={(v) => {
            change({ cookedYield: v });
          }}
        >
          <span className="muted">optional</span>
        </Field>
        <p className="muted">
          Weigh the finished dish without the pot. Only the change in weight is counted, not nutrients or alcohol lost
          in cooking.
        </p>
      </fieldset>

      <fieldset className="card">
        <legend>Per 100 g of the {form.cookedYield.trim() === '' ? 'dish' : 'cooked dish'}</legend>
        <div aria-label="Recipe nutrition" role="group">
          {preview.values ? <Nutrients values={preview.values} foods={byId} /> : preview.needs.length === 0 && <p>–</p>}
          {preview.needs.map((need) => (
            <p key={need} role="status">
              {need}
            </p>
          ))}
        </div>
      </fieldset>

      <Servings
        servings={form.servings}
        unit="g"
        placeholder="1 porce"
        onChange={(servings) => {
          change({ servings });
        }}
      />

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

      <PastEntries
        counts={logged}
        unit="g"
        checked={updateEntries}
        onChange={(checked) => {
          update({ ...current, updateEntries: checked });
        }}
      />
      <RecipeUpdates updates={recipesOfDensities(current, byId)} byDensity />
      {!base?.archived && <DeleteNote isUsed={isUsed} />}
      <FormEnd
        errors={errors}
        // Archived and still used: there is nothing left to delete.
        onDelete={base !== null && !(base.archived && isUsed) ? remove : null}
      />
      <ChangedDialog what={`the recipe ${title}`} question={question} />
    </form>
  );
}

/** `#/food/recipe/<id>`, or `new` for the id. Give it a `key` of the id. */
export function RecipeEditor({ id, ...rest }: Omit<FormProps, 'recipe' | 'foods'> & { id: string }) {
  const foods = useFoods(rest.db);
  // Still open when another device deletes the recipe: saving then asks (`y-1`).
  const [opened, setOpened] = useState(rest.draft?.base ?? null);
  const found = foods.status === 'ready' ? foods.value.find((f) => f.id === id) : undefined;
  if (opened === null && found !== undefined) setOpened(found);
  if (foods.status === 'error') return <p role="alert">Could not read the database.</p>;
  if (foods.status === 'loading') return <p>Loading…</p>;
  const stored = found ?? opened ?? undefined;
  if (id !== 'new' && stored?.kind !== 'recipe') {
    return (
      <>
        <PageHeader title="Recipe" back={rest.back} />
        <p>{stored === undefined ? 'Recipe not found.' : 'This is a food, not a recipe.'}</p>
      </>
    );
  }
  return <RecipeEditorForm recipe={stored ?? null} foods={foods.value} {...rest} />;
}

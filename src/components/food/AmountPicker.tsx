import { CAFFEINE_REFERENCE_MG } from '../../engines/nutrition/foodMath.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import type { PoeDb } from '../../storage/db.ts';
import { MAX_AMOUNT, type Food, type FoodEntry, type FoodSettings } from '../../storage/schema/food.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { fmtInt } from '../energy/format.ts';
import { dayText } from '../dateText.ts';
import { EvidenceMark } from '../EvidenceMark.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { parseDecimal } from '../parseNumber.ts';
import {
  amountPreview,
  buildAmountEntry,
  parseAmount,
  servingCount,
  withServing,
  withTypedAmount,
  type AmountForm,
  type AmountItem,
  type AmountPreview,
} from './amountModel.ts';
import { FormEnd, FormErrors, TimeAndMeal } from './EntryFields.tsx';
import { caffeineText, DAY_VIEW, fmtAmount, row } from './format.ts';
import { useEntryForm } from './useEntryForm.ts';

function Preview({ preview }: { preview: AmountPreview | null }) {
  if (preview === null) return <p aria-label="Nutrition">–</p>;
  const { nutrients: n, quality } = preview;
  const macros = [
    ['protein', n.proteinG],
    ['fat', n.fatG],
    ['carbohydrate', n.carbsG],
    ['fibre', n.fibreG],
  ] as const;
  const caffeine = caffeineText(n);
  return (
    <p aria-label="Nutrition">
      <strong>{fmtInt(n.kcal)} kcal</strong>
      {' · '}
      {macros.map(([label, g]) => (g === null ? `${label} not known` : `${fmtInt(g)} g ${label}`)).join(' · ')}
      {caffeine !== null && ` · ${caffeine}`}
      <span className="muted"> · {quality}</span>
    </p>
  );
}

/** When the caffeine of a gourd of mate counts, and the reference for a day, the same below and above it (D36). */
function MateNotes({ drunkOverMin, time }: Pick<AmountForm, 'drunkOverMin' | 'time'>) {
  const min = parseDecimal(drunkOverMin);
  return (
    <>
      {min === null && (
        <p className="detail">Without a length, all the caffeine counts at the start{time === '' ? '' : `, ${time}`}.</p>
      )}
      {typeof min === 'number' && (
        <p className="detail">
          The caffeine is spread evenly over {fmtInt(min)} min{time === '' ? '' : ` from ${time}`}. That is a convention: the first servings give the most{' '}
          <EvidenceMark level={EVIDENCE.mateSpread.level} items={[{ name: 'even spread', reason: `${EVIDENCE.mateSpread.sentence}.` }]} />
        </p>
      )}
      <p className="detail">
        For comparison: up to {CAFFEINE_REFERENCE_MG} mg of caffeine a day, from all sources{' '}
        <EvidenceMark level={EVIDENCE.caffeineReference.level} items={[{ name: 'caffeine reference', reason: `${EVIDENCE.caffeineReference.sentence}.` }]} />
      </p>
    </>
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
  /** The food's editor, which comes back here; null when there is none to open. */
  editHref: string | null;
  /** The logged entry as it was opened, which also shows Delete; null for a new one. */
  logged: FoodEntry | null;
  /** After saving or deleting. */
  onDone: () => void;
}

/** Amount, time and meal of one food entry, new or already logged (M3d plan §1; Q33, Q35, Q37), with the length of a mate session (D36). */
export function AmountPicker({ db, item, food, initial, settings, note, editHref, logged, onDone }: Props) {
  const { id, date, name, unit } = item.base;
  const { form, change, errors, question, save, remove } = useEntryForm({
    db,
    id,
    logged,
    initial,
    build: (f: AmountForm) => buildAmountEntry(item, f, settings),
    onDone,
  });
  const amount = parseAmount(form.amount);
  const picked = item.servings.find((s) => form.byServing && s.label === form.servingLabel);
  const count = picked && amount !== null ? servingCount(amount, picked) : null;
  const ediblePortion = food?.ediblePortion ?? 1;

  return (
    <form aria-label={name} onSubmit={save} noValidate>
      <PageHeader title={name} detail={`${food?.brand ? `${food.brand} · ` : ''}${dayText(date)}`} back={DAY_VIEW} />
      <Card>
        {note && <p className="muted">{note}</p>}

        <p style={row}>
          <label>
            {item.isLeaf ? 'Dry leaf' : 'Amount'}{' '}
            <input
              inputMode="decimal"
              autoComplete="off"
              size={6}
              // With an amount filled in, the keypad would only be in the way.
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
          {/* Up here, because the keypad of a phone covers the end of the form. */}
          <button type="submit" className="primary">
            Save
          </button>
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
        <FormErrors errors={errors} />
        {item.isLeaf && (
          <>
            <p className="muted">Weigh the dry leaf that goes into the gourd. Refills add nothing: the caffeine is that of the whole filling.</p>
            <p style={row}>
              <label>
                Drunk over{' '}
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  size={4}
                  value={form.drunkOverMin}
                  onChange={(e) => {
                    change({ ...form, drunkOverMin: e.target.value });
                  }}
                />{' '}
                min
              </label>
              <span className="muted">optional</span>
            </p>
          </>
        )}
        {ediblePortion < 1 && (
          <p className="muted">
            Enter only the part you eat, without peel, bones or stones (about {fmtInt(ediblePortion * 100)} % of the
            whole food).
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
        {item.isLeaf && <MateNotes drunkOverMin={form.drunkOverMin} time={form.time} />}
      </Card>
      <Card label="Time and meal">
        <TimeAndMeal settings={settings} form={form} onChange={change} />
      </Card>
      {editHref !== null && (
        <Card label="Food">
          <RowList>
            <Row title="Edit food" detail={food?.note} href={editHref} />
          </RowList>
        </Card>
      )}
      <FormEnd errors={null} onDelete={logged && remove} />
      <ChangedDialog what={`${name} on ${dayText(date)}`} question={question} />
    </form>
  );
}

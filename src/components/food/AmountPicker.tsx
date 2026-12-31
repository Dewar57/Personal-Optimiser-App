import { useId, useMemo, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { EVIDENCE } from '../../evidence/rules.ts';
import type { FoodDayView } from '../../adapters/food/day-view.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createFoodRepo } from '../../storage/repos/foodRepo.ts';
import type { Food, FoodEntry, FoodSettings, Serving } from '../../storage/schema/food.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { fmtInt } from '../energy/format.ts';
import { dayText } from '../dateText.ts';
import { EvidenceMark } from '../EvidenceMark.tsx';
import { Icon } from '../icons.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { parseDecimal } from '../parseNumber.ts';
import {
  amountOf,
  amountPreview,
  buildAmountEntry,
  draftEntry,
  withoutServing,
  withServing,
  withTypedAmount,
  type AmountForm,
  type AmountItem,
  type AmountPreview,
} from './amountModel.ts';
import { CaffeineReference } from './CaffeineReference.tsx';
import { DayAfter } from './DayAfter.tsx';
import { FormEnd, FormErrors, TimeAndMeal } from './EntryFields.tsx';
import { FavouriteButton } from './FavouriteButton.tsx';
import { caffeineText, fmtAmount, row } from './format.ts';
import { useEntryForm } from './useEntryForm.ts';

/** What the amount holds. It keeps its place without an amount, so that nothing below moves while typing. */
function Preview({ item, preview }: { item: AmountItem; preview: AmountPreview | null }) {
  const n = preview?.nutrients;
  // What is not known does not wait for an amount: "not known" can take two lines.
  const perOne = n ?? item.nutrientsFor(1);
  const macros = [
    ['protein', n?.proteinG, perOne?.proteinG === null],
    ['carbs', n?.carbsG, perOne?.carbsG === null],
    ['fat', n?.fatG, perOne?.fatG === null],
    ['fibre', n?.fibreG, perOne?.fibreG === null],
  ] as const;
  const caffeine = n === undefined ? null : caffeineText(n);
  return (
    <div role="group" aria-label="Nutrition" className="entry-nutrition">
      <ul>
        <li>
          <strong>{n === undefined ? '–' : fmtInt(n.kcal)}</strong> <span className="detail">kcal</span>
        </li>
        {macros.map(([label, g, isUnknown]) => (
          <li key={label}>
            {isUnknown ? <span className="detail">not known</span> : <strong>{g == null ? '–' : `${fmtInt(g)} g`}</strong>}{' '}
            <span className="detail">{label}</span>
          </li>
        ))}
      </ul>
      <p className="detail">{preview === null ? '\u00a0' : [...(caffeine === null ? [] : [caffeine]), preview.quality].join(' · ')}</p>
    </div>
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
        <CaffeineReference />
      </p>
    </>
  );
}

/** Most servings shown at once; the others are behind More (design step 2, Q5). */
const MAX_SERVINGS = 4;

interface ServingsProps {
  servings: readonly Serving[];
  form: AmountForm;
  onChange: (next: AmountForm) => void;
}

/** The servings as buttons. The picked one is what the number field counts; a second tap goes back to g or ml. */
function Servings({ servings, form, onChange }: ServingsProps) {
  const [showsAll, setShowsAll] = useState(servings.length <= MAX_SERVINGS);
  return (
    <div role="group" aria-label="Servings" style={row}>
      {(showsAll ? servings : servings.slice(0, MAX_SERVINGS)).map((s) => {
        const isPicked = s.label === form.serving?.label;
        return (
          <button
            key={s.label}
            type="button"
            className="chip"
            aria-pressed={isPicked}
            onClick={() => {
              onChange(isPicked ? withoutServing(form) : withServing(form, s));
            }}
          >
            {s.label} = {fmtAmount(s.amount)} {s.unit}
          </button>
        );
      })}
      {!showsAll && (
        <button
          type="button"
          aria-label="More servings"
          onClick={() => {
            setShowsAll(true);
          }}
        >
          More
        </button>
      )}
    </div>
  );
}

interface AmountLineProps extends Pick<ServingsProps, 'form' | 'onChange'> {
  item: AmountItem;
  inputRef: RefObject<HTMLInputElement | null>;
  /** The last entry it was filled in from, in words. */
  lastTime: string | null;
  autoFocus: boolean;
  /** The buttons that log or save. */
  children: ReactNode;
}

/** The number field with its unit or serving, and the buttons on its line, where the keypad of a phone does not cover them. */
function AmountLine({ item, inputRef, form, onChange, lastTime, autoFocus, children }: AmountLineProps) {
  const id = useId();
  return (
    <>
      <div className="amount-head">
        <label htmlFor={id}>{item.isLeaf ? 'Dry leaf' : 'Amount'}</label>
        {lastTime !== null && <span className="detail">{lastTime}</span>}
      </div>
      <div className="amount-line">
        <input
          ref={inputRef}
          id={id}
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          aria-describedby={`${id}-unit`}
          value={form.amount}
          onFocus={(e) => {
            e.target.select();
          }}
          onChange={(e) => {
            onChange(withTypedAmount(form, e.target.value));
          }}
        />
        <span id={`${id}-unit`} className={form.serving === null ? 'amount-unit' : 'amount-unit detail'}>
          {form.serving === null ? item.base.unit : `× ${form.serving.label}`}
        </span>
        <div className="amount-buttons">{children}</div>
      </div>
    </>
  );
}

/** A button that logs, with a tick in place of its words once it did. */
function LogButton({ name, isTicked, ...button }: { name: string; isTicked: boolean } & Pick<ComponentProps<'button'>, 'type' | 'className' | 'onClick'>) {
  return (
    <button {...button} aria-label={name} data-ticked={isTicked}>
      <span>{name}</span>
      {isTicked && <Icon name="check" />}
    </button>
  );
}

/** The day `date` with `entry` in place of the logged one with this id, or without it. */
export type DayWith = (date: string, id: string, entry: FoodEntry | null) => FoodDayView;

interface Props {
  db: PoeDb;
  item: AmountItem;
  /** Null when the food is no longer in the library. */
  food: Food | null;
  initial: AmountForm;
  settings: FoodSettings;
  /** What there is to know about the food or its values, in plain words. */
  note: string | null;
  /** "Last time: 250 ml on 20.12.2026". */
  lastTime: string | null;
  /** The serving used last, which stands first. */
  lastServing: string | null;
  back: { href: string; label: string };
  dayWith: DayWith;
  /** The food's editor, which comes back here; null when there is none to open. */
  editHref: string | null;
}

/** A new entry has Log and Log and next, a logged one Save and Delete; with where each leads. */
type WaysOut =
  | { logged: null; onLogged: (entry: FoodEntry) => void; onNext: (entry: FoodEntry) => void }
  | {
      /** The entry as it was opened. */
      logged: FoodEntry;
      onDone: () => void;
    };

/** Amount, time and meal of one food entry, new or already logged (design step 2, §6; Q33, Q35, Q37), with the length of a mate session (D36). */
export function AmountPicker({ db, item, food, initial, settings, note, lastTime, lastServing, back, dayWith, editHref, ...ways }: Props & WaysOut) {
  const { logged } = ways;
  const { id, date, name, unit } = item.base;
  const input = useRef<HTMLInputElement>(null);
  const { form, change, errors, question, save, remove, log, isLogged } = useEntryForm({
    db,
    id,
    logged,
    initial,
    build: (f: AmountForm) => buildAmountEntry(item, f, settings),
    onDone: () => {
      if (ways.logged !== null) ways.onDone();
    },
  });
  /** Which of the two buttons logged it. */
  const [tapped, setTapped] = useState<'log' | 'next'>('log');
  // As it was opened, also once this entry is logged, or when sync brings another one.
  const [opened] = useState({ lastTime, lastServing });
  const isFirst = (s: Serving) => Number(s.label === opened.lastServing);
  const servings = [...item.servings].sort((a, b) => isFirst(b) - isFirst(a));
  const total = amountOf(form);
  // Typing computes the day once, not twice: the TDEE behind its targets takes some ms.
  const without = useMemo(() => dayWith(date, id, null), [dayWith, date, id]);
  const draft = draftEntry(item, form, settings);
  const after = draft === null ? without : dayWith(date, id, draft);
  const [starError, setStarError] = useState<string | null>(null);
  const ediblePortion = food?.ediblePortion ?? 1;

  // A deleted food that has entries is only archived (Q47). It is in no list, so a star would do nothing.
  const star = food !== null && !food.archived && (
    <FavouriteButton
      food={food}
      onTap={() => {
        createFoodRepo(db)
          .setFavourite(food.id, !food.favourite)
          .then(
            () => {
              setStarError(null);
            },
            (e: unknown) => {
              setStarError(e instanceof Error ? e.message : String(e));
            },
          );
      }}
    />
  );

  return (
    <form
      aria-label={name}
      onSubmit={(event) => {
        if (ways.logged !== null) {
          save(event);
          return;
        }
        event.preventDefault();
        if (!isLogged) setTapped('log');
        void log(ways.onLogged);
      }}
      noValidate
    >
      <PageHeader title={name} detail={`${food?.brand ? `${food.brand} · ` : ''}${dayText(date)}`} back={back} action={star} />
      {starError !== null && <p role="alert">{starError}</p>}
      <Card label="How much">
        {note && <p className="muted">{note}</p>}
        {/* With an amount filled in, the keypad would only be in the way. */}
        <AmountLine item={item} inputRef={input} form={form} onChange={change} lastTime={opened.lastTime} autoFocus={initial.amount === ''}>
          {ways.logged !== null ? (
            <button type="submit" className="primary">
              Save
            </button>
          ) : (
            <>
              <LogButton type="submit" className="primary" name="Log" isTicked={isLogged && tapped === 'log'} />
              <LogButton
                type="button"
                name="Log and next"
                isTicked={isLogged && tapped === 'next'}
                onClick={() => {
                  if (!isLogged) setTapped('next');
                  void log(ways.onNext);
                }}
              />
            </>
          )}
        </AmountLine>
        <div className="amount-under">
          {form.serving !== null && total !== null && (
            <strong role="status">
              = {fmtAmount(total)} {unit}
            </strong>
          )}
          <label>
            <input
              type="checkbox"
              checked={form.estimated}
              onChange={(e) => {
                change({ ...form, estimated: e.target.checked });
              }}
            />
            Estimated
          </label>
        </div>
        <FormErrors errors={errors} />
        <Preview item={item} preview={amountPreview(item, form)} />
        {ediblePortion < 1 && (
          <p className="muted">
            Enter only the part you eat, without peel, bones or stones (about {fmtInt(ediblePortion * 100)} % of the
            whole food).
          </p>
        )}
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
            <MateNotes drunkOverMin={form.drunkOverMin} time={form.time} />
          </>
        )}
        {servings.length > 0 && (
          <Servings
            servings={servings}
            form={form}
            onChange={(next) => {
              // The next digits replace the number, without one more tap into the field.
              flushSync(() => {
                change(next);
              });
              input.current?.focus();
              input.current?.select();
            }}
          />
        )}
      </Card>
      <DayAfter after={after} without={without} />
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

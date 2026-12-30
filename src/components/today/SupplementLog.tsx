import { useRef, useState, type SyntheticEvent } from 'react';
import { useSharedDay } from '../../app/day.ts';
import { offerUndo } from '../../app/undo.ts';
import { navigateReplacing, useHashSubPath } from '../../app/useHashRoute.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { isRemembered } from '../../hooks/useLiveQuery.ts';
import { useSupplement, useSupplementEntries } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createSupplementEntryRepo } from '../../storage/repos/supplementEntryRepo.ts';
import { dailyEntryId, type Supplement, type SupplementEntry } from '../../storage/schema/supplement.ts';
import type { SkippedEntry, TakenEntry } from '../../storage/supplementDose.ts';
import { ValidationError } from '../../storage/validation.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { dayText } from '../dateText.ts';
import { deviceTimeZone } from '../download.ts';
import { Field } from '../food/EditorFields.tsx';
import { FormEnd, FormErrors } from '../food/EntryFields.tsx';
import { row } from '../food/format.ts';
import { PageHeader } from '../PageHeader.tsx';
import { localDate } from '../parseNumber.ts';
import { timeForEntry } from './logTime.ts';
import { buildLoggedDose, buildNewDose, doseIssueText, doseNote, loggedDoseForm, newDoseForm, timesUsualText, type DoseForm, type DoseResult } from './supplementLogModel.ts';

const TODAY = { href: '#/today', label: 'Today' };
const toToday = () => {
  navigateReplacing(TODAY.href);
};
const DB_ERROR = <p role="alert">Could not read the database.</p>;

function NotFound({ what }: { what: string }) {
  return (
    <>
      <PageHeader title={what} back={TODAY} />
      <p>{what} not found.</p>
    </>
  );
}

/** Deletes at once, with Undo. */
async function deleteEntry(db: PoeDb, entry: SupplementEntry): Promise<void> {
  const deleted = await createSupplementEntryRepo(db).delete(entry.id);
  if (deleted !== null) offerUndo(`${deleted.record.name}, ${dayText(deleted.record.date)}`, deleted);
}

interface DoseFieldsProps {
  db: PoeDb;
  name: string;
  date: string;
  unit: Supplement['doseUnit'];
  initial: DoseForm;
  /** For a new dose; a logged entry does not know the usual dose of its day. */
  supplement: Supplement | null;
  build: (form: DoseForm) => DoseResult;
  /** The stored entry that saving replaces: the one being changed, or a skipped one. */
  basedOn: SupplementEntry | null;
  onDelete: (() => Promise<void>) | null;
}

/** Dose and time, with one Save beside the dose, where the keypad does not cover it. */
function DoseFields({ db, name, date, unit, initial, supplement, build, basedOn, onDelete }: DoseFieldsProps) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<string[]>([]);
  /** The entry last sent to be saved: an error names an ingredient by its place. */
  const sent = useRef<TakenEntry | null>(null);
  const change = (next: Partial<DoseForm>) => {
    setForm({ ...form, ...next });
    setErrors([]);
  };
  const onError = (error: unknown) => {
    setErrors(error instanceof ValidationError ? error.issues.map((i) => doseIssueText(i, sent.current)) : [String(error)]);
  };
  const { save, question } = useAskBeforeOverwriting<TakenEntry, SupplementEntry>({
    write: (entry, edit) => createSupplementEntryRepo(db).put(entry, edit),
    onSaved: toToday,
    onTakeOther: toToday,
    onError,
  });
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const result = build(form);
    if (result.ok) {
      sent.current = result.entry;
      void save(result.entry, basedOn);
    } else {
      setErrors(result.errors);
    }
  };
  const shown = build(form);
  const timesUsual = shown.ok && supplement !== null ? timesUsualText(shown.entry.dose, supplement) : null;
  return (
    <form aria-label={name} onSubmit={submit} noValidate>
      <PageHeader title={name} detail={dayText(date)} back={TODAY} />
      <Card label="Dose">
        <Field
          label="Dose"
          unit={unit === 'piece' && form.dose !== '1' ? 'pieces' : unit}
          value={form.dose}
          onChange={(dose) => {
            change({ dose });
          }}
        >
          <button type="submit" className="primary">
            Save
          </button>
        </Field>
        <FormErrors errors={errors} />
        {shown.ok && <p className="detail">{doseNote(shown.entry)}</p>}
        {timesUsual !== null && <p>{timesUsual}</p>}
        <p style={row}>
          <label>
            Time{' '}
            <input
              type="time"
              value={form.time}
              onChange={(e) => {
                change({ time: e.target.value });
              }}
            />
          </label>
          {form.time === '' && <span className="muted">no time</span>}
        </p>
      </Card>
      <FormEnd errors={null} onDelete={onDelete && (() => void onDelete().then(toToday, onError))} />
      <ChangedDialog what={`${name}, ${dayText(date)}`} question={question} />
    </form>
  );
}

interface NewDoseProps {
  db: PoeDb;
  supplement: Supplement;
  /** The skipped entry of that day, which saving replaces. */
  skipped: SupplementEntry | null;
  date: string;
  timeZone: string;
  /** Now; null on a past day. */
  time: string | null;
  newId: () => string;
}

function NewDose({ db, date, timeZone, time, newId, ...latest }: NewDoseProps) {
  // As opened: what the page shows is what it saves. One id per visit, so a double tap on Save logs one dose.
  const [{ supplement, skipped }] = useState(latest);
  const [id] = useState(() => skipped?.id ?? newId());
  return (
    <DoseFields
      db={db}
      name={supplement.name}
      date={date}
      unit={supplement.doseUnit}
      initial={newDoseForm(supplement, time)}
      supplement={supplement}
      build={(form) => buildNewDose(supplement, { id, date, timeZone }, form)}
      basedOn={skipped}
      onDelete={null}
    />
  );
}

/** A skipped entry has nothing to change: it is taken after all, or deleted. */
function Skipped({ db, entry }: { db: PoeDb; entry: SkippedEntry }) {
  const [errors, setErrors] = useState<string[]>([]);
  return (
    <>
      <PageHeader title={entry.name} detail={dayText(entry.date)} back={TODAY} />
      <Card label="Entry">
        <p>Skipped on this day.</p>
        <p>
          <a className="row" href={`#/today/supplement/${entry.supplementId}`}>
            Log a dose instead
          </a>
        </p>
      </Card>
      <FormErrors errors={errors} />
      <FormEnd
        errors={null}
        onDelete={() => {
          deleteEntry(db, entry).then(toToday, (e: unknown) => {
            setErrors([String(e)]);
          });
        }}
      />
    </>
  );
}

function LoggedDose({ db, id, entries }: { db: PoeDb; id: string; entries: readonly SupplementEntry[] }) {
  const stored = entries.find((e) => e.id === id);
  // As opened: a version that sync brings in meanwhile must not mix with the form (`y-1`).
  const [opened, setOpened] = useState(stored);
  if (opened === undefined && stored !== undefined) setOpened(stored);
  const entry = opened ?? stored;
  if (entry === undefined) return <NotFound what="Entry" />;
  if (entry.status === 'skipped') return <Skipped db={db} entry={entry} />;
  return (
    <DoseFields
      db={db}
      name={entry.name}
      date={entry.date}
      unit={entry.unit}
      initial={loggedDoseForm(entry)}
      supplement={null}
      build={(form) => buildLoggedDose(entry, form)}
      basedOn={entry}
      onDelete={() => deleteEntry(db, entry)}
    />
  );
}

interface PageProps {
  db: PoeDb;
  id: string;
  now: Date;
  timeZone: string;
  newId: () => string;
}

function NewDosePage({ db, id, now, timeZone, newId }: PageProps) {
  const { date } = useSharedDay(localDate(now, timeZone));
  const found = useSupplement(id, db);
  const entries = useSupplementEntries(db);
  if (found.status === 'error' || entries.status === 'error') return DB_ERROR;
  // The form copies its records once, so it waits for the stored ones.
  if (found.status === 'loading' || entries.status === 'loading' || isRemembered([entries])) return <p>Loading…</p>;
  const { supplement } = found.value;
  if (supplement === null) return <NotFound what="Supplement" />;
  const skipped = entries.value.find((e) => e.id === dailyEntryId(date, id) && e.status === 'skipped') ?? null;
  return <NewDose key={date} {...{ db, supplement, skipped, date, timeZone, newId }} time={timeForEntry(date, now, timeZone)} />;
}

function EntryPage({ db, id }: Pick<PageProps, 'db' | 'id'>) {
  const entries = useSupplementEntries(db);
  if (entries.status === 'error') return DB_ERROR;
  if (entries.status === 'loading' || isRemembered([entries])) return <p>Loading…</p>;
  return <LoggedDose db={db} id={id} entries={entries.value} />;
}

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
  newId?: () => string;
}

const randomId = () => crypto.randomUUID();

/** `#/today/supplement/<id>`: log one dose; `#/today/supplement-entry/<id>`: change or delete an entry (M3g plan §1). */
export function SupplementLog({ db = getDb(), now = new Date(), timeZone = deviceTimeZone(), newId = randomId }: Props) {
  const path = useHashSubPath();
  const [view, id = ''] = path.split('/');
  // It keeps the clock it was opened with: a form that is open at midnight saves on the day it began on.
  const [opened, setOpened] = useState({ path, now });
  if (opened.path !== path) setOpened({ path, now });
  return (
    <section className="food">
      {view === 'supplement-entry' ? (
        <EntryPage key={id} db={db} id={id} />
      ) : (
        <NewDosePage key={id} db={db} id={id} now={opened.now} timeZone={timeZone} newId={newId} />
      )}
    </section>
  );
}

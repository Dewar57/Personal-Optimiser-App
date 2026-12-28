import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { isPastDay } from '../../app/day.ts';
import { offerUndo } from '../../app/undo.ts';
import { navigate } from '../../app/useHashRoute.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { useLeaveGuard } from '../../hooks/useLeaveGuard.ts';
import { useLiveForm } from '../../hooks/useLiveForm.ts';
import { useMeasuringDay } from '../../hooks/useStore.ts';
import { dayValues } from '../../storage/dayValues.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createBodyMeasurementRepo } from '../../storage/repos/bodyMeasurementRepo.ts';
import { NOTE_MAX, type BodyMeasurement } from '../../storage/schema/body.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { sameRecord } from '../../storage/sync/records.ts';
import { isPresent, MISSING } from '../../types/quality.ts';
import type { SiteKey } from '../../types/body.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { DateField } from '../DateField.tsx';
import { dayText } from '../dateText.ts';
import { deviceTimeZone } from '../download.ts';
import { EvidenceMark } from '../EvidenceMark.tsx';
import { Icon } from '../icons.tsx';
import { Info } from '../Info.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { localDate } from '../parseNumber.ts';
import { Sheet } from '../Sheet.tsx';
import { writeDayValues } from '../today/useSaveDayValues.ts';
import { buildMeasurement, formFromMeasurement, GROUPS, isFilled, sitesOf, WAIST, type MeasureErrors, type ReadingTexts } from './measureForm.ts';
import { SiteFields } from './SiteFields.tsx';

const ADDRESS = '#/body/measure';
const BODY = '#/body';
const NO_ERRORS: MeasureErrors = { sites: {} };

/** The waist typed into the old day log. It stays stored until it is deleted; a new one of the same day counts instead. */
function OldWaist({ cm, hasNew, onDelete }: { cm: number; hasNew: boolean; onDelete: () => void }) {
  return (
    <div className="old-waist">
      <div>
        <span className="number">Old entry: {cm} cm</span>
        <span className="detail">
          {hasNew ? 'The new waist of this day counts; this one is only kept.' : 'Where on the body it was measured is not known. A new waist of this day counts instead.'}
        </span>
      </div>
      <button type="button" aria-label="Delete the old waist" onClick={onDelete}>
        Delete
      </button>
    </div>
  );
}

interface DayProps {
  db: PoeDb;
  date: string;
  today: string;
  timeZone: string;
  measurement: BodyMeasurement | null;
  log: DayLog | null;
  onPickDay: (date: string) => void;
}

/** The form of one day, with one Save for all of it. */
function MeasureDay({ db, date, today, timeZone, measurement, log, onPickDay }: DayProps) {
  const { form, clean, opened, change, reset, saved } = useLiveForm(measurement, formFromMeasurement);
  const [errors, setErrors] = useState<MeasureErrors>(NO_ERRORS);
  const [message, setMessage] = useState<string | null>(null);
  /** What Kuba folded or opened himself; else a group with values of the day is open. */
  const [toggled, setToggled] = useState<Partial<Record<string, boolean>>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const { leave, isAsking, stay, close, goNow } = useLeaveGuard(!sameRecord(form, clean));
  /** "Save" in the question on leaving: where to go once it is saved. */
  const afterSave = useRef<(() => void) | null>(null);
  const repo = createBodyMeasurementRepo(db);
  const { waistCm } = dayValues(log);

  useEffect(() => {
    // The first field with an error, also in a group that has just been opened.
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  const { save, question } = useAskBeforeOverwriting<BodyMeasurement | null, BodyMeasurement>({
    write: async (mine, edit) => {
      if (mine === null) offerUndo(`measurements of ${dayText(date)}`, await repo.delete(date, edit));
      else await repo.put(mine, edit);
    },
    onSaved: (mine) => {
      saved(mine, form);
      setMessage(mine === null ? null : `Saved: measurements of ${dayText(date)}.`);
      afterSave.current?.();
    },
    onTakeOther: (other) => {
      afterSave.current = null;
      reset(other);
      setMessage(`Nothing saved. ${other === null ? 'The day stays deleted' : 'The other version stays'}.`);
    },
    onError: (e) => {
      afterSave.current = null;
      setMessage(`Not saved: ${String(e)}`);
    },
  });

  async function submit(thenLeave: (() => void) | null) {
    setMessage(null);
    afterSave.current = thenLeave;
    const result = buildMeasurement(form, { date, timeZone: opened?.timeZone ?? timeZone });
    setErrors(result.ok ? NO_ERRORS : result.errors);
    if (!result.ok) {
      const wrong = Object.keys(result.errors.sites) as SiteKey[];
      const folded = GROUPS.filter(({ places }) => sitesOf(places).some((site) => wrong.includes(site)));
      setToggled((t) => ({ ...t, ...Object.fromEntries(folded.map(({ name }) => [name, true])) }));
      return;
    }
    if (result.measurement === null && opened === null) {
      setMessage('Nothing to save yet.');
      return;
    }
    await save(result.measurement, opened);
  }

  async function deleteOldWaist() {
    try {
      await writeDayValues({ db, date, timeZone }, { waistCm: MISSING });
    } catch (e) {
      setMessage(`Not deleted: ${String(e)}`);
    }
  }

  const changeSite = (site: SiteKey, texts: ReadingTexts) => {
    change((f) => ({ ...f, sites: { ...f.sites, [site]: texts } }));
    setErrors((e) => (e.sites[site] === undefined ? e : { ...e, sites: { ...e.sites, [site]: undefined } }));
    setMessage(null);
  };
  const hasReading = (site: SiteKey) => form.sites[site].some(isFilled);
  const fields = { form, errors, onChange: changeSite };

  return (
    <>
      <PageHeader
        title="Measure"
        back={{
          href: BODY,
          label: 'Body',
          onClick: (e) => {
            e.preventDefault();
            leave(() => {
              navigate(BODY);
            });
          },
        }}
      />
      <form
        ref={formRef}
        noValidate
        onSubmit={(e: SyntheticEvent) => {
          e.preventDefault();
          void submit(null);
        }}
      >
        <Card label="Day">
          <div className="tape-head">
            <span>
              Day{' '}
              <DateField
                label="Day"
                value={date}
                max={today}
                onChange={(day) => {
                  leave(() => {
                    onPickDay(day);
                  });
                }}
              />
            </span>
            <Info title="Measuring">
              <p>Everything is optional. Each site takes two readings; the app shows their mean and how far they are apart.</p>
              <p className="detail">
                Error, evidence {EVIDENCE.tapeError.level}: {EVIDENCE.tapeError.sentence}.
              </p>
              <p className="detail">
                Measure again, evidence {EVIDENCE.tapeMeasureAgain.level}: {EVIDENCE.tapeMeasureAgain.sentence}.
              </p>
            </Info>
          </div>
          <p className="detail">
            Best in the morning, before eating and training{' '}
            <EvidenceMark level={EVIDENCE.tapeTiming.level} items={[{ reason: `${EVIDENCE.tapeTiming.sentence}.` }]} />
          </p>
        </Card>
        <Card label="Waist">
          <SiteFields places={[WAIST]} {...fields} />
          {isPresent(waistCm) && <OldWaist cm={waistCm.value} hasNew={measurement?.sites.waist !== undefined} onDelete={() => void deleteOldWaist()} />}
        </Card>
        {GROUPS.map(({ name, places }) => {
          const sites = sitesOf(places);
          const isOpen = toggled[name] ?? sites.some((site) => measurement?.sites[site] !== undefined);
          return (
            <Card key={name} label={name}>
              <h3 className="fold">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    setToggled((t) => ({ ...t, [name]: !isOpen }));
                  }}
                >
                  <span>{name}</span>{' '}
                  <span className="line-value detail">
                    {sites.filter(hasReading).length} of {sites.length}
                  </span>
                  <Icon name={isOpen ? 'up' : 'down'} size={20} />
                </button>
              </h3>
              {isOpen && <SiteFields places={places} {...fields} />}
            </Card>
          );
        })}
        <Card label="Note">
          <label htmlFor="measure-note">Note for the day (optional)</label>
          <textarea
            id="measure-note"
            rows={2}
            maxLength={NOTE_MAX}
            placeholder="New tape, after training"
            aria-invalid={errors.note !== undefined}
            value={form.note}
            onChange={(e) => {
              const note = e.target.value;
              change((f) => ({ ...f, note }));
              setErrors(({ sites }) => ({ sites }));
              setMessage(null);
            }}
          />
          {errors.note !== undefined && (
            <p role="alert" className="error">
              {errors.note}
            </p>
          )}
        </Card>
        <button type="submit" className="primary wide-button">
          Save
        </button>
        {message !== null && <p role="status">{message}</p>}
      </form>
      {isAsking && (
        <Sheet title="Not saved yet" onClose={stay} isQuestion>
          <p>The measurements of {dayText(date)} have changes that are not saved.</p>
          <p className="button-row">
            <button
              type="button"
              className="primary"
              onClick={() => {
                close();
                void submit(goNow);
              }}
            >
              Save
            </button>
            <button type="button" onClick={goNow}>
              Leave without saving
            </button>
            <button type="button" onClick={stay}>
              Back to the form
            </button>
          </p>
        </Sheet>
      )}
      <ChangedDialog what={`measurements of ${dayText(date)}`} question={question} />
    </>
  );
}

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
}

/** A past day as it is; any other text, or a day to come, is today. */
const dayOr = (today: string, day: string | null): string => (day !== null && isPastDay(day, today) ? day : today);

/** The day in the address, `#/body/measure?day=2026-12-24`; without one, today. */
const dayInAddress = (today: string): string => dayOr(today, new URLSearchParams(window.location.hash.split('?')[1]).get('day'));

/** `#/body/measure`: the tape measurements of a day (M3g plan §4.1). It keeps the day it was opened with, also after midnight. */
export function MeasurePage({ db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  const today = localDate(now, timeZone);
  const [date, setDate] = useState(() => dayInAddress(today));
  const day = useMeasuringDay(date, db);

  // Another day takes the place of the address, so that a reload keeps it and Back leaves the page.
  const pickDay = (picked: string) => {
    const next = dayOr(today, picked);
    window.history.replaceState(window.history.state, '', next === today ? ADDRESS : `${ADDRESS}?day=${next}`);
    setDate(next);
  };

  return (
    <section className="body">
      {day.status === 'ready' ? (
        <MeasureDay key={date} db={db} date={date} today={today} timeZone={timeZone} {...day.value} onPickDay={pickDay} />
      ) : (
        <>
          <PageHeader title="Measure" back={{ href: BODY, label: 'Body' }} />
          {day.status === 'error' ? <p role="alert">Could not read the database: {String(day.error)}</p> : <p>Loading…</p>}
        </>
      )}
    </section>
  );
}

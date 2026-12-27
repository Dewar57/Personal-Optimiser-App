import { useState, type SyntheticEvent } from 'react';
import type { PoeDb } from '../../storage/db.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { isPresent } from '../../types/quality.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { dayText } from '../dateText.ts';
import { Icon } from '../icons.tsx';
import { buildWeightPatch } from './dayForm.ts';
import { useSaveDayValues } from './useSaveDayValues.ts';

interface Props {
  db: PoeDb;
  date: string;
  timeZone: string;
  log: DayLog | null;
  /** The last weigh-in, shown pale in the empty field. */
  hintKg: number | null;
  /** Hidden in Edit cards, maybe in another tab of the app. */
  isHidden: boolean;
  onMessage: (message: string | null) => void;
}

/** Typed and not logged yet. */
interface Draft {
  text: string;
  /** The day when typing began. */
  basedOn: DayLog | null;
  isSaved: boolean;
}

/**
 * What is still missing on the day: the weight. It goes when a weight is
 * logged or the card is hidden, but never while another one is being typed here.
 */
export function ToLog({ db, date, timeZone, log, hintKg, isHidden, onMessage }: Props) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasWeight = log !== null && isPresent(log.weightKg);
  // The saved weight has arrived on the page; until then the field keeps its text, so nothing blinks.
  if (hasWeight && draft?.isSaved === true) setDraft(null);

  const { save, question } = useSaveDayValues({
    db,
    date,
    timeZone,
    onSaved: () => {
      setDraft((d) => d && { ...d, isSaved: true });
      onMessage(null);
    },
    onTakeOther: () => {
      setDraft(null);
      onMessage(`Nothing saved. The other version of ${dayText(date)} stays.`);
    },
    onError: (e) => {
      setError(String(e));
    },
  });

  if ((hasWeight || isHidden) && (draft === null || draft.isSaved)) return null;

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const result = buildWeightPatch(draft?.text ?? '', draft?.basedOn ?? null);
    setError(result.ok ? null : (result.errors.weightKg ?? null));
    if (result.ok) await save(result.patch, draft?.basedOn ?? null);
  }

  return (
    <Card title="To log">
      <form className="value-row" onSubmit={(e) => void submit(e)} noValidate>
        <label htmlFor="weight-to-log">Weight</label>
        <input
          id="weight-to-log"
          inputMode="decimal"
          autoComplete="off"
          placeholder={hintKg === null ? undefined : String(hintKg)}
          value={draft?.text ?? ''}
          onChange={(e) => {
            const text = e.target.value;
            setDraft((d) => (text === '' ? null : { text, basedOn: d === null || d.isSaved ? log : d.basedOn, isSaved: false }));
          }}
        />
        <span>kg</span>
        <button type="submit" className="round-button primary" aria-label="Save weight">
          <Icon name="check" />
        </button>
      </form>
      {error !== null && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!hasWeight && <p className="detail">No weight: this day is not used by the energy engine.</p>}
      <ChangedDialog what={`the day ${dayText(date)}`} question={question} />
    </Card>
  );
}

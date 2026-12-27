import { offerUndo } from '../../app/undo.ts';
import { useAskBeforeOverwriting, type OverwriteQuestion } from '../../hooks/useAskBeforeOverwriting.ts';
import type { EditBase } from '../../storage/changedMeanwhile.ts';
import type { DayPatch } from '../../storage/dayValues.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { goneText } from './dayForm.ts';

interface Options {
  db: PoeDb;
  date: string;
  timeZone: string;
  onSaved: () => void;
  /** Nothing was saved: the version of the other device or tab stays. */
  onTakeOther: () => void;
  onError: (error: unknown) => void;
}

export interface SaveDayValues {
  /** For a field. `basedOn`: the day as it was when the edit began; only the values of the patch are compared with it. */
  save: (patch: DayPatch, basedOn: DayLog | null) => Promise<void>;
  /** Render with `ChangedDialog`. */
  question: OverwriteQuestion | null;
}

/** Writes values of one day. A typed value that goes can be taken back with Undo. */
export async function writeDayValues(
  { db, date, timeZone }: Pick<Options, 'db' | 'date' | 'timeZone'>,
  patch: DayPatch,
  edit?: EditBase<DayLog>,
): Promise<void> {
  const deleted = await createDayLogRepo(db).saveValues(date, patch, { timeZone, edit });
  const gone = deleted && goneText(deleted.record, patch);
  if (gone !== null) offerUndo(gone, deleted);
}

/** Saves the typed values of a day, and asks when one of them changed meanwhile (design step 1, §7). */
export function useSaveDayValues({ onSaved, onTakeOther, onError, ...day }: Options): SaveDayValues {
  return useAskBeforeOverwriting<DayPatch, DayLog>({
    write: (patch, edit) => writeDayValues(day, patch, edit),
    onSaved,
    onTakeOther,
    onError,
  });
}

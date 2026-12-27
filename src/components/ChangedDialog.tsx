import type { OverwriteQuestion } from '../hooks/useAskBeforeOverwriting.ts';
import { Sheet } from './Sheet.tsx';
import { VersionTable } from './VersionTable.tsx';

interface Props {
  /** The record in plain words, e.g. "the routine Push". */
  what: string;
  /** From `useAskBeforeOverwriting`; null shows nothing. */
  question: OverwriteQuestion | null;
}

/** Asks which version to keep when a record changed while its form was open (roadmap `y-1`). */
export function ChangedDialog({ what, question }: Props) {
  if (question === null) return null;
  const { mine, other, onSaveMine, onTakeOther, onBack } = question;
  return (
    // Escape goes back to the form, like the last button.
    <Sheet title={`${other === null ? 'Deleted' : 'Changed'} while you were editing: ${what}`} onClose={onBack} isQuestion>
      <p>This happened on another device or in another tab. Nothing is saved yet.</p>
      {other !== null && <VersionTable label="The two versions" local={mine} remote={other} heads={['Yours', 'The other one']} />}
      <p className="muted">
        “Save mine” keeps the other version under Settings → Sync.{' '}
        {other === null ? '“Leave it deleted”' : '“Take the other one”'} drops what you changed here.
      </p>
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" onClick={onSaveMine}>
          Save mine
        </button>
        <button type="button" onClick={onTakeOther}>
          {other === null ? 'Leave it deleted' : 'Take the other one'}
        </button>
        <button type="button" onClick={onBack}>
          Back to the form
        </button>
      </p>
    </Sheet>
  );
}

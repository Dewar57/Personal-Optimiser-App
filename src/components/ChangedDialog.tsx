import { useEffect, useRef } from 'react';
import type { OverwriteQuestion } from '../hooks/useAskBeforeOverwriting.ts';
import { VersionTable } from './VersionTable.tsx';

interface Props {
  /** The record in plain words, e.g. "the routine Push". */
  what: string;
  /** From `useAskBeforeOverwriting`; null shows nothing. */
  question: OverwriteQuestion | null;
}

const tapTarget = { minHeight: '44px' } as const;

function OpenDialog({ what, question }: { what: string; question: OverwriteQuestion }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const { mine, other, onSaveMine, onTakeOther, onBack } = question;
  const title = `${other === null ? 'Deleted' : 'Changed'} while you were editing: ${what}`;
  return (
    // Escape goes back to the form, like the last button.
    <dialog ref={ref} aria-label={title} onClose={onBack} style={{ maxWidth: '36rem' }}>
      <p>
        <strong>{title}.</strong> This happened on another device or in another tab. Nothing is saved yet.
      </p>
      {other !== null && <VersionTable label="The two versions" local={mine} remote={other} heads={['Yours', 'The other one']} />}
      <p className="muted">
        “Save mine” keeps the other version under Data → Conflicts.{' '}
        {other === null ? '“Leave it deleted”' : '“Take the other one”'} drops what you changed here.
      </p>
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button type="button" style={tapTarget} onClick={onSaveMine}>
          Save mine
        </button>
        <button type="button" style={tapTarget} onClick={onTakeOther}>
          {other === null ? 'Leave it deleted' : 'Take the other one'}
        </button>
        <button type="button" style={tapTarget} onClick={onBack}>
          Back to the form
        </button>
      </p>
    </dialog>
  );
}

/** Asks which version to keep when a record changed while its form was open (roadmap `y-1`). */
export function ChangedDialog({ what, question }: Props) {
  return question && <OpenDialog what={what} question={question} />;
}

import { useState } from 'react';
import { ChangedMeanwhileError, type EditBase } from '../storage/changedMeanwhile.ts';

interface Options<Mine, Stored extends object> {
  /** Writes the edit; refuses with `ChangedMeanwhileError` when `basedOn` is not what is stored. */
  write: (mine: Mine, edit: EditBase<Stored>) => Promise<unknown>;
  onSaved: (mine: Mine) => void;
  /** The owner takes the other version (null: it was deleted) and drops the changes made here. */
  onTakeOther: (other: Stored | null) => void;
  /** Any other reason why it could not be saved. */
  onError: (error: unknown) => void;
}

/** What `ChangedDialog` shows and does. */
export interface OverwriteQuestion {
  mine: object;
  other: object | null;
  onSaveMine: () => void;
  onTakeOther: () => void;
  onBack: () => void;
}

/**
 * Saves a form, and asks when its record changed while it was open (roadmap
 * `y-1`): save mine, and the other version goes to the conflict list, or take
 * the other one. Render `question` with `ChangedDialog`.
 */
export function useAskBeforeOverwriting<Mine, Stored extends object>({
  write,
  onSaved,
  onTakeOther,
  onError,
}: Options<Mine, Stored>): { save: (mine: Mine, basedOn: Stored | null) => Promise<void>; question: OverwriteQuestion | null } {
  const [asked, setAsked] = useState<{ draft: Mine; mine: object; other: Stored | null } | null>(null);

  async function run(draft: Mine, edit: EditBase<Stored>) {
    try {
      await write(draft, edit);
    } catch (error) {
      if (error instanceof ChangedMeanwhileError) {
        // Also when it changed once more while the question was open.
        setAsked({ draft, mine: error.mine, other: error.other as Stored | null });
        return;
      }
      setAsked(null);
      onError(error);
      return;
    }
    setAsked(null);
    onSaved(draft);
  }

  return {
    save: (mine, basedOn) => run(mine, { basedOn }),
    question: asked && {
      mine: asked.mine,
      other: asked.other,
      onSaveMine: () => void run(asked.draft, { basedOn: asked.other, keepOther: true }),
      onTakeOther: () => {
        setAsked(null);
        onTakeOther(asked.other);
      },
      onBack: () => {
        setAsked(null);
      },
    },
  };
}

import { useUndoLine } from './undo.ts';

/** "Deleted: Banana · Undo", above the tab bar, or at the bottom of a page without one. */
export function UndoLine() {
  const line = useUndoLine();
  return (
    // Always there, so that a screen reader reads the line when it appears.
    <div aria-live="polite">
      {line !== null && (
        <div className="undo-line">
          <span>{line.text}</span>
          {line.undo !== null && (
            <button type="button" onClick={line.undo}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

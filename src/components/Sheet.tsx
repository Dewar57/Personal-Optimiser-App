import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useAddress } from '../app/day.ts';
import { Icon } from './icons.tsx';

interface Props {
  title: string;
  /** Also when it closes by itself. The parent then takes the sheet away. */
  onClose: () => void;
  /** A question with its own buttons: no × and no closing by a tap beside it. */
  isQuestion?: boolean;
  children: ReactNode;
}

/**
 * A small page over the present one (design step 1, §6): at the bottom of the
 * phone, in the middle of a wide screen. Closes with ×, a tap beside it,
 * Escape, and when the address changes, another day of Today and Food included.
 */
export function Sheet({ title, onClose, isQuestion = false, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const address = useAddress();
  const [openedAt] = useState(address);
  /** A finger that slides out of a field to beside the sheet must not close it. */
  const pressedBeside = useRef(false);
  const close = () => {
    ref.current?.close();
  };

  useEffect(() => {
    if (ref.current?.open === false) ref.current.showModal();
  }, []);
  useEffect(() => {
    // The keypad of the phone lies over the page and does not shorten it, so the sheet moves above it by itself.
    const seen = window.visualViewport;
    if (!seen) return;
    const update = () => {
      const covered = document.documentElement.clientHeight - seen.offsetTop - seen.height;
      // Zoomed in with two fingers, the seen part is smaller too, but there is no keypad.
      ref.current?.style.setProperty('--keypad', `${String(seen.scale > 1.01 ? 0 : Math.max(0, Math.round(covered)))}px`);
    };
    update();
    seen.addEventListener('resize', update);
    seen.addEventListener('scroll', update);
    return () => {
      seen.removeEventListener('resize', update);
      seen.removeEventListener('scroll', update);
    };
  }, []);
  const hasLeft = address !== openedAt;
  useEffect(() => {
    if (hasLeft) ref.current?.close();
  }, [hasLeft]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={(e) => {
        pressedBeside.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        // The content fills the sheet, so only the space around it is the dialog itself.
        if (!isQuestion && pressedBeside.current && e.target === e.currentTarget) close();
      }}
    >
      <div className="sheet-content">
        <h3 id={titleId}>{title}</h3>
        {children}
        {/* Last, so that a field of the sheet gets the focus first. */}
        {!isQuestion && (
          <button type="button" className="sheet-close" aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        )}
      </div>
    </dialog>
  );
}

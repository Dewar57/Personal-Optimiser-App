import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons.tsx';
import { Sheet } from './Sheet.tsx';

/** The ⓘ of a card: a tap opens its explanations (decision 55). Numbers, ranges, their kind and confidence never go in here alone. */
export function Info({ title, children }: { title: string; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="icon-button"
        aria-haspopup="dialog"
        aria-label={`About ${title}`}
        onClick={() => {
          setIsOpen(true);
        }}
      >
        <Icon name="info" />
      </button>
      {isOpen &&
        createPortal(
          <Sheet
            title={title}
            onClose={() => {
              setIsOpen(false);
            }}
          >
            {children}
          </Sheet>,
          document.body,
        )}
    </>
  );
}

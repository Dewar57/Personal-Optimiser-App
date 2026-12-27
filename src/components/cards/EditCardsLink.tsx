import type { CardPage } from '../../app/cards.ts';
import { Icon } from '../icons.tsx';

/** The last line of a page whose cards can be moved and hidden. */
export function EditCardsLink({ page }: { page: CardPage }) {
  return (
    <a className="edit-cards" href={`#/${page}/cards`}>
      <Icon name="handle" size={20} />
      Edit cards
    </a>
  );
}

import type { MouseEvent, ReactNode } from 'react';
import { Icon } from './icons.tsx';

interface Props {
  title: string;
  /** A line under the title, such as the day. */
  detail?: string | undefined;
  /** A native `<select>` that lies unseen over the title, which then ends in ⌄. */
  picker?: ReactNode;
  /** The parent page; its name completes "Back to …". */
  back?: { href: string; label: string; /** Before it leads there; may prevent that. */ onClick?: (event: MouseEvent) => void };
  /** The one button on the right. */
  action?: ReactNode;
}

/** The title of a page. A page below another one has ‹, which leads to its parent page. */
export function PageHeader({ title, detail, picker, back, action }: Props) {
  return (
    <header className="page-header">
      {back && (
        <a className="icon-button" href={back.href} aria-label={`Back to ${back.label}`} onClick={back.onClick}>
          <Icon name="back" />
        </a>
      )}
      <div>
        {picker === undefined ? (
          <h2>{title}</h2>
        ) : (
          <div className="title-picker">
            <h2>{title}</h2>
            <Icon name="down" size={20} />
            {picker}
          </div>
        )}
        {detail !== undefined && <p className="detail">{detail}</p>}
      </div>
      {action}
    </header>
  );
}

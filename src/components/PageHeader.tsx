import type { MouseEvent } from 'react';
import { Icon } from './icons.tsx';

interface Props {
  title: string;
  /** A line under the title, such as the day. */
  detail?: string | undefined;
  /** The parent page; its name completes "Back to …". */
  back?: { href: string; label: string; /** Before it leads there; may prevent that. */ onClick?: (event: MouseEvent) => void };
}

/** The title of a page. A page below another one has ‹, which leads to its parent page. */
export function PageHeader({ title, detail, back }: Props) {
  return (
    <header className="page-header">
      {back && (
        <a className="icon-button" href={back.href} aria-label={`Back to ${back.label}`} onClick={back.onClick}>
          <Icon name="back" />
        </a>
      )}
      <div>
        <h2>{title}</h2>
        {detail !== undefined && <p className="detail">{detail}</p>}
      </div>
    </header>
  );
}

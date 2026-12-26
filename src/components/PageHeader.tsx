import { Icon } from './icons.tsx';

/** The title of a page. A page below another one has ‹, which leads to its parent page. */
export function PageHeader({ title, back }: { title: string; back?: { href: string; label: string } }) {
  return (
    <header className="page-header">
      {back && (
        <a className="icon-button" href={back.href} aria-label={`Back to ${back.label}`}>
          <Icon name="back" />
        </a>
      )}
      <h2>{title}</h2>
    </header>
  );
}

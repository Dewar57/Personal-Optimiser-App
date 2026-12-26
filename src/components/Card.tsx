import { useId, type ReactNode } from 'react';

interface CardProps {
  title?: ReactNode;
  /** Name for a screen reader, where it is not the title. */
  label?: string;
  /** The icon of the area, before the title. */
  icon?: ReactNode;
  /** The one button on the right. */
  action?: ReactNode;
  children: ReactNode;
}

/** A card: thin edge, rounded corners, its own colour under the content (design step 1, §8). */
export function Card({ title, label, icon, action, children }: CardProps) {
  const id = useId();
  return (
    <section className="card" aria-label={label} aria-labelledby={label === undefined && title !== undefined ? id : undefined}>
      {(title !== undefined || icon !== undefined || action !== undefined) && (
        <div className="card-head">
          {icon}
          {title !== undefined && <h3 id={id}>{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Rows with a thin line between them. */
export function RowList({ children }: { children: ReactNode }) {
  return <ul className="rows">{children}</ul>;
}

/** One line of a list with its present value. With `href` the whole row leads there and ends in ›. */
export function Row({ title, value, href }: { title: string; value?: ReactNode; href?: string }) {
  const content = (
    <>
      <span>{title}</span> <span className="row-value">{value}</span>
    </>
  );
  return (
    <li>
      {href === undefined ? (
        <div className="row">{content}</div>
      ) : (
        <a className="row" href={href}>
          {content}
          <span className="chevron" aria-hidden="true">
            ›
          </span>
        </a>
      )}
    </li>
  );
}

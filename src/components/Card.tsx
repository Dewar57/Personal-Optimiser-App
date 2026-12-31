import { useId, type ReactNode } from 'react';
import { Icon, type IconName } from './icons.tsx';

interface CardProps {
  title?: ReactNode;
  /** Name for a screen reader, where it is not the title. */
  label?: string;
  /** Beside the title, not part of its name; below it where the line is full. */
  detail?: ReactNode;
  /** The icon of the area, before the title. */
  icon?: ReactNode;
  /** The one button on the right, with the ⓘ of the card before it. */
  action?: ReactNode;
  /** The one card of a tab that leads it, with a larger number (decision 56). Small things are a `Row`. */
  size?: 'lead' | 'normal';
  children?: ReactNode;
}

/** A card: thin edge, rounded corners, its own colour under the content (design step 1, §8). */
export function Card({ title, label, detail, icon, action, size = 'normal', children }: CardProps) {
  const id = useId();
  return (
    <section className={size === 'lead' ? 'card lead' : 'card'} aria-label={label} aria-labelledby={label === undefined && title !== undefined ? id : undefined}>
      {(title !== undefined || icon !== undefined || action !== undefined) && (
        <div className="card-head">
          {icon}
          {title !== undefined &&
            (detail === undefined ? (
              <h3 id={id}>{title}</h3>
            ) : (
              <div className="title-detail">
                <h3 id={id}>{title}</h3>
                <span className="detail">{detail}</span>
              </div>
            ))}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const AREAS = {
  food: { icon: 'food', colour: 'var(--food)' },
  train: { icon: 'train', colour: 'var(--train)' },
  sleep: { icon: 'moon', colour: 'var(--sleep)' },
  body: { icon: 'body', colour: 'var(--body)' },
} as const;

/** The icon of an area in its colour, before the title of its card. */
export function AreaIcon({ name }: { name: keyof typeof AREAS }) {
  return (
    <span className="icon-tile area" style={{ color: AREAS[name].colour }}>
      <Icon name={AREAS[name].icon} size={20} />
    </span>
  );
}

/** Rows with a thin line between them. */
export function RowList({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <ul className="rows" aria-label={label}>
      {children}
    </ul>
  );
}

interface RowProps {
  title: ReactNode;
  icon?: IconName;
  /** A second line under the title. */
  detail?: ReactNode;
  value?: ReactNode;
  href?: string;
}

/** One line of a list with its present value. With `href` the whole row leads there and ends in ›. */
export function Row({ title, icon, detail, value, href }: RowProps) {
  const content = (
    <>
      {icon && (
        <span className="icon-tile">
          <Icon name={icon} size={20} />
        </span>
      )}
      {detail === undefined ? (
        <span>{title}</span>
      ) : (
        <span className="row-main">
          {title} <span className="detail">{detail}</span>
        </span>
      )}
      {(detail === undefined || value !== undefined) && (
        <>
          {' '}
          <span className="row-value">{value}</span>
        </>
      )}
    </>
  );
  return (
    <li>
      {href === undefined ? (
        <div className="row">{content}</div>
      ) : (
        <a className="row" href={href}>
          {content}
          <Icon name="chevron" size={20} />
        </a>
      )}
    </li>
  );
}

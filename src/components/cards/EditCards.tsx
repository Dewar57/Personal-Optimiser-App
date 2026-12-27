import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { changeCards, useCards, withCardAt, withCardHidden, type CardInfo, type CardPage } from '../../app/cards.ts';
import { TAB_LABELS } from '../../app/useHashRoute.ts';
import { AreaIcon, Card } from '../Card.tsx';
import { Icon } from '../icons.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { placeOf, shiftOf, type Box } from './dragModel.ts';

interface Drag {
  id: string;
  from: number;
  /** Where the finger went down. */
  startY: number;
  /** How far the row is from its place. */
  byY: number;
  /** The rows as they stood when the drag began. */
  boxes: Box[];
}

/** Less than this is a tap on the handle, not a drag. */
const TAP_PX = 4;

interface ListProps {
  label: string;
  cards: readonly (CardInfo & { isHidden: boolean })[];
  /** The row that shows its arrows. */
  chosen: string | null;
  onChoose: (id: string) => void;
  onMove: (id: string, place: number) => void;
  onSwitch: (id: string, isHidden: boolean) => void;
}

function CardRows({ label, cards, chosen, onChoose, onMove, onSwitch }: ListProps) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const to = drag === null ? 0 : placeOf(drag.boxes, drag.from, drag.byY);

  const start = (id: string, from: number, event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    const rows = event.currentTarget.closest('ul')?.children ?? [];
    event.currentTarget.setPointerCapture(event.pointerId);
    const boxes = [...rows].map((row) => {
      const { top, height } = row.getBoundingClientRect();
      return { top, height };
    });
    setDrag({ id, from, startY: event.clientY, byY: 0, boxes });
  };
  const move = (event: PointerEvent) => {
    if (event.isPrimary) setDrag((d) => d && { ...d, byY: event.clientY - d.startY });
  };
  const end = (event: PointerEvent) => {
    if (drag === null || !event.isPrimary) return;
    const byY = event.clientY - drag.startY;
    setDrag(null);
    if (Math.abs(byY) < TAP_PX) onChoose(drag.id);
    else onMove(drag.id, placeOf(drag.boxes, drag.from, byY));
  };

  return (
    <ul className={drag === null ? 'rows' : 'rows dragging'} aria-label={label}>
      {cards.map((card, i) => {
        const isChosen = chosen === card.id;
        const isDragged = drag?.id === card.id;
        const by = drag === null ? 0 : shiftOf(drag.boxes, drag.from, to, i, drag.byY);
        return (
          <li
            key={card.id}
            className={`card-row${isChosen ? ' chosen' : ''}${isDragged ? ' dragged' : ''}`}
            style={by === 0 ? undefined : { transform: `translateY(${String(by)}px)` }}
          >
            {/* For the finger and the mouse; the arrows do the same for the keyboard and a screen reader. */}
            <span
              className="drag-handle"
              aria-hidden="true"
              onPointerDown={(e) => {
                start(card.id, i, e);
              }}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={() => {
                setDrag(null);
              }}
            >
              <Icon name="handle" />
            </span>
            <button
              type="button"
              className="card-name"
              aria-expanded={isChosen}
              onClick={() => {
                onChoose(card.id);
              }}
            >
              {'area' in card.icon ? (
                <AreaIcon name={card.icon.area} />
              ) : (
                <span className="icon-tile">
                  <Icon name={card.icon.name} size={20} />
                </span>
              )}
              <span className="row-main">
                {card.title}
                {card.detail !== undefined && (
                  <>
                    {' '}
                    <span className="detail">{card.detail}</span>
                  </>
                )}
              </span>
            </button>
            {isChosen ? (
              (['up', 'down'] as const).map((way) => (
                <button
                  key={way}
                  type="button"
                  className="move-button"
                  aria-label={`Move ${card.title} ${way}`}
                  disabled={i === (way === 'up' ? 0 : cards.length - 1)}
                  onClick={() => {
                    onMove(card.id, way === 'up' ? i - 1 : i + 1);
                  }}
                >
                  <Icon name={way} />
                </button>
              ))
            ) : (
              <button
                type="button"
                role="switch"
                className="switch"
                data-card={card.id}
                aria-label={`Show ${card.title}`}
                aria-checked={!card.isHidden}
                onClick={() => {
                  onSwitch(card.id, !card.isHidden);
                }}
              >
                <span>{!card.isHidden && <Icon name="check" size={16} />}</span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** `#/today/cards` and `#/body/cards`: the order of the cards, and which are hidden. Every change is saved at once. */
export function EditCards({ page }: { page: CardPage }) {
  const cards: readonly (CardInfo & { isHidden: boolean })[] = useCards(page);
  const [chosen, setChosen] = useState<string | null>(null);
  const section = useRef<HTMLElement>(null);
  /** The card just switched: its row moves to the other list, and the keyboard goes with it. */
  const switched = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (switched.current === null) return;
    section.current?.querySelector<HTMLElement>(`[data-card='${switched.current}']`)?.focus({ preventScroll: true });
    switched.current = null;
  });

  const shown = cards.filter((card) => !card.isHidden);
  const hidden = cards.filter((card) => card.isHidden);
  const actions = {
    chosen,
    onChoose: (id: string) => {
      setChosen((before) => (before === id ? null : id));
    },
    onMove: (id: string, place: number) => {
      changeCards(page, withCardAt(cards, id, place));
    },
    onSwitch: (id: string, isHidden: boolean) => {
      switched.current = id;
      changeCards(page, withCardHidden(cards, id, isHidden));
    },
  };
  return (
    <section ref={section}>
      <PageHeader title={`Edit ${TAB_LABELS[page]}`} back={{ href: `#/${page}`, label: TAB_LABELS[page] }} />
      <Card label="Shown">{shown.length === 0 ? <p>Every card is hidden.</p> : <CardRows label="Shown cards" cards={shown} {...actions} />}</Card>
      <p className="detail">Drag the handle, or tap a row and use the arrows.</p>
      {hidden.length > 0 && (
        <Card title="Hidden">
          <CardRows label="Hidden cards" cards={hidden} {...actions} />
        </Card>
      )}
      <p className="detail">A hidden card only leaves this page; its data stays. The order is kept on this device only.</p>
      <button
        type="button"
        className="wide-button"
        onClick={() => {
          setChosen(null);
          changeCards(page, undefined);
        }}
      >
        Back to the standard order
      </button>
    </section>
  );
}

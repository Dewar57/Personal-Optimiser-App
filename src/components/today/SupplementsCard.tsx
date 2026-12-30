import { useState } from 'react';
import type { SupplementDay, SupplementRow } from '../../adapters/supplement-day.ts';
import type { Supplement } from '../../storage/schema/supplement.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { doseText, entryText } from '../food/supplementText.ts';
import { Icon } from '../icons.tsx';
import { Sheet } from '../Sheet.tsx';

const logHref = (s: Supplement) => `#/today/supplement/${s.id}`;

function DayRow({ row, onSkip }: { row: SupplementRow; onSkip: (s: Supplement) => void }) {
  if (row.kind === 'entry') {
    const { entry } = row;
    return <Row title={entry.name} detail={entryText(entry)} href={`#/today/supplement-entry/${entry.id}`} />;
  }
  const { supplement } = row;
  return (
    <li className="row">
      <span className="row-main">
        <a className="row-link" href={logHref(supplement)}>
          {supplement.name}
        </a>
        <span className="detail">Not logged</span>
      </span>
      <button
        type="button"
        aria-label={`Skip ${supplement.name}`}
        onClick={() => {
          onSkip(supplement);
        }}
      >
        Skip
      </button>
    </li>
  );
}

/** Which supplement "Log another" means. A tap leads to its form, which closes the sheet. */
function PickSheet({ others, onClose }: { others: readonly Supplement[]; onClose: () => void }) {
  return (
    <Sheet title="Log another" onClose={onClose}>
      <RowList label="Supplements to log">
        {others.map((s) => (
          <Row key={s.id} title={s.name} detail={doseText(s.usualDose, s.doseUnit)} href={logHref(s)} />
        ))}
      </RowList>
    </Sheet>
  );
}

interface Props {
  day: SupplementDay;
  onSkip: (s: Supplement) => void;
}

/** Taken, skipped and not logged of the day (M3g plan §4.3). Nothing to show and nothing to log: no card. */
export function SupplementsCard({ day: { rows, others }, onSkip }: Props) {
  const [isPicking, setIsPicking] = useState(false);
  if (rows.length === 0 && others.length === 0) return null;
  return (
    <Card
      title="Supplements"
      icon={
        <span className="icon-tile">
          <Icon name="pill" size={20} />
        </span>
      }
    >
      {rows.length === 0 ? (
        <p className="muted">Nothing logged.</p>
      ) : (
        <RowList label="Supplements of the day">
          {rows.map((r) => (
            // Taken or skipped, a daily one keeps its place, so that no button moves under the finger.
            <DayRow key={r.kind === 'entry' ? r.entry.id : r.supplement.id} row={r} onSkip={onSkip} />
          ))}
        </RowList>
      )}
      {others.length > 0 && (
        <p>
          <button
            type="button"
            onClick={() => {
              setIsPicking(true);
            }}
          >
            Log another
          </button>
        </p>
      )}
      {isPicking && (
        <PickSheet
          others={others}
          onClose={() => {
            setIsPicking(false);
          }}
        />
      )}
    </Card>
  );
}

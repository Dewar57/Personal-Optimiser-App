import type { TapeView } from '../../adapters/tape-view.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { dayText } from '../dateText.ts';
import { Icon } from '../icons.tsx';

const agoText = (days: number): string => (days === 0 ? 'today' : days === 1 ? 'yesterday' : `${String(days)} days ago`);

/** When Kuba last measured, and the ways to the measuring form and to the charts. */
export function TapeCard({ tape }: { tape: TapeView | null }) {
  const waist = tape?.waist;
  return (
    <Card
      title="Tape"
      icon={
        <span className="icon-tile">
          <Icon name="tape" size={20} />
        </span>
      }
    >
      <RowList>
        {waist && (
          <Row
            title="Waist"
            detail={`${dayText(waist.date)}${waist.isOld ? ', old entry' : ''}`}
            value={<span className="number">{waist.cm} cm</span>}
          />
        )}
        <Row title="Measure" detail={tape === null ? 'Not measured yet' : `Last measured ${agoText(tape.daysAgo)}, ${dayText(tape.lastDate)}`} href="#/body/measure" />
        {tape !== null && <Row title="History" detail="One chart per place" href="#/body/tape" />}
      </RowList>
    </Card>
  );
}

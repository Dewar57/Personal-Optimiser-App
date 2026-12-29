import { useState } from 'react';
import { buildTapeHistory, type TapeHistory } from '../../adapters/tape-view.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import { useBodyMeasurements, useDayLogs } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { Card } from '../Card.tsx';
import { deviceTimeZone } from '../download.ts';
import { EvidenceMark } from '../EvidenceMark.tsx';
import { Icon } from '../icons.tsx';
import { MetricState } from '../MetricState.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { localDate } from '../parseNumber.ts';
import { GROUPS, WAIST } from './measureForm.ts';
import { isMeasured, nameInList } from './tapeRows.ts';
import { TapePlaceHistory } from './TapePlaceHistory.tsx';

/** The places in the order of the form: the waist open on top, the rest folded in groups (Kuba, 2026-12-29). */
function Places({ history }: { history: TapeHistory }) {
  const [open, setOpen] = useState<Partial<Record<string, boolean>>>({});
  const all = [WAIST, ...GROUPS.flatMap((g) => g.places)];
  const missing = all.filter((place) => !isMeasured(place, history));
  if (missing.length === all.length) {
    return (
      <Card label="Measurements">
        <MetricState state={{ status: 'empty' }} />
      </Card>
    );
  }
  return (
    <>
      <Card label="About the charts">
        <p className="detail">
          A tape reading has an error that can hide the change of a month{' '}
          <EvidenceMark level={EVIDENCE.tapeError.level} items={[{ name: 'tape error', reason: `${EVIDENCE.tapeError.sentence}.` }]} />
        </p>
      </Card>
      {isMeasured(WAIST, history) && (
        <Card label="Waist">
          <TapePlaceHistory place={WAIST} history={history} />
        </Card>
      )}
      {GROUPS.map(({ name, places }) => {
        const measured = places.filter((place) => isMeasured(place, history));
        if (measured.length === 0) return null;
        const isOpen = open[name] ?? false;
        return (
          <Card key={name} label={name}>
            <h3 className="fold">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                  setOpen((o) => ({ ...o, [name]: !isOpen }));
                }}
              >
                <span>{name}</span>{' '}
                <span className="line-value detail">
                  {measured.length} of {places.length}
                </span>
                <Icon name={isOpen ? 'up' : 'down'} size={20} />
              </button>
            </h3>
            {isOpen && measured.map((place) => <TapePlaceHistory key={place.place} place={place} history={history} />)}
          </Card>
        );
      })}
      {missing.length > 0 && <p className="detail">Not measured yet: {missing.map(({ place }) => nameInList(place)).join(', ')}</p>}
    </>
  );
}

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
}

/** `#/body/tape`: one chart per place with its whole history (M3g plan §1 and §4.1). */
export function TapePage({ db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  const measurements = useBodyMeasurements(db);
  const logs = useDayLogs(db);
  const failed = [measurements, logs].find((r) => r.status === 'error');
  return (
    <section className="body">
      <PageHeader title="Tape" back={{ href: '#/body', label: 'Body' }} />
      {failed ? (
        <MetricState state={failed} />
      ) : measurements.status === 'ready' && logs.status === 'ready' ? (
        <Places history={buildTapeHistory(measurements.value, logs.value, localDate(now, timeZone))} />
      ) : (
        <MetricState state={{ status: 'loading' }} />
      )}
    </section>
  );
}

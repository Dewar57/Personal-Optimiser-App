import type { ReactNode } from 'react';
import type { SiteHistory, TapeHistory } from '../../adapters/tape-view.ts';
import { navigate } from '../../app/useHashRoute.ts';
import { TAPE_PLACES } from '../../evidence/tapePlaces.ts';
import { metricData, type MetricData } from '../../hooks/metricData.ts';
import { dayText } from '../dateText.ts';
import { fmtSigned } from '../energy/format.ts';
import { MetricState } from '../MetricState.tsx';
import type { PlaceSites } from './measureForm.ts';
import { TapeChart } from './TapeChart.tsx';
import { tapeRows, type TapeRow } from './tapeRows.ts';

interface NumberProps<T> {
  title: string;
  sites: PlaceSites['sites'];
  history: TapeHistory;
  read: (site: SiteHistory) => MetricData<T>;
  children: (value: T) => ReactNode;
}

/** One number of a place, for left and right each with its own state. */
function PlaceNumber<T>({ title, sites, history, read, children }: NumberProps<T>) {
  return (
    <>
      <dt>{title}</dt>
      {sites.map(({ site, side }) => {
        const ofSite = history.sites[site];
        const state: MetricData<T> = ofSite.days.length === 0 ? { status: 'empty' } : read(ofSite);
        return (
          <dd key={site}>
            {side !== null && <span className="tape-side">{side}</span>}
            <div>{state.status === 'ready' ? <p className="number">{children(state.value)}</p> : <MetricState state={state} />}</div>
          </dd>
        );
      })}
    </>
  );
}

interface TableProps {
  name: string;
  sites: PlaceSites['sites'];
  rows: readonly TapeRow[];
  history: TapeHistory;
}

/** The measured days, the newest first. A tap anywhere on a row opens its day in the form; the link is for the keyboard. */
function DayTable({ name, sites, rows, history }: TableProps) {
  return (
    <details>
      <summary>Show as table</summary>
      <div className="wide-table day-rows">
        <table aria-label={`${name}, measured days`}>
          <thead>
            <tr>
              <th scope="col">Day</th>
              {sites.map(({ site, side }) => (
                <th key={site} scope="col">
                  {side ?? 'Mean'} (cm)
                </th>
              ))}
              <th scope="col" className="note">
                Note
              </th>
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map(({ date, cm }) => {
              const href = `#/body/measure?day=${date}`;
              return (
                <tr
                  key={date}
                  onClick={(e) => {
                    if (!(e.target instanceof Element && e.target.closest('a'))) navigate(href);
                  }}
                >
                  <td>
                    <a href={href}>{dayText(date)}</a>
                  </td>
                  {sites.map(({ site }) => (
                    <td key={site}>
                      {cm[site] ?? '–'}
                      {site === 'waist' && history.oldWaistDates.has(date) && <span className="detail"> old entry</span>}
                    </td>
                  ))}
                  <td className="note">{history.notes.get(date) ?? ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** One place with its whole history: the chart, its two numbers, and the days as a table. */
export function TapePlaceHistory({ place, history }: { place: PlaceSites; history: TapeHistory }) {
  const { sites } = place;
  const { name } = TAPE_PLACES[place.place];
  const rows = tapeRows(place, history);
  const changedOn = place.place === 'waist' ? history.waistMethodChangedOn : null;
  const numbers = { sites, history };
  const showsDifference = sites.some(({ site }) => history.sites[site].usualDifferenceSufficiency.status === 'enough');
  return (
    <div role="group" aria-label={name} className="tape-place">
      <h4>{name}</h4>
      <TapeChart name={name} sites={sites} rows={rows} methodChangedOn={changedOn} />
      {changedOn !== null && (
        <p className="detail">
          Dashed line: since {dayText(changedOn)} the waist is measured with the form, at the place it describes. Where the values before were measured is not
          known, so a step there can come from the method.
        </p>
      )}
      <dl className="tape-numbers">
        <PlaceNumber title="Change since the first reading" {...numbers} read={(s) => metricData(s.change, s.changeSufficiency)}>
          {({ cm, firstDate, lastDate }) => (
            <>
              {fmtSigned(cm, 2)} cm{' '}
              <span className="detail">
                {dayText(firstDate)} to {dayText(lastDate)}
              </span>
            </>
          )}
        </PlaceNumber>
        <PlaceNumber
          title="Two readings of a day differ on average by"
          {...numbers}
          read={(s) => metricData(s.usualDifference, s.usualDifferenceSufficiency)}
        >
          {({ cm, days }) => (
            <>
              {cm.toFixed(2)} cm <span className="detail">from {days} days with two readings</span>
            </>
          )}
        </PlaceNumber>
      </dl>
      {showsDifference && <p className="detail">This difference is only part of the measuring error.</p>}
      <DayTable name={name} sites={sites} rows={rows} history={history} />
    </div>
  );
}

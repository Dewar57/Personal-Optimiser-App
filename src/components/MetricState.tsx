import type { NotEnough, Shortage, TapeShortage } from '../engines/quality/sufficiency.ts';
import type { MetricData } from '../hooks/metricData.ts';
import { dayText } from './dateText.ts';
import { missingTdeeText } from './energy/missingTdee.ts';

const TAPE_WHAT: Readonly<Record<TapeShortage['what'], readonly [one: string, more: string]>> = {
  'measuring-days': ['more measuring day', 'more measuring days'],
  'days-with-two-readings': ['more day with two readings', 'more days with two readings'],
};

const isTape = (m: Shortage): m is TapeShortage => m.what in TAPE_WHAT;

function tapeText({ what, have, need }: TapeShortage): string {
  const left = need - have;
  return `It needs ${String(left)} ${TAPE_WHAT[what][left === 1 ? 0 : 1]}.`;
}

function missingText(missing: readonly Shortage[]): string {
  const ofTdee = missing.filter((m) => !isTape(m));
  return [...(ofTdee.length > 0 ? [missingTdeeText(ofTdee)] : []), ...missing.filter(isTape).map(tapeText)].join(' ');
}

/** When the value can be there, for what is logged daily; null for the rest. */
function earliestText({ missing, daysLeft, earliestDate }: NotEnough): string | null {
  if (daysLeft === null || earliestDate === null) return null;
  // The food of today counts from tomorrow, so only a weigh-in can end the wait today.
  if (daysLeft === 0) return 'At the earliest today, once you have weighed in.';
  const when = daysLeft === 1 ? 'tomorrow' : `in ${String(daysLeft)} days`;
  const needsFood = missing.some((m) => m.what === 'logged-intakes' || m.what === 'last-logged-intake');
  return (
    `At the earliest ${when} (${dayText(earliestDate)}), if you weigh in and log food every day.` +
    (needsFood ? ' The food of a day counts from the next day, or once you mark the day as complete.' : '')
  );
}

/** What stands in place of a metric without a value. The one place that words it (M3g plan §4.6); no preview values. */
export function MetricState({ state }: { state: Exclude<MetricData<unknown>, { status: 'ready' }> }) {
  switch (state.status) {
    case 'loading':
      return <p>Loading…</p>;
    case 'empty':
      return <p>Nothing logged yet.</p>;
    case 'error':
      return <p role="alert">Could not read the database: {String(state.error)}</p>;
    case 'notEnough': {
      const earliest = earliestText(state);
      return (
        <>
          <p>Not enough data. {missingText(state.missing)}</p>
          {earliest !== null && <p className="detail">{earliest}</p>}
        </>
      );
    }
  }
}

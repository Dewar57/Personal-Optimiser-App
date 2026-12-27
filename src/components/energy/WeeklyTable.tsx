import type { WeekSummary } from '../../engines/energy/weekly.ts';
import { Card } from '../Card.tsx';
import { dayText } from '../dateText.ts';
import { Info } from '../Info.tsx';
import { fmtInt, fmtSigned } from './format.ts';

const RECENT_WEEKS = 8;
const DASH = '–';

const kcal = (v: number | null) => (v === null ? DASH : fmtInt(v));

function WeekRow({ w }: { w: WeekSummary }) {
  return (
    <tr>
      <th scope="row" style={{ fontWeight: 'normal' }}>
        {dayText(w.weekStart)}
      </th>
      <td>{w.avgWeightKg === null ? DASH : w.avgWeightKg.toFixed(1)}</td>
      <td>{w.weightChangeKg === null ? DASH : fmtSigned(w.weightChangeKg, 2)}</td>
      <td>
        {kcal(w.avgIntakeTrainingKcal)} / {kcal(w.avgIntakeRestKcal)}
      </td>
      <td>{kcal(w.avgTdee?.value ?? null)}</td>
      <td>{w.balance === null ? DASH : fmtSigned(w.balance.value)}</td>
      <td>{w.avgTdee?.confidence ?? DASH}</td>
      <td>{w.avgTdee?.evidence ?? DASH}</td>
      <td>
        {w.weightDays}/{w.daysElapsed} · {w.intakeDays}/{w.daysElapsed}
      </td>
    </tr>
  );
}

function WeekTable({ weeks, label }: { weeks: WeekSummary[]; label: string }) {
  return (
    <div className="wide-table">
      <table style={{ width: '100%' }} aria-label={label}>
        <thead>
          <tr>
            <th scope="col">Week of</th>
            <th scope="col">Avg weight (kg)</th>
            <th scope="col">Change (kg)</th>
            <th scope="col">Avg intake, training / rest (kcal)</th>
            <th scope="col">Avg TDEE (kcal)</th>
            <th scope="col">Balance (kcal/day)</th>
            <th scope="col">TDEE confidence</th>
            <th scope="col">TDEE evidence</th>
            <th scope="col">Days logged, weight · intake</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <WeekRow key={w.weekStart} w={w} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Newest week first (Monday to Sunday); logged days are counted over calendar days elapsed. */
export function WeeklyTable({ weeks }: { weeks: readonly WeekSummary[] }) {
  if (weeks.length === 0) return null;
  const newestFirst = [...weeks].reverse();
  const recent = newestFirst.slice(0, RECENT_WEEKS);
  const older = newestFirst.slice(RECENT_WEEKS);
  return (
    <Card
      title="Weekly summary"
      action={
        <Info title="Weekly summary">
          <p>Weeks run Monday to Sunday. Change is against the previous week with weigh-ins.</p>
          <p>Balance is average logged intake minus average TDEE; its confidence is the TDEE&apos;s.</p>
          <p>
            A past day without a workout or a mark counts as a rest day (assumed), from your first logged workout on.
          </p>
        </Info>
      }
    >
      <WeekTable weeks={recent} label="Recent weeks" />
      {older.length > 0 && (
        <details>
          <summary>Older weeks ({older.length})</summary>
          <WeekTable weeks={older} label="Older weeks" />
        </details>
      )}
    </Card>
  );
}

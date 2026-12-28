import { addDays, weekStartOf } from '../../engines/calendar.ts';
import { DEFAULT_VOLUME_CONFIG, weeklyVolume } from '../../engines/strength/index.ts';
import { EVIDENCE, sourcesText } from '../../evidence/rules.ts';
import type { StrengthSettings } from '../../storage/schema/settings.ts';
import type { Exercise, Workout } from '../../storage/schema/strength.ts';
import { MUSCLE_GROUPS } from '../../types/strength.ts';
import { Card } from '../Card.tsx';
import { dayText } from '../dateText.ts';
import { MUSCLE_LABELS } from './labels.ts';

interface Props {
  workouts: readonly Workout[];
  exercises: readonly Exercise[];
  settings: StrengthSettings;
  today: string;
}

/** What stands behind the numbers, after the limit of a hard set. */
const VOLUME_RULES =
  ` (${EVIDENCE.hardSet.sentence}; change it in Settings → Training). ${EVIDENCE.dropSets.sentence}. ` +
  `${EVIDENCE.volumeCounting.sentence} (${sourcesText('volumeCounting')}, ${EVIDENCE.volumeCounting.level}). ` +
  `Reference: ${EVIDENCE.volumeReference.sentence} (${EVIDENCE.volumeReference.level}; ${sourcesText('volumeReference')}). ` +
  'That is a population finding, not a personal target.';

const fmt = (v: number): string => (v === 0 ? '·' : Number.isInteger(v) ? String(v) : v.toFixed(1));

/** Weekly hard sets per muscle, last 8 weeks (strength-volume-v1). A table, not a chart (M3c plan §1). */
export function VolumeTable({ workouts, exercises, settings, today }: Props) {
  const from = addDays(weekStartOf(today), -7 * 7);
  const volume = weeklyVolume(workouts, exercises, from, today, {
    ...DEFAULT_VOLUME_CONFIG,
    hardSetMaxRir: settings.hardSetMaxRir,
  });
  // The present week first: a phone shows only the first columns (decision 55).
  const weeks = [...volume.weeks].reverse();
  const unknown = (m: (typeof MUSCLE_GROUPS)[number]) => weeks.reduce((n, w) => n + w.muscles[m].effortUnknownSets, 0);
  const unmapped = weeks.reduce((n, w) => n + w.unmappedSets, 0);

  return (
    <Card label="Weekly volume">
      <h3>Weekly hard sets per muscle</h3>
      <p className="detail">Present week first; weeks start Monday; {volume.algorithmVersion}</p>
      <div className="wide-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Muscle</th>
              {weeks.map((w) => (
                <th scope="col" key={w.weekStart}>
                  {dayText(w.weekStart)}
                </th>
              ))}
              <th scope="col" style={{ whiteSpace: 'nowrap' }}>
                No effort logged (8 wk)
              </th>
            </tr>
          </thead>
          <tbody>
            {MUSCLE_GROUPS.map((m) => (
              <tr key={m}>
                <th scope="row">{MUSCLE_LABELS[m]}</th>
                {weeks.map((w) => {
                  const v = w.muscles[m].fractionalSets;
                  return (
                    <td key={w.weekStart} style={v >= 10 ? { fontWeight: 'bold' } : undefined}>
                      {fmt(v)}
                    </td>
                  );
                })}
                <td>{fmt(unknown(m))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="detail">
        Bold: 10 or more. Sets with no logged effort are never assumed hard; they are counted in the last column.
        {unmapped > 0 && ` ${String(unmapped)} sets of exercises with no muscles mapped are not counted.`}
      </p>
      <p className="detail">
        Hard set: RIR ≤ {settings.hardSetMaxRir}
        {VOLUME_RULES}
      </p>
    </Card>
  );
}

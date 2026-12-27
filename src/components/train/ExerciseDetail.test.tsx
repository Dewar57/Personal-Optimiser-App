// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { E1RM_DEADLIFT_EXERCISE_IDS, E1RM_VALIDATED_EXERCISE_IDS, e1rmSeries } from '../../engines/strength/index.ts';
import { DEFAULT_STRENGTH_SETTINGS } from '../../storage/schema/settings.ts';
import type { Exercise, Workout } from '../../storage/schema/strength.ts';
import { ExerciseDetail } from './ExerciseDetail.tsx';
import { e1rmDomain, e1rmRows } from './exerciseData.ts';
import { VolumeTable } from './VolumeTable.tsx';

afterEach(cleanup);

const bench: Exercise = {
  id: 'seed-barbell-bench-press',
  name: 'Barbell bench press',
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: ['triceps'] },
  archived: false,
  origin: 'seed',
  schemaVersion: 1,
};
const dip: Exercise = { ...bench, id: 'dip', name: 'Assisted dip', loadType: 'assisted', origin: 'user' };
/** A bench press the owner made: same name, not a seed id, so extended (review-fixes Q1). */
const ownBench: Exercise = { ...bench, id: 'own-bench', origin: 'user' };

const w = (id: string, date: string, exerciseId: string, sets: [number, number, number | null][]): Workout => ({
  id,
  date,
  timeZone: 'Europe/Prague',
  source: 'manual',
  entries: [
    {
      exerciseId,
      sets: sets.map(([loadKg, reps, rir]) => ({
        type: 'working' as const,
        loadKg,
        reps,
        effort: rir === null ? null : { kind: 'rir' as const, value: rir },
      })),
    },
  ],
  schemaVersion: 1,
});

const workouts = [
  w('a', '2026-12-01', bench.id, [[80, 8, 2], [80, 8, 1]]),
  w('b', '2026-12-08', bench.id, [[85, 6, null]]),
  w('c', '2026-12-15', bench.id, [[82.5, 8, 2]]),
  w('d', '2026-12-15', 'dip', [[30, 8, 2]]),
  w('e', '2026-12-16', 'dip', [[25, 8, 2]]),
];

describe('e1RM rows', () => {
  it('one row per session with range and set, lower bounds kept', () => {
    const rows = e1rmRows(e1rmSeries(workouts, bench.id, 'external', E1RM_VALIDATED_EXERCISE_IDS, E1RM_DEADLIFT_EXERCISE_IDS));
    expect(rows.map((r) => [r.date, r.isLowerBound, r.setText])).toEqual([
      ['2026-12-01', false, '80 kg × 8 @ RIR 2'],
      ['2026-12-08', true, '85 kg × 6 @ no effort logged'],
      ['2026-12-15', false, '82.5 kg × 8 @ RIR 2'],
    ]);
    expect(rows[0]?.bandKg[0]).toBeLessThan(rows[0]?.e1rmKg ?? 0);
    const [lo, hi] = e1rmDomain(rows);
    expect(lo % 5).toBe(0);
    expect(hi).toBeGreaterThan(Math.max(...rows.map((r) => r.bandKg[1])));
  });
});

const best = () => screen.getByRole('region', { name: 'Best e1RM' });
const mark = (level: string) => within(best()).queryByRole('button', { name: `Evidence ${level}` });

describe('ExerciseDetail', () => {
  it('shows the progress flag with its evidence, best e1RM with range, and a table twin', async () => {
    render(<ExerciseDetail exercise={bench} workouts={workouts} today="2026-12-16" />);
    expect(screen.getByText('Progressing')).toBeTruthy();
    const progress = within(screen.getByRole('region', { name: 'Progress' }));
    expect(progress.getByRole('button', { name: 'Evidence low' })).toBeTruthy();
    expect(progress.getByText(/stall-v1/)).toBeTruthy();
    expect(best().textContent).toMatch(/\d–[\d.]+ kg, range from equation and assumption choices · confidence moderate · evidence.*e1rm-v7/);
    expect(mark('moderate')).toBeTruthy();
    const table = screen.getByText('Show as table').closest('details');
    const cells = table ? within(table).getAllByRole('cell').map((c) => c.textContent) : [];
    expect(cells).toContain('≥ 102.0');
    expect(cells).toContain('moderate');
    expect(within(table as HTMLElement).getByRole('columnheader', { name: 'Evidence' })).toBeTruthy();
    await userEvent.click(mark('moderate') as HTMLElement);
    expect(screen.getByText(/Epley/)).toBeTruthy();
  });

  it('a lift the equations were not validated on shows low evidence, same values and confidence', () => {
    const own = workouts.map((x) => ({ ...x, entries: x.entries.map((e) => ({ ...e, exerciseId: e.exerciseId === bench.id ? ownBench.id : e.exerciseId })) }));
    render(<ExerciseDetail exercise={ownBench} workouts={own} today="2026-12-16" />);
    expect(best().textContent).toMatch(/confidence moderate · evidence.*e1rm-v7/);
    expect(mark('low')).toBeTruthy();
    const table = screen.getByText('Show as table').closest('details');
    const cells = table ? within(table).getAllByRole('cell').map((c) => c.textContent) : [];
    expect(cells).toContain('≥ 102.0');
    expect(cells).toContain('moderate');
    expect(cells).toContain('low');
  });

  it('leg press: evidence moderate at 5 reps to failure, low above with the reason (e1rm-v7)', async () => {
    const legPress: Exercise = { ...bench, id: 'seed-leg-press', name: 'Leg press' };
    const five = w('f', '2026-12-10', legPress.id, [[200, 5, 0]]);
    const ten = w('g', '2026-12-15', legPress.id, [[200, 8, 2]]);
    render(<ExerciseDetail exercise={legPress} workouts={[five]} today="2026-12-16" />);
    expect(best().textContent).toMatch(/confidence moderate/);
    await userEvent.click(mark('moderate') as HTMLElement);
    expect(screen.queryByText(/run low on the leg press/)).toBeNull();
    cleanup();
    render(<ExerciseDetail exercise={legPress} workouts={[five, ten]} today="2026-12-16" />);
    expect(best().textContent).toMatch(/confidence moderate/);
    await userEvent.click(mark('low') as HTMLElement);
    expect(screen.getByText(/run low on the leg press/)).toBeTruthy();
  });

  it('assisted: no e1RM; records rank less assistance first', () => {
    render(<ExerciseDetail exercise={dip} workouts={workouts} today="2026-12-16" />);
    expect(screen.getByText(/No e1RM for bodyweight or assisted/)).toBeTruthy();
    const loads = screen.getByRole('table', { name: 'Best load at each rep count' });
    expect(within(loads).getByText('assist − 25 kg')).toBeTruthy();
    expect(screen.queryByText('Show as table')).toBeNull();
  });
});

describe('VolumeTable', () => {
  it('counts direct 1 and indirect 0.5, effort-less sets apart, with the reference cited', () => {
    render(<VolumeTable workouts={workouts} exercises={[bench, dip]} settings={DEFAULT_STRENGTH_SETTINGS} today="2026-12-16" />);
    expect(screen.getByText(/≥ 10 sets per muscle per week improved growth .* \(high; currier-2026\)/)).toBeTruthy();
    const row = (name: string) => screen.getByRole('rowheader', { name }).closest('tr');
    const chest = row('Chest');
    const cells = chest ? within(chest).getAllByRole('cell').map((c) => c.textContent) : [];
    // 8 weeks, the present one first, then the no-effort column. 12-15: bench 1 + dip 2; 12-08: unknown only; week of 12-01: 2 sets.
    expect(cells.slice(0, 3)).toEqual(['3', '·', '2']);
    expect(cells.at(-1)).toBe('1');
    expect(screen.getAllByRole('columnheader').slice(1, 3).map((h) => h.textContent)).toEqual(['14.12.2026', '07.12.2026']);
    const triceps = row('Triceps');
    expect(triceps && within(triceps).getAllByRole('cell').map((c) => c.textContent).slice(0, 3)).toEqual(['1.5', '·', '1']);
  });
});

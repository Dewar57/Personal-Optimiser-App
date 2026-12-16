import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '../../storage/seed/exercises.ts';
import { HEADER, SAMPLE } from './fixture.test-data.ts';
import { guessLoadType, hevyWorkoutId, nameTokens, planHevyImport, suggestChoices } from './map.ts';
import { parseHevyCsv, parseHevyDateTime, type HevyRow } from './parse.ts';

const parsed = parseHevyCsv(SAMPLE);
const rows: HevyRow[] = parsed.ok ? parsed.rows : [];

describe('parseHevyCsv', () => {
  it('reads one row per set with dates as written (no time zone)', () => {
    expect(parsed.ok && parsed.issues).toEqual([]);
    expect(rows).toHaveLength(9);
    expect(rows[0]).toMatchObject({ date: '2026-12-05', startTime: '17:30', endTime: '18:40', setType: 'warmup', weightKg: 40 });
    expect(rows[6]).toMatchObject({ exerciseTitle: 'Plank', weightKg: null, reps: null, durationSec: 60 });
  });

  it('parses "5 Dec 2026, 22:47" and rejects any other format', () => {
    expect(parseHevyDateTime('5 Dec 2026, 22:47')).toEqual(['2026-12-05', '22:47']);
    expect(parseHevyDateTime('30 Feb 2026, 10:00')).toBeNull();
    expect(parseHevyDateTime('5 Dez 2026, 22:47')).toBeNull();
    expect(parseHevyDateTime('2026-12-05 22:47')).toBeNull();
    const bad = parseHevyCsv(`${HEADER}\n"A","12/05/2026 10:00","","","Squat","","","0","normal","100","5","","",""`);
    expect(bad.ok && bad.issues[0]?.reason).toMatch(/not like "5 Dec 2026, 22:47"/);
  });

  it('reads files that mix CRLF and LF line ends', () => {
    const lines = SAMPLE.split('\n');
    const mixed = lines.map((l, i) => (i % 3 === 0 ? `${l}\n` : `${l}\r\n`)).join('');
    const r = parseHevyCsv(mixed);
    expect(r.ok && r.rows.length).toBe(9);
    expect(r.ok && r.issues).toEqual([]);
  });

  it('rejects unknown or missing headers instead of guessing', () => {
    const r = parseHevyCsv('"title","start_time","weight_lbs"\n');
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toMatch(/missing .*weight_kg.*unknown weight_lbs/);
  });
});

describe('suggestChoices', () => {
  it('matches library names by their words, else proposes a new exercise with a guessed load type', () => {
    expect(nameTokens('Bench Press (Barbell)')).toBe(nameTokens('Barbell bench press'));
    const choices = suggestChoices(rows, SEED_EXERCISES, {});
    expect(choices.get('Bench Press (Barbell)')).toEqual({ kind: 'existing', exerciseId: 'seed-barbell-bench-press' });
    expect(choices.get('Pull Up (Assisted)')).toEqual({ kind: 'existing', exerciseId: 'seed-assisted-pull-up' });
    expect(choices.get('Lateral Raise (Dumbbell)')).toEqual({ kind: 'existing', exerciseId: 'seed-dumbbell-lateral-raise' });
    expect(guessLoadType('Pull Up (Assisted)', rows)).toBe('assisted');
    expect(choices.get('Chin Up')).toEqual({ kind: 'existing', exerciseId: 'seed-chin-up' });
    expect(choices.get('Plank')).toEqual({ kind: 'new', name: 'Plank', loadType: 'bodyweight' });
    expect(guessLoadType('Triceps Rope Pushdown', rows)).toBe('external');
  });

  it('a remembered mapping wins', () => {
    const choices = suggestChoices(rows, SEED_EXERCISES, { 'Chin Up': 'seed-barbell-bench-press' });
    expect(choices.get('Chin Up')).toEqual({ kind: 'existing', exerciseId: 'seed-barbell-bench-press' });
  });
});

describe('planHevyImport', () => {
  let n = 0;
  const plan = (existing: string[] = []) =>
    planHevyImport({
      rows,
      choices: suggestChoices(rows, SEED_EXERCISES, {}),
      exercises: SEED_EXERCISES,
      existingWorkoutIds: new Set(existing),
      timeZone: 'Europe/Prague',
      newId: () => `new-${String(++n)}`,
    });

  it('builds one workout per Hevy workout, with set types, failure as RIR 0 and RPE as typed', () => {
    const p = plan();
    expect(p.workouts.map((w) => [w.id, w.date, w.startTime, w.endTime, w.source, w.timeZone])).toEqual([
      [hevyWorkoutId('2026-12-05', '17:30', 'Push'), '2026-12-05', '17:30', '18:40', 'hevy-csv', 'Europe/Prague'],
      [hevyWorkoutId('2026-12-08', '07:05', 'Pull'), '2026-12-08', '07:05', '08:00', 'hevy-csv', 'Europe/Prague'],
    ]);
    const bench = p.workouts[0]?.entries[0];
    expect(bench?.note).toBe('pause reps');
    expect(bench?.sets).toEqual([
      { type: 'warmup', loadKg: 40, reps: 10, effort: null },
      { type: 'working', loadKg: 80, reps: 8, effort: { kind: 'rpe', value: 8.5 } },
      { type: 'working', loadKg: 80, reps: 6, effort: { kind: 'rir', value: 0 } },
      { type: 'drop', loadKg: 60, reps: 10, effort: null },
    ]);
  });

  it('keeps supersets, maps empty weight to 0, and reports timed rows and descriptions', () => {
    const p = plan();
    expect(p.workouts[0]?.entries.map((e) => e.supersetGroup)).toEqual([null, 0, 0]);
    expect(p.workouts[1]?.entries[1]?.sets[0]).toEqual({ type: 'working', loadKg: 0, reps: 10, effort: { kind: 'rpe', value: 10 } });
    expect(p.issues.map((i) => i.reason)).toEqual([
      'Plank: timed set (60 s) not stored; the app has no timed sets yet',
      '1 workout description not stored (the app has no workout notes)',
    ]);
    expect(p.importedSets).toBe(8);
    expect(p.newExercises.map((e) => [e.name, e.loadType])).toEqual([
      ['Triceps Rope Pushdown', 'external'],
      ['Plank', 'bodyweight'],
    ]);
  });

  it('an exercise listed twice in a workout is not a duplicate', () => {
    const twice = rows.filter((r) => r.title === 'Pull').map((r) => ({ ...r }));
    const again = { ...twice[0], row: 99 } as HevyRow;
    const p = planHevyImport({
      rows: [...twice, again],
      choices: suggestChoices(rows, SEED_EXERCISES, {}),
      exercises: SEED_EXERCISES,
      existingWorkoutIds: new Set(),
      timeZone: 'Europe/Prague',
      newId: () => 'x',
    });
    expect(p.issues).toEqual([]);
    expect(p.workouts[0]?.entries.map((e) => e.sets.length)).toEqual([1, 1, 1]);
  });

  it('is idempotent: workouts already stored are skipped', () => {
    const first = plan();
    const again = plan(first.workouts.map((w) => w.id));
    expect(again.workouts).toEqual([]);
    expect(again.alreadyImported).toBe(2);
  });
});

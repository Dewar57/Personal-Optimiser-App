import { describe, expect, it } from 'vitest';
import { freshDb } from '../test/db.ts';
import { backupFileName, exportBackup, parseBackup, restoreBackup } from './backup.ts';
import { DB_SCHEMA_VERSION } from './migrations.ts';
import { createDayLogRepo } from './repos/dayLogRepo.ts';
import { createExerciseRepo } from './repos/exerciseRepo.ts';
import { createDraftRepo } from './repos/draftRepo.ts';
import { createRoutineRepo } from './repos/routineRepo.ts';
import { createSettingsRepo } from './repos/settingsRepo.ts';
import { createWorkoutRepo } from './repos/workoutRepo.ts';
import type { Exercise, Routine, Workout } from './schema/strength.ts';
import type { DayLog } from './schema/dayLog.ts';
import { DEFAULT_ENERGY_SETTINGS, DEFAULT_STRENGTH_SETTINGS } from './schema/settings.ts';
import { ValidationError } from './validation.ts';

const NOW = new Date('2026-12-09T08:30:00.000Z');

const days: DayLog[] = [
  {
    date: '2026-01-05',
    timeZone: 'Europe/Prague',
    weightKg: { value: 80.1, quality: 'measured', source: 'csv-import' },
    waistCm: { value: 85, quality: 'measured', source: 'csv-import' },
    intakeKcal: { value: 2500, quality: 'estimated', source: 'csv-import' },
    isTrainingDay: true,
    schemaVersion: 1,
  },
  {
    date: '2026-01-06',
    timeZone: 'Europe/Prague',
    sleep: { onset: '23:10', wake: '06:50', quality: 3 },
    weightKg: { value: 79.6, quality: 'measured', source: 'manual' },
    intakeKcal: { value: null, source: 'missing' },
    isTrainingDay: null,
    caffeine: [{ time: '07:30', mg: 95 }],
    light: { evening: 'filtered' },
    schemaVersion: 1,
  },
];

const bench: Exercise = {
  id: 'seed-barbell-bench-press',
  name: 'Barbell bench press',
  loadType: 'external',
  muscles: { direct: ['chest'], indirect: ['triceps', 'frontDelts'] },
  archived: false,
  origin: 'seed',
  schemaVersion: 1,
};

const workout: Workout = {
  id: '6c1f5a2e-3b4d-4e5f-8a9b-0c1d2e3f4a5b',
  date: '2026-01-05',
  timeZone: 'Europe/Prague',
  source: 'manual',
  entries: [{ exerciseId: bench.id, sets: [{ type: 'working', loadKg: 80, reps: 8, effort: { kind: 'rir', value: 2 } }] }],
  schemaVersion: 1,
};

const routine: Routine = {
  id: 'routine-push',
  name: 'Push',
  archived: false,
  items: [{ exerciseId: bench.id, sets: 3, repsMin: 6, repsMax: 10, targetRir: 2, restSec: 180 }],
  schemaVersion: 1,
};

async function seeded() {
  const db = freshDb();
  await createDayLogRepo(db).putMany(days);
  await createExerciseRepo(db).put(bench);
  await createWorkoutRepo(db).put(workout);
  await createRoutineRepo(db).put(routine);
  await createSettingsRepo(db).saveEnergy({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -400, legacyConfig: { calFloor: 1600 } });
  await createSettingsRepo(db).saveStrength({ ...DEFAULT_STRENGTH_SETTINGS, loadStepKg: 1.25 });
  return db;
}

describe('JSON backup', () => {
  it('round-trips: export → restore into an empty DB → export is identical', async () => {
    const first = await exportBackup(await seeded(), NOW);
    const target = freshDb();
    await restoreBackup(target, parseBackup(first));
    expect(await exportBackup(target, NOW)).toBe(first);
    expect(await createDayLogRepo(target).all()).toEqual(days);
    expect(await createExerciseRepo(target).all()).toEqual([bench]);
    expect(await createWorkoutRepo(target).all()).toEqual([workout]);
    expect(await createRoutineRepo(target).all()).toEqual([routine]);
    expect((await createSettingsRepo(target).getStrength()).loadStepKg).toBe(1.25);
  });

  it('writes backup version 3 with the current schema version', async () => {
    const backup = parseBackup(await exportBackup(await seeded(), NOW));
    expect([backup.backupVersion, backup.dbSchemaVersion]).toEqual([3, DB_SCHEMA_VERSION]);
  });

  it('leaves the workout in progress out, and restore discards it', async () => {
    const db = await seeded();
    await createDraftRepo(db).save({
      id: 'active',
      date: '2026-01-07',
      timeZone: 'Europe/Prague',
      startTime: '18:00',
      source: 'manual',
      routineId: null,
      entries: [],
      rest: null,
      schemaVersion: 1,
    });
    const text = await exportBackup(db, NOW);
    expect(text).not.toContain('2026-01-07');
    await restoreBackup(db, parseBackup(text));
    expect(await createDraftRepo(db).get()).toBeUndefined();
  });

  it('keeps missing readings without a quality', async () => {
    const backup = parseBackup(await exportBackup(await seeded(), NOW));
    expect(backup.tables.dayLogs[1]?.intakeKcal).toEqual({ value: null, source: 'missing' });
  });

  it('restore replaces existing data', async () => {
    const text = await exportBackup(await seeded(), NOW);
    const target = freshDb();
    await createDayLogRepo(target).put({ ...days[0], date: '2025-12-31' } as DayLog);
    await restoreBackup(target, parseBackup(text));
    expect((await createDayLogRepo(target).all()).map((d) => d.date)).toEqual(['2026-01-05', '2026-01-06']);
  });

  it('restore replaces strength tables too', async () => {
    const empty = freshDb();
    const emptyText = await exportBackup(empty, NOW);
    const target = await seeded();
    await restoreBackup(target, parseBackup(emptyText));
    expect(await createExerciseRepo(target).all()).toEqual([]);
    expect(await createWorkoutRepo(target).all()).toEqual([]);
    expect(await createRoutineRepo(target).all()).toEqual([]);
  });

  it('names files backup-YYYY-MM-DD.json', () => {
    expect(backupFileName(NOW)).toBe('backup-2026-12-09.json');
  });
});

describe('JSON backup: version 1 files (before M3b)', () => {
  const v1 = (dayLogs: unknown[]) =>
    JSON.stringify({
      format: 'poe-backup',
      backupVersion: 1,
      dbSchemaVersion: 1,
      exportedAt: '2026-12-01T10:00:00.000Z',
      tables: { dayLogs, settings: [DEFAULT_ENERGY_SETTINGS] },
    });

  it('restores, with empty strength tables', async () => {
    const backup = parseBackup(v1(days));
    expect(backup.backupVersion).toBe(3);
    expect(backup.tables.dayLogs).toEqual(days);
    const target = await seeded();
    await restoreBackup(target, backup);
    expect(await createDayLogRepo(target).all()).toEqual(days);
    expect(await createWorkoutRepo(target).all()).toEqual([]);
  });

  it('moves DayLog.strength into exercises and workouts', () => {
    const backup = parseBackup(v1([{ ...days[0], strength: [{ exercise: 'Squat', sets: [{ loadKg: 100, reps: 5, rpe: 8 }] }] }]));
    expect(backup.tables.dayLogs).toEqual([days[0]]);
    expect(backup.tables.exercises.map((e) => e.name)).toEqual(['Squat']);
    expect(backup.tables.workouts[0]?.entries[0]?.sets).toEqual([
      { type: 'working', loadKg: 100, reps: 5, effort: { kind: 'rpe', value: 8 } },
    ]);
  });

  it('still rejects an invalid version 1 record', () => {
    expect(() => parseBackup(v1([{ ...days[0], weightKg: { value: 900, quality: 'measured', source: 'manual' } }]))).toThrow(
      /dayLogs\.0\.weightKg\.value/,
    );
  });
});

describe('JSON backup: version 2 files (M3b)', () => {
  const v2 = JSON.stringify({
    format: 'poe-backup',
    backupVersion: 2,
    dbSchemaVersion: 2,
    exportedAt: '2026-12-10T10:00:00.000Z',
    tables: { dayLogs: days, settings: [DEFAULT_ENERGY_SETTINGS], exercises: [bench], workouts: [workout] },
  });

  it('restores, with no routines and default strength settings', async () => {
    const backup = parseBackup(v2);
    expect(backup.backupVersion).toBe(3);
    expect(backup.tables.routines).toEqual([]);
    const target = await seeded();
    await restoreBackup(target, backup);
    expect(await createWorkoutRepo(target).all()).toEqual([workout]);
    expect(await createRoutineRepo(target).all()).toEqual([]);
    expect(await createSettingsRepo(target).getStrength()).toEqual(DEFAULT_STRENGTH_SETTINGS);
  });

  it('rejects strength settings, which version 2 did not have', () => {
    const bad = v2.replace('"settings":[', `"settings":[${JSON.stringify(DEFAULT_STRENGTH_SETTINGS)},`);
    expect(() => parseBackup(bad)).toThrow(ValidationError);
  });
});

describe('JSON backup: rejected input leaves the DB untouched', () => {
  const rejects = async (mutate: (text: string) => string, message: RegExp) => {
    const text = await exportBackup(await seeded(), NOW);
    const target = await seeded();
    const before = await exportBackup(target, NOW);
    expect(() => parseBackup(mutate(text))).toThrow(ValidationError);
    expect(() => parseBackup(mutate(text))).toThrow(message);
    expect(await exportBackup(target, NOW)).toBe(before);
  };

  it('truncated JSON', () => rejects((t) => t.slice(0, 100), /not valid JSON/));
  it('wrong format tag', () => rejects((t) => t.replace('"poe-backup"', '"trenda"'), /format/));
  it('backup from a newer app', () => rejects((t) => t.replace(`"dbSchemaVersion": ${DB_SCHEMA_VERSION}`, '"dbSchemaVersion": 7'), /newer app/));
  it('an invalid record', () => rejects((t) => t.replace('80.1', '801'), /dayLogs\.0\.weightKg\.value/));
  it('a quality on a missing reading', () =>
    rejects((t) => t.replace('"value": null,\n', '"value": null,\n"quality": "assumed",\n'), /intakeKcal/));
  it('duplicate dates', () => rejects((t) => t.replace('"2026-01-06"', '"2026-01-05"'), /duplicate dates/));
  it('a newer backup version', () => rejects((t) => t.replace('"backupVersion": 3', '"backupVersion": 4'), /newer app/));
  it('a routine with an unknown exercise', () =>
    rejects((t) => {
      const key = '"exerciseId": "seed-barbell-bench-press"';
      const at = t.lastIndexOf(key);
      return `${t.slice(0, at)}"exerciseId": "seed-gone"${t.slice(at + key.length)}`;
    }, /routines\.0\.items\.0\.exerciseId: unknown exercise seed-gone/));
  it('two settings documents with the same id', () =>
    rejects((t) => t.replace('"settings": [', `"settings": [${JSON.stringify(DEFAULT_STRENGTH_SETTINGS)},`), /duplicate settings ids/));
  it('a workout with an unknown exercise', () =>
    rejects((t) => t.replace('"exerciseId": "seed-barbell-bench-press"', '"exerciseId": "seed-gone"'), /unknown exercise seed-gone/));
  it('an invalid set', () => rejects((t) => t.replace('"reps": 8', '"reps": -8'), /workouts\.0\.entries\.0\.sets\.0\.reps/));
  it('a duplicate exercise name', () =>
    rejects((t) => t.replace('"exercises": [', `"exercises": [${JSON.stringify({ ...bench, id: 'x' })},`), /duplicate exercise name/));

  it('restoreBackup validates again and rolls back on failure', async () => {
    const target = await seeded();
    const before = await exportBackup(target, NOW);
    const bad = parseBackup(before);
    (bad.tables.dayLogs[0] as { weightKg: { value: number } }).weightKg.value = -1;
    await expect(restoreBackup(target, bad)).rejects.toThrow(ValidationError);
    expect(await exportBackup(target, NOW)).toBe(before);
  });
});

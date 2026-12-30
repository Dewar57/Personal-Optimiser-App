import { describe, expect, it } from 'vitest';
import { creatine, focusPill, focusSkipped, focusTaken, maintain, tapeDay } from '../../test/logRefitFixtures.ts';
import { PoeDb } from '../db.ts';
import { ChangedMeanwhileError } from '../changedMeanwhile.ts';
import { SCHEMA_STEPS } from '../migrations.ts';
import { ValidationError } from '../validation.ts';
import { createBodyMeasurementRepo } from './bodyMeasurementRepo.ts';
import { createEnergyGoalRepo } from './energyGoalRepo.ts';
import { createSupplementEntryRepo } from './supplementEntryRepo.ts';
import { createSupplementRepo, type SupplementContent } from './supplementRepo.ts';

const T0 = Date.UTC(2026, 11, 22, 7);
let n = 0;
function setup() {
  const clock = { now: T0 };
  const db = new PoeDb(`poe-log-refit-${String(++n)}`, SCHEMA_STEPS, { nowMs: () => clock.now, newDeviceId: () => 'dev-local' });
  return { db, clock };
}
const iso = (ms: number) => new Date(ms).toISOString();
const stamps = ['createdAt', 'updatedAt', 'schemaVersion'];
const content = Object.fromEntries(Object.entries(focusPill).filter(([key]) => !stamps.includes(key))) as SupplementContent;

describe('goals and measurements', () => {
  it('one record per day, listed by date, queued for sync', async () => {
    const { db } = setup();
    const goals = createEnergyGoalRepo(db);
    await goals.put(maintain);
    await goals.put({ ...maintain, date: '2026-12-01', goalOffsetKcal: -400 });
    await goals.put({ ...maintain, goalOffsetKcal: 250 });
    expect((await goals.all()).map((g) => [g.date, g.goalOffsetKcal])).toEqual([['2026-12-01', -400], ['2026-12-20', 250]]);
    await goals.delete('2026-12-01');
    expect(await goals.all()).toHaveLength(1);

    const tape = createBodyMeasurementRepo(db);
    await tape.put(tapeDay);
    expect(await tape.get(tapeDay.date)).toEqual(tapeDay);
    expect((await db.outbox.toArray()).map((o) => [o.table, o.key])).toEqual([
      ['bodyMeasurements', '2026-12-20'],
      ['energyGoals', '2026-12-01'],
      ['energyGoals', '2026-12-20'],
    ]);
    await tape.delete(tapeDay.date);
    expect(await tape.all()).toEqual([]);
  });

  it('lists the measuring days of a range', async () => {
    const { db } = setup();
    const tape = createBodyMeasurementRepo(db);
    for (const date of ['2026-12-20', '2026-12-27', '2026-12-14', '2026-12-28']) await tape.put({ ...tapeDay, date });
    expect(await tape.dates('2026-12-20', '2026-12-27')).toEqual(['2026-12-20', '2026-12-27']);
  });

  it('asks before an emptied form deletes a day that changed meanwhile, and keeps that version on request', async () => {
    const { db } = setup();
    const tape = createBodyMeasurementRepo(db);
    const other = { ...tapeDay, note: 'jinak' };
    await tape.put(other);
    await expect(tape.delete(tapeDay.date, { basedOn: tapeDay })).rejects.toBeInstanceOf(ChangedMeanwhileError);
    expect(await tape.get(tapeDay.date)).toEqual(other);
    const deleted = await tape.delete(tapeDay.date, { basedOn: other, keepOther: true });
    expect(await tape.get(tapeDay.date)).toBeUndefined();
    expect(await db.syncConflicts.toArray()).toMatchObject([{ table: 'bodyMeasurements', key: tapeDay.date, local: null, remote: other }]);
    expect(await deleted?.undo()).toBe('restored');
    expect(await tape.get(tapeDay.date)).toEqual(other);
    expect(await tape.delete('2026-01-01', { basedOn: null })).toBeNull();
  });

  it('refuse an invalid record, writing nothing', async () => {
    const { db } = setup();
    await expect(createEnergyGoalRepo(db).put({ ...maintain, goalOffsetKcal: 9000 })).rejects.toBeInstanceOf(ValidationError);
    await expect(createBodyMeasurementRepo(db).put({ ...tapeDay, sites: {} })).rejects.toBeInstanceOf(ValidationError);
    expect([await db.energyGoals.count(), await db.bodyMeasurements.count()]).toEqual([0, 0]);
  });
});

describe('the supplement library', () => {
  it('stamps what it saves; saving without a change writes nothing', async () => {
    const { db, clock } = setup();
    const repo = createSupplementRepo(db);
    const first = await repo.save(content, { basedOn: null });
    expect(first).toEqual({ ...focusPill, createdAt: iso(T0), updatedAt: iso(T0) });
    clock.now += 60_000;
    // A double tap on Save.
    expect(await repo.save(content, { basedOn: null })).toEqual(first);
    const changed = await repo.save({ ...content, usualDose: 1 }, { basedOn: first });
    expect(changed).toEqual({ ...first, usualDose: 1, updatedAt: iso(T0 + 60_000) });
    expect(await repo.get(focusPill.id)).toEqual(changed);
  });

  it('asks before it overwrites a change from another device, and keeps that one on request', async () => {
    const { db } = setup();
    const repo = createSupplementRepo(db);
    const opened = await repo.save(content);
    const other = { ...opened, usualDose: 3 };
    await db.supplements.put(other);
    const mine = { ...content, name: 'Kofein' };
    await expect(repo.save(mine, { basedOn: opened })).rejects.toBeInstanceOf(ChangedMeanwhileError);
    expect(await repo.get(content.id)).toEqual(other);
    const saved = await repo.save(mine, { basedOn: other, keepOther: true });
    expect(await db.syncConflicts.toArray()).toMatchObject([{ table: 'supplements', local: saved, remote: other, resolvedAt: null }]);
  });

  it('sorts by name, whatever the case', async () => {
    const { db } = setup();
    const repo = createSupplementRepo(db);
    for (const [id, name] of [['a', 'železo'], ['b', 'Vitamin D'], ['c', 'kreatin']] as const) await repo.save({ ...content, id, name });
    expect((await repo.all()).map((s) => s.name)).toEqual(['kreatin', 'Vitamin D', 'železo']);
  });

  it('archives one that has entries, a skipped one too, and deletes an unused one', async () => {
    const { db, clock } = setup();
    const repo = createSupplementRepo(db);
    await repo.save(content);
    await createSupplementEntryRepo(db).put(focusSkipped);
    clock.now += 60_000;
    await repo.delete(content.id);
    expect(await repo.get(content.id)).toMatchObject({ archived: true, updatedAt: iso(T0 + 60_000) });
    await repo.setArchived(content.id, false);
    await createSupplementEntryRepo(db).delete(focusSkipped.id);
    await repo.delete(content.id);
    expect(await repo.all()).toEqual([]);
    await expect(repo.setArchived('gone', true)).rejects.toBeInstanceOf(ValidationError);
  });

  it('takes back a delete, and an archiving that stood in for one', async () => {
    const { db, clock } = setup();
    const repo = createSupplementRepo(db);
    const stored = await repo.save(content);
    clock.now += 60_000;
    const deleted = await repo.delete(content.id);
    expect(deleted).toMatchObject({ how: 'deleted', record: stored });
    expect(await deleted?.undo()).toBe('restored');
    // Exactly as it was, the dates too.
    expect(await repo.get(content.id)).toEqual(stored);
    expect(await deleted?.undo()).toBe('exists');

    await createSupplementEntryRepo(db).put(focusTaken);
    const archived = await repo.delete(content.id);
    expect(archived?.how).toBe('archived');
    // Archived already: nothing is left to delete.
    expect(await repo.delete(content.id)).toBeNull();
    expect(await archived?.undo()).toBe('restored');
    expect((await repo.get(content.id))?.archived).toBe(false);
    expect(await repo.delete('gone')).toBeNull();
  });
});

describe('supplement entries', () => {
  it('one daily entry per day and supplement: taking a skipped one replaces it, and back', async () => {
    const { db } = setup();
    await createSupplementRepo(db).save(content);
    const repo = createSupplementEntryRepo(db);
    const skipped = { ...focusSkipped, id: focusTaken.id, date: focusTaken.date };
    for (const entry of [skipped, focusTaken, focusTaken, skipped]) {
      await repo.put(entry);
      expect(await repo.all()).toEqual([entry]);
    }
  });

  it('need a supplement in the library, but outlive it', async () => {
    const { db } = setup();
    const repo = createSupplementEntryRepo(db);
    await expect(repo.put(focusTaken)).rejects.toThrow(/unknown supplement/);
    await db.supplementEntries.put(focusTaken);
    await repo.put({ ...focusTaken, time: '08:00' });
    expect((await repo.all())[0]).toMatchObject({ time: '08:00' });
  });

  it('keep their dose when the supplement changes', async () => {
    const { db } = setup();
    const library = createSupplementRepo(db);
    await library.save(content);
    const repo = createSupplementEntryRepo(db);
    await repo.put(focusTaken);
    await library.save({ ...content, usualDose: 1, caffeineMgPerUnit: 50, ingredients: [{ name: 'L-theanin', perUnit: 50, unit: 'mg' }] });
    expect(await repo.all()).toEqual([focusTaken]);
  });

  it('gives back what it deletes, and Undo needs no supplement', async () => {
    const { db } = setup();
    const repo = createSupplementEntryRepo(db);
    await db.supplementEntries.put(focusTaken);
    const deleted = await repo.delete(focusTaken.id);
    expect(deleted).toMatchObject({ how: 'deleted', record: focusTaken });
    expect(await repo.all()).toEqual([]);
    expect(await deleted?.undo()).toBe('restored');
    expect(await repo.all()).toEqual([focusTaken]);
    expect(await deleted?.undo()).toBe('exists');
    expect(await repo.delete('gone')).toBeNull();
  });
});

describe('"Take daily" and "Skip"', () => {
  const DAY = { date: '2026-12-20', timeZone: 'Europe/Prague' };
  async function withLibrary() {
    const { db } = setup();
    const occasional = { ...focusPill, id: 'occasional', name: 'Hořčík', daily: false };
    await db.supplements.bulkPut([focusPill, creatine, occasional, { ...creatine, id: 'old', name: 'Zinek', archived: true }]);
    const repo = createSupplementEntryRepo(db);
    /** Per entry: what, and how. */
    const states = async () => Object.fromEntries((await repo.all()).map((e) => [e.id, e.status === 'taken' ? e.time : e.status]));
    return { db, repo, states };
  }

  it('logs the usual dose of every daily one, once', async () => {
    const { repo, states } = await withLibrary();
    await repo.takeDaily({ ...DAY, time: '07:30' });
    const [pill, scoop] = (await repo.all()).sort((a, b) => b.id.localeCompare(a.id));
    expect(pill).toEqual(focusTaken);
    // Neither caffeine nor ingredients known: not known, not 0.
    expect(scoop).toEqual({
      id: '2026-12-20-creatine', ...DAY, supplementId: 'creatine', name: 'Kreatin', source: 'manual', schemaVersion: 1,
      status: 'taken', time: '07:30', dose: 5, unit: 'g', caffeineMg: null, quality: 'estimated',
    });
    const before = await states();
    await Promise.all([repo.takeDaily({ ...DAY, time: '07:31' }), repo.takeDaily({ ...DAY, time: '07:32' })]);
    expect(await states()).toEqual(before);
  });

  it('leaves alone what is skipped or logged by hand', async () => {
    const { repo, states } = await withLibrary();
    await repo.skip('creatine', DAY);
    await repo.put({ ...focusTaken, id: 'by-hand', time: '06:00' });
    await repo.takeDaily({ ...DAY, time: null });
    expect(await states()).toEqual({ '2026-12-20-creatine': 'skipped', 'by-hand': '06:00' });
    // Another day is open.
    await repo.takeDaily({ ...DAY, date: '2026-12-19', time: null });
    expect(await states()).toMatchObject({ '2026-12-19-creatine': null, [`2026-12-19-${focusPill.id}`]: null });
  });

  it('Skip never replaces a dose that came in meanwhile', async () => {
    const { repo, states } = await withLibrary();
    await repo.takeDaily({ ...DAY, time: '07:30' });
    await repo.skip('creatine', DAY);
    expect((await states())['2026-12-20-creatine']).toBe('07:30');
    await expect(repo.skip('gone', DAY)).rejects.toBeInstanceOf(ValidationError);
  });

  it('never leaves one both taken and skipped on a day', async () => {
    const { repo, states } = await withLibrary();
    const skipped = { ...focusSkipped, id: focusTaken.id, date: focusTaken.date };
    await repo.put(skipped);
    const deleted = await repo.delete(skipped.id);
    await repo.put(skipped);
    // Skipped on another device while the form of a new dose was open.
    await repo.put({ ...focusTaken, id: 'by-hand' });
    expect(await states()).toEqual({ 'by-hand': '07:30' });
    await expect(repo.put(skipped)).rejects.toThrow(/logged as taken/);
    await expect(deleted?.undo()).rejects.toThrow(/logged as taken/);
    expect(await states()).toEqual({ 'by-hand': '07:30' });
  });
});

// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { changeCards } from '../../app/cards.ts';
import { clearUndoLine } from '../../app/undo.ts';
import { UndoLine } from '../../app/UndoLine.tsx';
import { isSubPage } from '../../app/subPages.ts';
import { useHashSubPath } from '../../app/useHashRoute.ts';
import type { PoeDb } from '../../storage/db.ts';
import type { Supplement, SupplementEntry } from '../../storage/schema/supplement.ts';
import { freshDb } from '../../test/db.ts';
import { creatine, focusPill, focusSkipped, focusTaken } from '../../test/logRefitFixtures.ts';
import { startAt } from '../../test/weekStrip.ts';
import { SupplementLog } from './SupplementLog.tsx';
import { TodayScreen } from './TodayScreen.tsx';

const TODAY = '2026-12-20';
const PAST = '2026-12-19';
const TZ = 'Europe/Prague';
/** 08:15 in Prague. */
const NOW = new Date('2026-12-20T07:15:00Z');
const magnesium: Supplement = { ...creatine, id: 'magnesium', name: 'Hořčík', doseUnit: 'mg', usualDose: 300, daily: false };

/** Today and its pages, as the app shows them. */
function Pages({ db }: { db: PoeDb }) {
  const path = useHashSubPath();
  return isSubPage('today', path) ? <SupplementLog db={db} now={NOW} timeZone={TZ} newId={() => 'new-1'} /> : <TodayScreen db={db} now={NOW} timeZone={TZ} />;
}

beforeEach(() => {
  changeCards('today', undefined);
});
afterEach(() => {
  cleanup();
  act(clearUndoLine);
});

async function setup({ library = [focusPill, creatine, magnesium], entries = [], day = 'today', path = '' }: { library?: Supplement[]; entries?: SupplementEntry[]; day?: string; path?: string } = {}) {
  startAt(`#/today${path}?day=${day}`);
  const db = freshDb();
  await db.supplements.bulkPut(library);
  await db.supplementEntries.bulkPut(entries);
  const user = userEvent.setup();
  render(
    <>
      <Pages db={db} />
      <UndoLine />
    </>,
  );
  if (path === '') await screen.findByRole('heading', { name: 'Body' });
  const stored = () => db.supplementEntries.orderBy('id').toArray();
  return { db, user, stored };
}
const card = () => screen.findByRole('region', { name: 'Supplements' });
const rows = async () => within(await card()).getAllByRole('listitem').map((r) => r.textContent);
const takeDaily = () => screen.queryByRole('button', { name: /^Take daily/ });
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const field = (name: string) => screen.findByLabelText<HTMLInputElement>(name);
const skippedCreatine = (date: string): SupplementEntry => ({ ...focusSkipped, id: `${date}-creatine`, date, supplementId: 'creatine', name: 'Kreatin' });

describe('Take daily and Skip on Today', () => {
  it('logs every open daily supplement with one tap, now, and the row goes', async () => {
    const { user, stored } = await setup();
    expect(takeDaily()?.textContent).toBe('Take daily (2)');
    expect(await rows()).toEqual(['Kofein s L-theaninemNot loggedSkip', 'KreatinNot loggedSkip']);
    await user.click(button('Take daily (2)'));
    await waitFor(() => {
      expect(takeDaily()).toBeNull();
    });
    expect(await rows()).toEqual([
      'Kofein s L-theaninem Taken 08:15 · 2 pieces, measured · caffeine 200 mg · L-theanin 400 mg',
      'Kreatin Taken 08:15 · 5 g, estimated',
    ]);
    expect(await stored()).toMatchObject([{ id: `${TODAY}-creatine`, time: '08:15' }, { ...focusTaken, time: '08:15' }]);
    // The weight is still open.
    expect(screen.getByLabelText('Weight')).toBeTruthy();
  });

  it('gives a past day no time, as for a single dose', async () => {
    const { user, stored } = await setup({ day: PAST });
    await user.click(button('Take daily (2)'));
    await waitFor(async () => {
      expect((await stored()).map((e) => [e.id, e.status === 'taken' && e.time])).toEqual([[`${PAST}-creatine`, null], [`${PAST}-${focusPill.id}`, null]]);
    });
    expect((await rows())[1]).toBe('Kreatin Taken without a time · 5 g, estimated');
  });

  it('a skipped one stays skipped, and nothing says missed', async () => {
    const { user, stored } = await setup();
    await user.click(await screen.findByRole('button', { name: 'Skip Kreatin' }));
    await screen.findByRole('button', { name: 'Take daily (1)' });
    expect(await rows()).toEqual(['Kofein s L-theaninemNot loggedSkip', 'Kreatin Skipped']);
    await user.click(button('Take daily (1)'));
    await waitFor(() => {
      expect(takeDaily()).toBeNull();
    });
    expect(await stored()).toMatchObject([{ id: `${TODAY}-creatine`, status: 'skipped' }, { status: 'taken' }]);
    expect(document.body.textContent).not.toMatch(/miss|streak|%/i);
  });

  it('has no card and no row while the library is empty, or when every one is archived', async () => {
    await setup({ library: [] });
    expect(screen.queryByRole('region', { name: 'Supplements' })).toBeNull();
    expect(takeDaily()).toBeNull();
    cleanup();
    await setup({ library: [{ ...focusPill, archived: true }] });
    expect(screen.queryByRole('region', { name: 'Supplements' })).toBeNull();
  });

  it('hides the card and the row in Edit cards, each by itself', async () => {
    const { user } = await setup();
    act(() => {
      changeCards('today', { order: [], hidden: ['supplements'] });
    });
    // On a busy computer the page can be drawn a moment before it listens to the cards; React then catches up by itself.
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Supplements' })).toBeNull();
    });
    expect(takeDaily()).toBeTruthy();
    act(() => {
      changeCards('today', { order: [], hidden: ['toLog'] });
    });
    expect(takeDaily()).toBeNull();
    await user.click(await screen.findByRole('button', { name: 'Skip Kreatin' }));
    await waitFor(async () => {
      expect((await rows())[1]).toBe('Kreatin Skipped');
    });
  });
});

describe('one dose', () => {
  it('logs one that is not daily, with the usual dose and the time now filled in', async () => {
    const { user, stored } = await setup();
    await user.click(button('Log another'));
    const sheet = within(screen.getByRole('dialog', { name: 'Log another' }));
    expect(sheet.getAllByRole('link').map((l) => l.textContent)).toEqual(['Hořčík 300 mg']);
    await user.click(sheet.getByRole('link'));
    expect((await field('Dosemg')).value).toBe('300');
    expect((await field('Time')).value).toBe('08:15');
    expect(screen.getByRole('link', { name: 'Back to Today' }).getAttribute('href')).toBe('#/today');
    expect(screen.getByText('Saved as estimated. Its caffeine is not known.')).toBeTruthy();
    await user.click(button('Save'));
    expect((await rows())[0]).toBe('Hořčík Taken 08:15 · 300 mg, estimated');
    expect(await stored()).toMatchObject([{ id: 'new-1', supplementId: 'magnesium', date: TODAY, timeZone: TZ, dose: 300, time: '08:15' }]);
    // A daily one that is not logged stays open.
    expect(takeDaily()?.textContent).toBe('Take daily (2)');
  });

  it('starts a past day without a time, and its values follow the dose', async () => {
    const { user, stored } = await setup({ day: PAST, path: `/supplement/${focusPill.id}` });
    const dose = await field('Dosepieces');
    expect(screen.queryByText(/× the usual dose/)).toBeNull();
    expect((await field('Time')).value).toBe('');
    expect(screen.getByText('19.12.2026')).toBeTruthy();
    await user.clear(dose);
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Dose: enter a number above 0.');
    await user.type(dose, '1,5');
    expect(screen.getByText('Saved as measured. In this dose: caffeine 150 mg · L-theanin 300 mg.')).toBeTruthy();
    expect(screen.getByText('This is 0.75 × the usual dose of 2 pieces.')).toBeTruthy();
    await user.clear(dose);
    await user.type(dose, '20');
    expect(screen.getByText('This is 10 × the usual dose of 2 pieces.')).toBeTruthy();
    await user.click(button('Save'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/^Caffeine in this dose: /);
    await user.clear(dose);
    await user.type(dose, '1');
    await user.click(button('Save'));
    await card();
    expect(await stored()).toMatchObject([{ id: 'new-1', date: PAST, time: null, dose: 1, caffeineMg: 100, ingredients: [{ dose: 200 }] }]);
  });

  it('takes a skipped one after all: the entry is replaced', async () => {
    const { user, stored } = await setup({ entries: [skippedCreatine(TODAY)] });
    await user.click(await screen.findByRole('link', { name: /^Kreatin Skipped/ }));
    await user.click(await screen.findByRole('link', { name: 'Log a dose instead' }));
    await field('Doseg');
    await user.click(button('Save'));
    await card();
    expect(await stored()).toMatchObject([{ id: `${TODAY}-creatine`, status: 'taken', dose: 5, time: '08:15' }]);
  });

  it('changes an entry from its own values, not from the supplement as it is now', async () => {
    const { db, user, stored } = await setup({ library: [{ ...focusPill, caffeineMgPerUnit: 1, name: 'Renamed', ingredients: undefined }], entries: [focusTaken] });
    await user.click(await screen.findByRole('link', { name: /^Kofein s L-theaninem/ }));
    const dose = await field('Dosepieces');
    await user.clear(dose);
    await user.type(dose, '3');
    await user.clear(await field('Time'));
    await user.click(button('Save'));
    await card();
    expect(await stored()).toEqual([{ ...focusTaken, dose: 3, time: null, caffeineMg: 300, ingredients: [{ name: 'L-theanin', dose: 600, unit: 'mg' }] }]);
    expect(await db.syncConflicts.count()).toBe(0);
  });

  it('asks when the entry changed on another device while the form was open', async () => {
    const { db, user, stored } = await setup({ entries: [focusTaken], path: `/supplement-entry/${focusTaken.id}` });
    const dose = await field('Dosepieces');
    await user.clear(dose);
    await user.type(dose, '1');
    const other: SupplementEntry = { ...focusTaken, time: '09:00' };
    await act(() => db.supplementEntries.put(other));
    await user.click(button('Save'));
    await screen.findByRole('dialog', { name: /^Changed while you were editing/ });
    await user.click(button('Save mine'));
    await card();
    expect(await stored()).toMatchObject([{ dose: 1, time: '07:30' }]);
    expect(await db.syncConflicts.count()).toBe(1);
  });

  it('deletes at once with Undo, a skipped one too', async () => {
    const { user, stored } = await setup({ entries: [focusTaken, skippedCreatine(TODAY)] });
    for (const [name, line] of [[/^Kofein/, 'Kofein s L-theaninem'], [/^Kreatin/, 'Kreatin']] as const) {
      await user.click(await screen.findByRole('link', { name }));
      await user.click(await screen.findByRole('button', { name: 'Delete' }));
      await card();
      expect(await stored()).toHaveLength(1);
      expect(screen.getByText(`Deleted: ${line}, 20.12.2026`)).toBeTruthy();
      await user.click(button('Undo'));
      await screen.findByText(/^Back again/);
      expect(await stored()).toHaveLength(2);
    }
  });

  it('says so when an address leads to nothing', async () => {
    await setup({ path: '/supplement/gone' });
    expect(await screen.findByText('Supplement not found.')).toBeTruthy();
    cleanup();
    await setup({ path: '/supplement-entry/gone' });
    expect(await screen.findByText('Entry not found.')).toBeTruthy();
  });
});

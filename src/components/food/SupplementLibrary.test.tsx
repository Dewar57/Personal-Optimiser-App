// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearUndoLine } from '../../app/undo.ts';
import { UndoLine } from '../../app/UndoLine.tsx';
import { EVIDENCE } from '../../evidence/rules.ts';
import type { Supplement, SupplementEntry } from '../../storage/schema/supplement.ts';
import { freshDb } from '../../test/db.ts';
import { noSeed } from '../../test/foodFixtures.ts';
import { focusPill, focusTaken } from '../../test/logRefitFixtures.ts';
import { FoodScreen } from './FoodScreen.tsx';

const goTo = (hash: string) => {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
};
beforeEach(() => {
  goTo('#/food/library');
});
afterEach(() => {
  cleanup();
  clearUndoLine();
});

async function setup({ supplements = [focusPill], entries = [] }: { supplements?: Supplement[]; entries?: SupplementEntry[] } = {}) {
  const db = freshDb();
  await db.supplements.bulkPut(supplements);
  await db.supplementEntries.bulkPut(entries);
  const user = userEvent.setup();
  render(
    <>
      <FoodScreen seed={noSeed} db={db} now={new Date('2026-12-20T11:30:00Z')} timeZone="Europe/Prague" newId={() => 'new-1'} />
      <UndoLine />
    </>,
  );
  await user.click(await screen.findByRole('link', { name: 'Supplements' }));
  await screen.findByRole('heading', { name: 'Supplements', level: 2 });
  return { db, user };
}
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const field = (name: string | RegExp) => screen.findByLabelText<HTMLInputElement>(name);
const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('link', { name: focusPill.name }));
  return field('Name');
};

describe('supplement library', () => {
  it('adds a supplement with values typed for the usual dose', async () => {
    const { db, user } = await setup({ supplements: [] });
    expect(await screen.findByText('No supplements yet.')).toBeTruthy();
    // `g-8`
    expect(screen.getByText(/^Log one dose once: as a food or as a supplement, never as both\./)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to Food library' }).getAttribute('href')).toBe('#/food/library');
    await user.click(button('New supplement'));
    await user.type(await field('Name'), 'Kofein s theaninem');
    await user.type(await field('Usual dose'), '2');
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Usual dose: pick a unit.Usual dose: pick how it is known.');
    await user.click(button('piece'));
    await user.click(button('Weighed or counted'));
    await user.type(await field(/^Caffeine/), '100');
    expect(screen.getByText('= 50 mg per piece')).toBeTruthy();
    await user.click(button('Add ingredient'));
    await user.type(await field('Ingredient 1 name'), 'L-theanin');
    await user.type(await field('Ingredient 1 amount'), '200');
    await user.click(screen.getByLabelText('Taken daily'));
    await user.click(button('Save'));
    expect(await screen.findByText('2 pieces, measured · daily · caffeine 100 mg · L-theanin 200 mg')).toBeTruthy();
    expect(await db.supplements.toArray()).toMatchObject([
      { id: 'new-1', caffeineMgPerUnit: 50, ingredients: [{ name: 'L-theanin', perUnit: 100, unit: 'mg' }], daily: true, archived: false },
    ]);
  });

  it('writes nothing when saved without a change, and keeps the value per unit under a new dose', async () => {
    const odd = { ...focusPill, usualDose: 3, caffeineMgPerUnit: 100 / 3 };
    const { db, user } = await setup({ supplements: [odd] });
    await open(user);
    await user.click(button('Save'));
    await screen.findByRole('heading', { name: 'Supplements', level: 2 });
    expect(await db.supplements.get(odd.id)).toEqual(odd);

    await open(user);
    await user.clear(await field('Usual dose'));
    await user.type(await field('Usual dose'), '6');
    expect((await field(/^Caffeine/)).value).toBe('200');
    expect(screen.getByRole('status').textContent).toContain('The usual dose changed.');
    await user.click(button('Save'));
    await waitFor(async () => {
      expect(await db.supplements.get(odd.id)).toMatchObject({ usualDose: 6, caffeineMgPerUnit: odd.caffeineMgPerUnit, ingredients: odd.ingredients });
    });
  });

  it('says in its own words what the schema refuses', async () => {
    const { user } = await setup();
    await open(user);
    await user.clear(await field(/^Caffeine/));
    await user.type(await field(/^Caffeine/), '1500');
    await user.click(button('Save'));
    expect((await screen.findByRole('alert')).textContent).toBe('Caffeine: the usual dose has more than 1000 mg of caffeine.');
  });

  it('asks when another device changed the supplement meanwhile', async () => {
    const { db, user } = await setup();
    const name = await open(user);
    const other = { ...focusPill, note: 'other device' };
    await db.supplements.put(other);
    await user.type(name, ' 2');
    await user.click(button('Save'));
    await screen.findByRole('heading', { name: /^Changed while you were editing/ });
    expect(await db.supplements.get(focusPill.id)).toEqual(other);
    await user.click(button('Save mine'));
    await waitFor(async () => {
      expect((await db.supplements.get(focusPill.id))?.name).toBe(`${focusPill.name} 2`);
    });
    expect(await db.syncConflicts.count()).toBe(1);
  });

  it('archives and brings back', async () => {
    const { db, user } = await setup();
    await user.click(await screen.findByRole('button', { name: `Archive ${focusPill.name}` }));
    expect(await screen.findByText('All supplements are archived.')).toBeTruthy();
    await user.click(screen.getByLabelText('Show archived'));
    await user.click(button(`Unarchive ${focusPill.name}`));
    await waitFor(async () => {
      expect((await db.supplements.get(focusPill.id))?.archived).toBe(false);
    });
  });

  it('deletes at once with Undo; one with entries is archived', async () => {
    const { db, user } = await setup();
    await open(user);
    await user.click(button('Delete'));
    await screen.findByText(`Deleted: ${focusPill.name}`);
    expect(await db.supplements.count()).toBe(0);
    await user.click(button('Undo'));
    await waitFor(async () => {
      expect(await db.supplements.get(focusPill.id)).toEqual(focusPill);
    });

    await db.supplementEntries.put(focusTaken);
    await open(user);
    expect(screen.getByText(/Delete only archives it/)).toBeTruthy();
    await user.click(button('Delete'));
    await screen.findByText(`Archived, still in use: ${focusPill.name}`);
    expect((await db.supplements.get(focusPill.id))?.archived).toBe(true);
    await user.click(screen.getByLabelText('Show archived'));
    await open(user);
    // Nothing is left to delete.
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('says when an address leads to no supplement', async () => {
    await setup();
    goTo('#/food/supplement/gone');
    expect(await screen.findByText('Supplement not found.')).toBeTruthy();
  });

  it('has the same folded notes with an empty library, each sentence with its level', async () => {
    await setup({ supplements: [] });
    const fold = (await screen.findByText('Notes on creatine and L-theanine')).closest('details');
    if (fold === null) throw new Error('Not folded');
    expect(fold.open).toBe(false);
    fold.open = true;
    const note = (name: string) => within(within(fold).getByRole('region', { name }));
    const levels = (name: string) => note(name).getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(levels('Creatine and body weight')).toEqual(['Evidence moderate', 'Evidence low']);
    expect(levels('L-theanine with caffeine')).toEqual(['Evidence moderate', 'Evidence low', 'Evidence unknown']);
    expect(note('Creatine and body weight').getByText(`${EVIDENCE.creatineWeight.sentence}.`)).toBeTruthy();
    // No effect on training, no advice (D16).
    expect(fold.textContent).not.toMatch(/strength|muscle|you should|recommend/i);
  });
});

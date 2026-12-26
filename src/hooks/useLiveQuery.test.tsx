// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { TrainScreen } from '../components/train/TrainScreen.tsx';
import type { PoeDb } from '../storage/db.ts';
import { createDraftRepo } from '../storage/repos/draftRepo.ts';
import type { WorkoutDraft } from '../storage/schema/strength.ts';
import { freshDb } from '../test/db.ts';
import { milkEntry } from '../test/foodFixtures.ts';
import { useFood, useFoodLog } from './useStore.ts';
import { useLiveQuery } from './useLiveQuery.ts';

afterEach(cleanup);

const out = () => screen.getByTestId('out').textContent;
const shows = (text: string) =>
  waitFor(() => {
    expect(out()).toBe(text);
  });

function Entries({ db }: { db: PoeDb }) {
  const food = useFoodLog(db);
  return <p data-testid="out">{food.status === 'ready' ? `${food.value.entries.map((e) => e.id).join()}|${String(food.remembered)}` : food.status}</p>;
}

function OneFood({ db }: { db: PoeDb }) {
  return <p data-testid="out">{useFood('nothing', db).status}</p>;
}

describe('useLiveQuery', () => {
  it('starts the second visit with the last result, which the live query then corrects', async () => {
    const db = freshDb();
    await db.foodEntries.put(milkEntry);
    const first = render(<Entries db={db} />);
    expect(out()).toBe('loading');
    await shows(`${milkEntry.id}|false`);
    first.unmount();

    await db.foodEntries.delete(milkEntry.id);
    render(<Entries db={db} />);
    expect(out()).toBe(`${milkEntry.id}|true`);
    await shows('|false');
  });

  it('does not remember a record that a form copies', async () => {
    const db = freshDb();
    const first = render(<OneFood db={db} />);
    await shows('ready');
    first.unmount();
    render(<OneFood db={db} />);
    expect(out()).toBe('loading');
  });

  it('never shows the result of another key', async () => {
    const seen: string[] = [];
    function Probe({ name }: { name: string }) {
      const result = useLiveQuery(() => Promise.resolve(name), `probe:${name}`);
      const text = result.status === 'ready' ? result.value : result.status;
      seen.push(`${name}=${text}`);
      return <p data-testid="out">{text}</p>;
    }
    const { rerender } = render(<Probe name="a" />);
    await shows('a');
    rerender(<Probe name="b" />);
    await shows('b');
    rerender(<Probe name="a" />);
    await shows('a');
    expect(seen).not.toContain('b=a');
    expect(seen).not.toContain('a=b');
  });
});

describe('A workout in progress and the memory', () => {
  const draft = (loadKg: number): WorkoutDraft => ({
    id: 'active',
    date: '2026-12-26',
    timeZone: 'Europe/Prague',
    startTime: '17:00',
    source: 'manual',
    routineId: null,
    entries: [{ exerciseId: 'seed-barbell-bench-press', supersetGroup: null, sets: [{ type: 'working', loadKg, reps: 5, effort: null, done: false }] }],
    rest: null,
    schemaVersion: 1,
  });
  const open = (db: PoeDb, subPath: string) => render(<TrainScreen db={db} subPath={subPath} timeZone="Europe/Prague" />);

  it('the logger opens with the stored draft, not the remembered one, and saves that', async () => {
    const db = freshDb();
    const repo = createDraftRepo(db);
    await repo.save(draft(60));
    const first = open(db, 'workout');
    await screen.findByRole('button', { name: /^Load 60 kg, set 1/ });
    first.unmount();

    await repo.save(draft(80));
    open(db, 'workout');
    expect(screen.queryByRole('button', { name: /^Load 60 kg/ })).toBeNull();
    await screen.findByRole('button', { name: /^Load 80 kg, set 1/ });
    await userEvent.setup().click(screen.getByRole('button', { name: /^Reps up, set 1/ }));
    await waitFor(async () => {
      expect((await repo.get())?.entries[0]?.sets[0]).toMatchObject({ loadKg: 80, reps: 6 });
    });
  });

  it('Start never writes over a workout that the memory does not know yet', async () => {
    const db = freshDb();
    const repo = createDraftRepo(db);
    const first = open(db, '');
    await screen.findByRole('button', { name: 'Empty workout' });
    first.unmount();

    await repo.save(draft(80));
    open(db, '');
    const start = screen.getByRole('button', { name: 'Empty workout' });
    await act(async () => {
      start.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect((await repo.get())?.entries).toHaveLength(1);
  });
});

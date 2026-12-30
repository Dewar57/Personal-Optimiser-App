// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Deleted, UndoResult, UnlogResult } from '../storage/undo.ts';
import { ValidationError } from '../storage/validation.ts';
import { clearUndoLine, offerUndo, offerUndoOfCopy, offerUndoOfLog, UNDO_MS } from './undo.ts';
import { UndoLine } from './UndoLine.tsx';

const deleted = (undo: () => Promise<UndoResult> = () => Promise.resolve('restored'), how: Deleted['how'] = 'deleted'): Deleted => ({ record: {}, how, undo });
const line = () => document.querySelector('.undo-line')?.textContent ?? null;
const offer = (...args: Parameters<typeof offerUndo>) => {
  act(() => {
    offerUndo(...args);
  });
};
const pass = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};
const tapUndo = () =>
  act(async () => {
    screen.getByRole('button', { name: 'Undo' }).click();
    await Promise.resolve();
  });

beforeEach(() => {
  vi.useFakeTimers();
  render(<UndoLine />);
});
afterEach(() => {
  act(clearUndoLine);
  cleanup();
  vi.useRealTimers();
});

describe('the Undo line', () => {
  it('stays for 8 seconds', () => {
    expect(line()).toBeNull();
    offer('Banana', deleted());
    pass(UNDO_MS - 1);
    expect(line()).toBe('Deleted: BananaUndo');
    pass(1);
    expect(line()).toBeNull();
  });

  it('is replaced by the next delete, which gets its own 8 seconds', () => {
    offer('Banana', deleted());
    pass(5000);
    offer('Oats', deleted(undefined, 'archived'));
    pass(5000);
    expect(line()).toBe('Archived, still in use: OatsUndo');
    pass(3000);
    expect(line()).toBeNull();
  });

  it('keeps its Undo when a second tap on Delete finds nothing to delete', () => {
    offer('Banana', deleted());
    offer('Banana', null);
    expect(line()).toBe('Deleted: BananaUndo');
  });

  it('undoes once, says so, and goes away', async () => {
    let finish: (result: UndoResult) => void = () => undefined;
    const undo = vi.fn(() => new Promise<UndoResult>((resolve) => (finish = resolve)));
    offer('Banana', deleted(undo));
    await tapUndo();
    // No second tap while it runs.
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    await act(async () => {
      finish('restored');
      await Promise.resolve();
    });
    expect(undo).toHaveBeenCalledTimes(1);
    expect(line()).toBe('Back again: Banana');
    pass(UNDO_MS);
    expect(line()).toBeNull();
  });

  it('says when the record exists again, and why it cannot come back', async () => {
    offer('Banana', deleted(() => Promise.resolve('exists')));
    await tapUndo();
    expect(line()).toBe('It exists again, so nothing was changed: Banana');
    offer('Dip', deleted(() => Promise.reject(new ValidationError('Exercise Dip', [{ path: 'name', message: '"Dip" already exists' }]))));
    await tapUndo();
    expect(line()).toBe('Not undone, "Dip" already exists: Dip');
  });

  it('says what was logged, and what came of taking it back', async () => {
    const words: Record<UnlogResult, string> = {
      removed: 'Removed again: Banana, 120 g',
      changed: 'It was changed meanwhile, so it stays: Banana, 120 g',
      gone: 'It is deleted already: Banana, 120 g',
    };
    for (const [result, text] of Object.entries(words)) {
      act(() => {
        offerUndoOfLog('Banana, 120 g', { undo: () => Promise.resolve(result as UnlogResult) });
      });
      expect(line()).toBe('Logged: Banana, 120 gUndo');
      await tapUndo();
      expect(line()).toBe(text);
    }
  });

  it('says what came of taking a copied meal back, and how many entries stay', async () => {
    const cases: [UnlogResult[], string][] = [
      [['removed', 'removed'], 'Removed again'],
      [['removed', 'gone'], 'Removed again'],
      [['removed', 'changed', 'removed'], 'Removed again, but 1 was changed meanwhile and stays'],
      [['removed', 'changed', 'changed'], 'Removed again, but 2 were changed meanwhile and stay'],
      [['changed', 'changed'], 'They were changed meanwhile, so they stay'],
      [['gone', 'gone'], 'They are deleted already'],
      [['changed'], 'It was changed meanwhile, so it stays'],
    ];
    for (const [results, text] of cases) {
      act(() => {
        offerUndoOfCopy('Breakfast, 3 foods', { undo: () => Promise.resolve(results) });
      });
      expect(line()).toBe('Logged: Breakfast, 3 foodsUndo');
      await tapUndo();
      expect(line()).toBe(`${text}: Breakfast, 3 foods`);
    }
  });

  it('leaves the line of a newer delete alone', async () => {
    let finish: (result: UndoResult) => void = () => undefined;
    offer('Banana', deleted(() => new Promise((resolve) => (finish = resolve))));
    await tapUndo();
    offer('Oats', deleted());
    await act(async () => {
      finish('restored');
      await Promise.resolve();
    });
    expect(line()).toBe('Deleted: OatsUndo');
  });
});

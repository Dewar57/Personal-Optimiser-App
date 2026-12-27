// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useDayInAddress, useSharedDay } from '../app/day.ts';
import { startAt } from '../test/weekStrip.ts';
import { Sheet } from './Sheet.tsx';

function Page({ isQuestion = false }: { isQuestion?: boolean }) {
  useDayInAddress('2026-12-27');
  const { pick } = useSharedDay('2026-12-27');
  const [open, setOpen] = useState(true);
  if (!open) return <p>closed</p>;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          pick('2026-12-24');
        }}
      >
        24
      </button>
      <Sheet
        title="Weight"
        isQuestion={isQuestion}
        onClose={() => {
          setOpen(false);
        }}
      >
        <input aria-label="kg" />
      </Sheet>
    </>
  );
}
const dialog = () => screen.getByRole('dialog', { name: 'Weight' });
const isOpen = () => screen.queryByRole('dialog') !== null;

beforeEach(() => {
  startAt('#/today?day=today');
});
afterEach(cleanup);

describe('Sheet', () => {
  it('closes with ×', async () => {
    render(<Page />);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(isOpen()).toBe(false);
  });

  it('closes with a tap beside it, but not inside, nor when a finger slides out of it', async () => {
    render(<Page />);
    const field = screen.getByLabelText('kg');
    await userEvent.click(field);
    fireEvent.pointerDown(field);
    fireEvent.click(dialog());
    expect(isOpen()).toBe(true);
    // A tap on the backdrop is one on the dialog itself.
    fireEvent.pointerDown(dialog());
    fireEvent.click(dialog());
    expect(isOpen()).toBe(false);
  });

  it('a question stays until it is answered; Escape still goes back', () => {
    render(<Page isQuestion />);
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    fireEvent.pointerDown(dialog());
    fireEvent.click(dialog());
    expect(isOpen()).toBe(true);
    // What the browser does after Escape.
    fireEvent(dialog(), new Event('close'));
    expect(isOpen()).toBe(false);
  });

  it('closes when the page changes', () => {
    render(<Page />);
    act(() => {
      startAt('#/food');
    });
    expect(isOpen()).toBe(false);
  });

  it('closes when another day is picked, which fires no hashchange', () => {
    render(<Page />);
    fireEvent.click(screen.getByRole('button', { name: '24' }));
    expect(window.location.hash).toBe('#/today?day=2026-12-24');
    expect(isOpen()).toBe(false);
  });

  it('stays when only the day that is shown is written into the address', () => {
    startAt('#/today');
    render(<Page />);
    expect(window.location.hash).toMatch(/^#\/today\?day=/);
    expect(isOpen()).toBe(true);
  });
});

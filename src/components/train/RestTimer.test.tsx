// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RestTimer } from './RestTimer.tsx';
import { adjustRest, fmtClock, restRemainingSec } from './restTimerModel.ts';

describe('rest timer model', () => {
  const rest = { startedAtMs: 1_000_000, durationSec: 120 };

  it('counts from the stored instant, so a sleeping tab is still right', () => {
    expect(restRemainingSec(rest, 1_000_000)).toBe(120);
    expect(restRemainingSec(rest, 1_000_000 + 119_400)).toBe(1);
    expect(restRemainingSec(rest, 1_000_000 + 10 * 60_000)).toBe(-480);
  });

  it('±15 s stays within 0–900 s', () => {
    expect(adjustRest(rest, 15).durationSec).toBe(135);
    expect(adjustRest({ ...rest, durationSec: 10 }, -15).durationSec).toBe(0);
    expect(adjustRest({ ...rest, durationSec: 895 }, 15).durationSec).toBe(900);
  });

  it('formats m:ss, and time over with a plus', () => {
    expect([fmtClock(125), fmtClock(5), fmtClock(-7)]).toEqual(['2:05', '0:05', '+0:07']);
  });
});

describe('RestTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('ticks with the injected clock, vibrates once at zero, and adjusts', () => {
    const clock = { ms: 0 };
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    const onChange = vi.fn();
    render(<RestTimer rest={{ startedAtMs: 0, durationSec: 3 }} now={() => new Date(clock.ms)} onChange={onChange} />);
    expect(screen.getByRole('timer').textContent).toMatch(/Rest 0:03/);
    act(() => {
      clock.ms = 3000;
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole('timer').textContent).toMatch(/Rest over 0:00/);
    act(() => {
      clock.ms = 5000;
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('timer').textContent).toMatch(/Rest over \+0:02/);
    expect(vibrate).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: '15 seconds more rest' }));
    expect(onChange).toHaveBeenCalledWith({ startedAtMs: 0, durationSec: 18 });
    fireEvent.click(screen.getByRole('button', { name: 'Stop rest timer' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('renders nothing without a running rest', () => {
    render(<RestTimer rest={null} now={() => new Date(0)} onChange={() => undefined} />);
    expect(screen.queryByRole('timer')).toBeNull();
  });
});

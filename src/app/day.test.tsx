// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startAt } from '../test/weekStrip.ts';
import { dayInHash, hashWithDay, pastDayOrToday, useDayInAddress, useSharedDay } from './day.ts';
import { useScrollToTop } from './useHashRoute.ts';

const TODAY = '2026-12-27';

describe('the day in an address', () => {
  it.each([
    ['#/today?day=2026-12-24', '2026-12-24'],
    ['#/food?day=today', 'today'],
    ['#/food/add/lunch?day=2026-12-24', '2026-12-24'],
    ['#/food', null],
    ['', null],
    // Train and Body have no day.
    ['#/train?day=2026-12-24', null],
    ['#/body?day=2026-12-24', null],
  ])('%s names %s', (hash, day) => {
    expect(dayInHash(hash)).toBe(day);
  });

  it.each([
    ['#/food', '#/food?day=2026-12-24'],
    ['#/food?day=today', '#/food?day=2026-12-24'],
    ['#/food/edit/new/lunch/What%3F', '#/food/edit/new/lunch/What%3F?day=2026-12-24'],
    ['', '#/today?day=2026-12-24'],
    ['#/nope', '#/today?day=2026-12-24'],
    ['#/train/history', '#/train/history'],
    ['#/settings/sync', '#/settings/sync'],
  ])('%s gets the day written in: %s', (hash, next) => {
    expect(hashWithDay(hash, '2026-12-24')).toBe(next);
  });

  it('keeps a past day; the current, a future and an impossible one are today', () => {
    expect(pastDayOrToday('2026-12-26', TODAY)).toBe('2026-12-26');
    expect(pastDayOrToday('2024-02-29', TODAY)).toBe('2024-02-29');
    for (const day of [TODAY, 'today', '2026-12-28', '2026-02-29', '2026-13-01', '24.12.2026', '']) expect(pastDayOrToday(day, TODAY), day).toBe('today');
  });
});

describe('useSharedDay', () => {
  beforeEach(() => {
    startAt('#/today?day=today');
  });
  afterEach(cleanup);

  let pick: (date: string) => void = () => undefined;
  function Probe({ today }: { today: string }) {
    useScrollToTop();
    useDayInAddress(today);
    const shared = useSharedDay(today);
    pick = shared.pick;
    return <p data-testid="day">{shared.date}</p>;
  }
  const day = () => screen.getByTestId('day').textContent;
  /** Follows a link, as the browser does. */
  const follow = async (hash: string, lands: string) => {
    act(() => {
      window.location.hash = hash;
    });
    await waitFor(() => {
      expect(window.location.hash).toBe(lands);
    });
  };

  it('picks a day in place of the address, without a new entry for Back and without a jump to the top', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    render(<Probe today={TODAY} />);
    const entries = window.history.length;
    act(() => {
      pick('2026-12-24');
    });
    expect(day()).toBe('2026-12-24');
    expect(window.location.hash).toBe('#/today?day=2026-12-24');
    act(() => {
      pick(TODAY);
    });
    expect(window.location.hash).toBe('#/today?day=today');
    expect(window.history.length).toBe(entries);
    expect(scrollTo).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });

  it('keeps the day on the way to Food, also over a tab without a day', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    render(<Probe today={TODAY} />);
    act(() => {
      pick('2026-12-24');
    });
    await follow('#/train', '#/train');
    await follow('#/food', '#/food?day=2026-12-24');
    await follow('#/food/add', '#/food/add?day=2026-12-24');
    expect(day()).toBe('2026-12-24');
    // An address with a day wins, and the next one without a day keeps it.
    await follow('#/today?day=2026-12-20', '#/today?day=2026-12-20');
    await follow('#/food', '#/food?day=2026-12-20');
    await follow('#/today?day=2027-01-01', '#/today?day=today');
    expect(day()).toBe(TODAY);
    scrollTo.mockRestore();
  });

  it('moves on after midnight on today, and stays on a picked day', () => {
    const { rerender } = render(<Probe today={TODAY} />);
    rerender(<Probe today="2026-12-28" />);
    expect(day()).toBe('2026-12-28');
    act(() => {
      pick(TODAY);
    });
    rerender(<Probe today="2026-12-29" />);
    expect(day()).toBe(TODAY);
    expect(window.location.hash).toBe(`#/today?day=${TODAY}`);
  });
});

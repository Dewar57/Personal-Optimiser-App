// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TabBar } from './TabBar.tsx';
import { presentHash, routeFromHash, segmentsFromHash, useHashRoute, useReplaceOldAddress, useScrollToTop } from './useHashRoute.ts';

afterEach(cleanup);

describe('routeFromHash', () => {
  it('maps known hashes and falls back to today', () => {
    expect(routeFromHash('#/body/goal')).toBe('body');
    expect(routeFromHash('#settings')).toBe('settings');
    expect(routeFromHash('#/food')).toBe('food');
    expect(routeFromHash('')).toBe('today');
    expect(routeFromHash('#/nope')).toBe('today');
    expect(routeFromHash('#/train/exercise/seed-pull-up')).toBe('train');
  });
});

function Probe() {
  const route = useHashRoute();
  return (
    <>
      {route !== 'settings' && <TabBar current={route} />}
      <p data-testid="route">{route}</p>
    </>
  );
}

describe('segmentsFromHash', () => {
  it('leaves the day behind ? out of the path', () => {
    expect(segmentsFromHash('#/food/add/lunch?day=2026-12-24')).toEqual(['food', 'add', 'lunch']);
    expect(segmentsFromHash('#/food/edit/new/lunch/What%3F')).toEqual(['food', 'edit', 'new', 'lunch', 'What?']);
    expect(routeFromHash('#/food?day=today')).toBe('food');
  });

  it('splits and decodes the path', () => {
    expect(segmentsFromHash('#/train/exercise/a%20b')).toEqual(['train', 'exercise', 'a b']);
    expect(segmentsFromHash('#/')).toEqual([]);
  });
});

describe('useHashRoute', () => {
  it('follows hash changes and marks the current tab', () => {
    window.location.hash = '#/today';
    render(<Probe />);
    expect(screen.getByTestId('route').textContent).toBe('today');
    expect(screen.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Today', '#/today'],
      ['Food', '#/food'],
      ['Train', '#/train'],
      ['Body', '#/body'],
    ]);
    act(() => {
      window.location.hash = '#/body';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByTestId('route').textContent).toBe('body');
    expect(screen.getByRole('link', { name: 'Body' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Today' }).getAttribute('aria-current')).toBeNull();
  });
});

describe('Old addresses', () => {
  it.each([
    ['#/log', '#/today'],
    ['#log', '#/today'],
    ['#/energy', '#/body'],
    ['#/energy/goal', '#/body/goal'],
    ['#/data', '#/settings'],
    ['#data', '#/settings'],
    ['#/data/sync', '#/settings/sync'],
    ['#/log?day=2026-12-24', '#/today?day=2026-12-24'],
  ])('%s leads to %s', (old, present) => {
    expect(presentHash(old)).toBe(present);
    expect(routeFromHash(old)).toBe(routeFromHash(present));
    expect(segmentsFromHash(old)).toEqual(segmentsFromHash(present));
  });

  it('leaves every other address alone', () => {
    for (const hash of ['', '#/', '#/today', '#/settings/sync', '#/body/goal', '#/database', '#/logs', '#/food/log', '#/food/data', '#/train/exercise/data', '#/constructor']) {
      expect(presentHash(hash)).toBe(hash);
    }
  });

  it('are replaced, so that Back does not return to them', async () => {
    window.location.hash = '#/today';
    function Replacing() {
      useReplaceOldAddress();
      return null;
    }
    render(<Replacing />);
    const entries = window.history.length;
    act(() => {
      window.location.hash = '#/data';
    });
    await vi.waitFor(() => {
      expect(window.location.hash).toBe('#/settings');
    });
    expect(window.history.length).toBe(entries + 1);
  });
});

describe('useScrollToTop', () => {
  it('starts a new page at the top, and leaves the place alone on the way back', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    window.location.hash = '#/today';
    await new Promise((resolve) => setTimeout(resolve, 20));
    function Scrolling() {
      useScrollToTop();
      return null;
    }
    render(<Scrolling />);
    window.location.hash = '#/food';
    await vi.waitFor(() => {
      expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
    });
    window.history.back();
    await vi.waitFor(() => {
      expect(window.location.hash).toBe('#/today');
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(scrollTo).toHaveBeenCalledOnce();
    scrollTo.mockRestore();
  });
});

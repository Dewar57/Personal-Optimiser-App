// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tabs } from './Tabs.tsx';
import { presentHash, routeFromHash, segmentsFromHash, useHashRoute, useReplaceOldAddress } from './useHashRoute.ts';

afterEach(cleanup);

describe('routeFromHash', () => {
  it('maps known hashes and falls back to log', () => {
    expect(routeFromHash('#/energy')).toBe('energy');
    expect(routeFromHash('#settings')).toBe('settings');
    expect(routeFromHash('#/food')).toBe('food');
    expect(routeFromHash('')).toBe('log');
    expect(routeFromHash('#/nope')).toBe('log');
    expect(routeFromHash('#/train/exercise/seed-pull-up')).toBe('train');
  });
});

function Probe() {
  const route = useHashRoute();
  return (
    <>
      <Tabs current={route} />
      <p data-testid="route">{route}</p>
    </>
  );
}

describe('segmentsFromHash', () => {
  it('splits and decodes the path', () => {
    expect(segmentsFromHash('#/train/exercise/a%20b')).toEqual(['train', 'exercise', 'a b']);
    expect(segmentsFromHash('#/')).toEqual([]);
  });
});

describe('useHashRoute', () => {
  it('follows hash changes and marks the current tab', () => {
    window.location.hash = '#/log';
    render(<Probe />);
    expect(screen.getByTestId('route').textContent).toBe('log');
    act(() => {
      window.location.hash = '#/energy';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByTestId('route').textContent).toBe('energy');
    expect(screen.getByRole('link', { name: 'Energy' }).getAttribute('aria-current')).toBe('page');
  });
});

describe('Old addresses', () => {
  it.each([
    ['#/data', '#/settings'],
    ['#data', '#/settings'],
    ['#/data/sync', '#/settings/sync'],
  ])('%s leads to %s', (old, present) => {
    expect(presentHash(old)).toBe(present);
    expect(routeFromHash(old)).toBe('settings');
    expect(segmentsFromHash(old)).toEqual(segmentsFromHash(present));
  });

  it('leaves every other address alone', () => {
    for (const hash of ['', '#/', '#/log', '#/settings/sync', '#/energy/goal', '#/database', '#/food/data', '#/train/exercise/data', '#/constructor']) {
      expect(presentHash(hash)).toBe(hash);
    }
  });

  it('are replaced, so that Back does not return to them', async () => {
    window.location.hash = '#/log';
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

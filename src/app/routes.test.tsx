// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tabs } from './Tabs.tsx';
import { routeFromHash, segmentsFromHash, useHashRoute } from './useHashRoute.ts';

afterEach(cleanup);

describe('routeFromHash', () => {
  it('maps known hashes and falls back to log', () => {
    expect(routeFromHash('#/energy')).toBe('energy');
    expect(routeFromHash('#data')).toBe('data');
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

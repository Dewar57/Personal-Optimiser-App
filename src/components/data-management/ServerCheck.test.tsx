// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { ServerCheck } from './ServerCheck.tsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const healthy = (() =>
  Promise.resolve(new Response(JSON.stringify({ code: 200, message: 'API is healthy.' }), { status: 200 }))) as typeof fetch;

describe('ServerCheck', () => {
  it('checks the typed address, shows the result and keeps the address on this device', async () => {
    const user = userEvent.setup();
    render(<ServerCheck fetchFn={healthy} />);
    await user.type(screen.getByLabelText('Address to check'), 'pi.tail1.ts.net/');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText(/Sync can work from this browser/)).toBeTruthy();
    expect(screen.getByText(/With preflight: ok/)).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Address to check').value).toBe('https://pi.tail1.ts.net');
    expect(localStorage.getItem('poe.syncServerUrl')).toBe('https://pi.tail1.ts.net');

    cleanup();
    render(<ServerCheck fetchFn={healthy} />);
    expect(screen.getByLabelText<HTMLInputElement>('Address to check').value).toBe('https://pi.tail1.ts.net');
  });

  it('refuses a plain http address without sending anything', async () => {
    const user = userEvent.setup();
    let calls = 0;
    const fetchFn = (() => {
      calls += 1;
      return Promise.reject(new TypeError('should not be called'));
    }) as typeof fetch;
    render(<ServerCheck fetchFn={fetchFn} />);
    await user.type(screen.getByLabelText('Address to check'), 'http://pi.tail1.ts.net');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByRole('alert').textContent).toMatch(/starting with https:\/\//);
    expect(calls).toBe(0);
  });

  it('explains a blocked request', async () => {
    const user = userEvent.setup();
    const fetchFn = (() => Promise.reject(new TypeError('Load failed'))) as typeof fetch;
    render(<ServerCheck fetchFn={fetchFn} />);
    await user.type(screen.getByLabelText('Address to check'), 'https://pi.tail1.ts.net');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText(/Blocked or unreachable/)).toBeTruthy();
    expect(screen.getByText(/With preflight: not tried/)).toBeTruthy();
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DateField } from './DateField.tsx';

afterEach(cleanup);

it('shows the day first, whatever the browser language, and hands on ISO days only', () => {
  const onChange = vi.fn();
  render(<DateField label="Date" value="2026-12-25" max="2026-12-26" onChange={onChange} />);
  expect(screen.getByText('25.12.2026')).toBeTruthy();
  const input = screen.getByLabelText<HTMLInputElement>('Date');
  expect([input.value, input.max]).toEqual(['2026-12-25', '2026-12-26']);
  fireEvent.change(input, { target: { value: '2026-12-03' } });
  // A cleared field keeps the day.
  fireEvent.change(input, { target: { value: '' } });
  expect(onChange.mock.calls).toEqual([['2026-12-03']]);
});

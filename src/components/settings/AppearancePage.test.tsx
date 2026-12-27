// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { APPEARANCE_KEY, changeAppearance, parseAppearance, STANDARD_APPEARANCE } from '../../app/appearance.ts';
import { ModeSheet } from '../../app/ModeSheet.tsx';
import { AppearancePage } from './AppearancePage.tsx';
import { appearanceValue } from './rowValues.ts';

const stored = () => parseAppearance(localStorage.getItem(APPEARANCE_KEY));
const { dataset, style } = document.documentElement;
const group = (name: string) => within(screen.getByRole('group', { name }));
const pressed = (name: string) => group(name).getAllByRole('button', { pressed: true }).map((b) => b.getAttribute('aria-label') ?? b.textContent);

afterEach(() => {
  cleanup();
  changeAppearance(STANDARD_APPEARANCE);
  localStorage.clear();
});

describe('Appearance', () => {
  it('shows a background and a set at once and keeps them', async () => {
    const user = userEvent.setup();
    render(<AppearancePage />);
    expect(pressed('Light mode')).toEqual(['White']);
    expect(pressed('Dark mode')).toEqual(['Black']);
    await user.click(screen.getByRole('button', { name: 'Beige' }));
    await user.click(screen.getByRole('button', { name: 'Grey' }));
    await user.click(screen.getByRole('button', { name: 'Neon' }));
    expect(dataset).toMatchObject({ background: 'beige', set: 'neon' });
    expect(stored()).toEqual({ ...STANDARD_APPEARANCE, light: 'beige', dark: 'grey', set: 'neon' });
    expect(pressed('Ready sets')).toEqual(['Neon']);
  });

  it('swaps a colour that is taken, and a ready set takes own colours away', async () => {
    const user = userEvent.setup();
    render(<AppearancePage />);
    await user.click(group('Food').getByRole('button', { name: 'Blue' }));
    expect(pressed('Food')).toEqual(['Blue']);
    expect(pressed('Buttons')).toEqual(['Teal']);
    expect(pressed('Train')).toEqual(['Orange']);
    expect(group('Ready sets').queryAllByRole('button', { pressed: true })).toEqual([]);
    expect(style.getPropertyValue('--food')).toBe('var(--blue)');
    expect(style.getPropertyValue('--button')).toBe('var(--teal-fill)');
    expect(appearanceValue(stored())).toBe('Automatic, own colours');
    await user.click(screen.getByRole('button', { name: 'Warm' }));
    expect(style.getPropertyValue('--food')).toBe('');
    expect(pressed('Food')).toEqual(['Amber']);
    expect(stored().own).toBeNull();
  });

  it('has the red hours off with the times filled in, and an emptied time changes nothing', async () => {
    const user = userEvent.setup();
    render(<AppearancePage />);
    const box = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Turn red at these hours' });
    const from = screen.getByLabelText<HTMLInputElement>('From');
    const to = screen.getByLabelText<HTMLInputElement>('To');
    expect([box.checked, from.value, to.value]).toEqual([false, '21:30', '07:00']);
    await user.click(box);
    fireEvent.change(from, { target: { value: '22:15' } });
    fireEvent.change(to, { target: { value: '' } });
    expect(stored().redHours).toEqual({ on: true, from: '22:15', to: '07:00' });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.change(to, { target: { value: '22:15' } });
    expect(screen.getByRole('alert').textContent).toMatch(/never turns red/);
  });

  it('offers no colours that cannot be told apart in the red theme', () => {
    render(<AppearancePage />);
    act(() => {
      changeAppearance({ mode: 'red' });
    });
    expect(screen.queryByRole('group', { name: 'Food' })).toBeNull();
    expect(screen.getByText(/^Every colour is red now/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Neon' })).toBeTruthy();
    expect(document.querySelector('[data-background]:not([data-background=red])')).toBeNull();
  });
});

describe('The half circle', () => {
  it('changes the mode with one tap and closes', async () => {
    let closed = 0;
    changeAppearance({ light: 'beige', redHours: { on: true, from: '21:30', to: '07:00' } });
    render(<ModeSheet onClose={() => (closed += 1)} />);
    expect(screen.getByRole('button', { pressed: true }).textContent).toBe('Automatic light and dark with the phone, red 21:30–07:00');
    expect(screen.getByRole('button', { name: 'Light Beige' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Appearance' }).getAttribute('href')).toBe('#/settings/appearance');
    await userEvent.click(screen.getByRole('button', { name: 'Red until you change it' }));
    expect(closed).toBe(1);
    expect(dataset['background']).toBe('red');
    expect(stored().mode).toBe('red');
  });
});
